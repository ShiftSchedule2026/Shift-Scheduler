import { type AccessRole, idSchema } from '@app/contracts';
import { type CountHit, newId } from '@app/db';
import { Body, Controller, Get, Module, Param, Post, type Type } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { type CreateAppOptions, createApp } from '../app.js';
import { Endpoint } from '../http/endpoint.js';
import { ApiProblem } from '../http/problem.js';
import { listRoutes } from '../http/routes.js';
import { SignIn } from '../sign-in/sign-in.js';
import { neverLimited } from '../test-setup.js';
import { webOrigin } from '../test-visitor.js';
import { Public, Requires, SignedIn } from './access.js';
import { type CompanyMember, CurrentMember, CurrentPerson, type SignedInPerson } from './caller.js';
import { cachedMembers, type Member } from './members.js';

// The guard by itself, with a made-up session and membership. The real ones, in a database, are in
// r0-15-database.test.ts.

const ok = z.object({ ok: z.boolean() });
const companyId = newId();
const siteA = newId();
const siteB = newId();
const aoife = { personId: newId(), email: 'aoife.byrne@example.com' };
const niamh = { personId: newId(), email: 'niamh.kelly@example.com' };

/** What the handlers below were given. */
const seen: { person?: SignedInPerson; member?: CompanyMember; body?: unknown } = {};

@Controller('desk')
class DeskController {
  @Get('open')
  @Public()
  @Endpoint({ response: ok })
  open() {
    return { ok: true };
  }

  @Get('mine')
  @SignedIn()
  @Endpoint({ response: ok })
  mine(@CurrentPerson() person: SignedInPerson) {
    seen.person = person;
    return { ok: true };
  }

  @Get('schedule')
  @Requires('schedule.view')
  @Endpoint({ response: ok })
  schedule(@CurrentMember() member: CompanyMember) {
    seen.member = member;
    return { ok: true };
  }

  @Post('schedule')
  @Requires('schedule.edit')
  @Endpoint({ body: z.object({ name: z.string() }), response: ok })
  save(@Body() body: { name: string }) {
    seen.body = body;
    return { ok: true };
  }

  @Get('sites/:id')
  @Requires('schedule.view')
  @Endpoint({ params: z.object({ id: idSchema }), response: ok })
  site(@Param() { id }: { id: string }, @CurrentMember() { siteIds }: CompanyMember) {
    if (siteIds?.includes(id) === false) throw new ApiProblem('not_found');
    return { ok: true };
  }
}

@Module({ controllers: [DeskController] })
class DeskModule {}

let app: NestExpressApplication | undefined;
let signedIn: SignedInPerson | undefined;
let role: AccessRole;

async function start(imports: Type[] = [DeskModule], options: CreateAppOptions = {}) {
  app = await createApp(
    { WEB_ORIGINS: webOrigin, CLIENT_IP_HEADER: 'x-real-ip' },
    { imports, logSink: () => undefined, countHit: neverLimited, ...options },
  );
  await app.listen(0);
  return app.getUrl();
}

const recorded = vi.spyOn(SignIn.prototype, 'recordRefusedAccess');

beforeEach(() => {
  signedIn = aoife;
  role = 'manager';
  recorded.mockReset().mockResolvedValue(undefined);
  vi.spyOn(SignIn.prototype, 'session').mockImplementation(() =>
    signedIn
      ? Promise.resolve({ body: { status: 'signed_in', ...signedIn }, headers: new Headers() })
      : Promise.reject(new ApiProblem('not_signed_in')),
  );
});

afterEach(async () => {
  await app?.close();
  app = undefined;
  for (const key of Object.keys(seen)) delete seen[key as keyof typeof seen];
});

/** Everyone is a member of the one company, with `role`. */
const findMember: CreateAppOptions['findMember'] = ({ companyId: asked, personId }) =>
  Promise.resolve(
    asked === companyId
      ? {
          companyId,
          personId,
          membershipId: newId(),
          companyCode: 'K7QX3M',
          accessRole: role,
          clientId: null,
        }
      : undefined,
  );

const inCompany = { 'X-Company-Id': companyId };

async function get(url: string, headers: Record<string, string> = {}) {
  const response = await fetch(url, { headers });
  const { code, issues } = (await response.json()) as { code?: string; issues?: unknown };
  return { status: response.status, code, issues };
}

describe('R0-15 who is calling', () => {
  it('R0-15.AC1 a call with no session answers 401, on every route that is not public', async () => {
    signedIn = undefined;
    const url = await start([DeskModule], { findMember });
    for (const path of ['mine', 'schedule']) {
      const answer = await get(`${url}/v1/desk/${path}`, inCompany);
      expect(answer).toMatchObject({ status: 401, code: 'not_signed_in' });
    }
    expect((await get(`${url}/v1/desk/open`)).status).toBe(200);
  });

  it('R0-15.AC1 a company call without X-Company-Id, or with one that is no id, answers 400', async () => {
    const url = await start([DeskModule], { findMember });
    for (const headers of [{}, { 'X-Company-Id': '' }, { 'X-Company-Id': 'K7QX3M' }]) {
      const answer = await get(`${url}/v1/desk/schedule`, headers);
      expect(answer).toMatchObject({ status: 400, code: 'bad_request' });
      expect(answer.issues).toMatchObject([{ field: 'X-Company-Id' }]);
    }
    expect((await get(`${url}/v1/desk/mine`)).status).toBe(200);
    expect(seen.person).toEqual(aoife);
  });

  it('R0-15.AC1 an unreachable database is our fault, not a 401', async () => {
    vi.spyOn(SignIn.prototype, 'session').mockRejectedValue(new Error('connect ECONNREFUSED'));
    const url = await start([DeskModule], { findMember });
    expect(await get(`${url}/v1/desk/mine`)).toMatchObject({ status: 500, code: 'internal' });
  });

  it('passes on the cookies of a session that was renewed', async () => {
    vi.spyOn(SignIn.prototype, 'session').mockResolvedValue({
      body: { status: 'signed_in', ...aoife },
      headers: new Headers({ 'Set-Cookie': 'session=longer' }),
    });
    const url = await start([DeskModule], { findMember });
    const response = await fetch(`${url}/v1/desk/schedule`, { headers: inCompany });
    expect(response.headers.getSetCookie()).toEqual(['session=longer']);
  });

  it('tags the log lines of a company call with the company code', async () => {
    const lines: { msg: string; path?: string; companyCode?: string }[] = [];
    const logSink = (line: string) => void lines.push(JSON.parse(line) as (typeof lines)[number]);
    const url = await start([DeskModule], { findMember, logSink });
    for (const path of ['schedule', 'mine']) await get(`${url}/v1/desk/${path}`, inCompany);
    const requests = () => lines.filter(({ msg }) => msg === 'request');
    await vi.waitFor(() => expect(requests()).toHaveLength(2));
    expect(requests().map(({ companyCode }) => companyCode)).toEqual(['K7QX3M', undefined]);
  });

  it('a change that comes from another website is refused on every route', async () => {
    const url = await start([DeskModule], { findMember });
    const save = async (headers: Record<string, string>) =>
      (
        await fetch(`${url}/v1/desk/schedule`, {
          method: 'POST',
          headers: { ...inCompany, ...headers },
          body: JSON.stringify({ name: 'Week 13' }),
        })
      ).status;
    expect(await save({ Origin: 'https://elsewhere.example.test' })).toBe(403);
    expect(await save({ Cookie: 'a=b' })).toBe(403);
    expect(seen.body).toBeUndefined();
    expect(await save({ Cookie: 'a=b', Origin: webOrigin })).toBe(201);
  });
});

describe('R0-15 every route says who may call it', () => {
  @Controller('forgotten')
  class ForgottenController {
    @Get('list')
    @Endpoint({ response: ok })
    list() {
      return { ok: true };
    }
  }
  @Module({ controllers: [ForgottenController] })
  class ForgottenModule {}

  @Controller('undecided')
  class UndecidedController {
    @Get()
    @Public()
    @Requires('audit.view')
    @Endpoint({ response: ok })
    list() {
      return { ok: true };
    }
  }
  @Module({ controllers: [UndecidedController] })
  class UndecidedModule {}

  @Controller('mixed')
  @Public()
  class MixedController {
    @Get()
    @Requires('audit.view')
    @Endpoint({ response: ok })
    list() {
      return { ok: true };
    }
  }
  @Module({ controllers: [MixedController] })
  class MixedModule {}

  it('R0-15.AC4 the API refuses to start with a route that does not say, and names it', async () => {
    await expect(start([DeskModule, ForgottenModule])).rejects.toThrow('GET /v1/forgotten/list');
  });

  it('R0-15.AC4 nor with one that says two things', async () => {
    await expect(start([UndecidedModule])).rejects.toThrow('GET /v1/undecided');
  });

  it('R0-15.AC4 what a route says wins over what its controller says', async () => {
    signedIn = undefined;
    const url = await start([MixedModule], { findMember });
    expect((await get(`${url}/v1/mixed`, inCompany)).status).toBe(401);
  });
});

describe('R0-15 scope', () => {
  const sitesOf = () => Promise.resolve([siteA]);

  it("R0-15.AC6 the handler gets the manager's site ids", async () => {
    const url = await start([DeskModule], { findMember, sitesOf });
    await get(`${url}/v1/desk/schedule`, inCompany);
    expect(seen.member).toMatchObject({ ...inMember(), scope: 'own_sites', siteIds: [siteA] });
  });

  const inMember = () => ({ companyId, personId: aoife.personId, accessRole: 'manager' });

  it('R0-15.AC6 an owner is not limited to sites, and a worker is refused', async () => {
    const url = await start([DeskModule], { findMember, sitesOf });
    role = 'owner';
    await get(`${url}/v1/desk/schedule`, inCompany);
    expect(seen.member).toMatchObject({ scope: 'company', siteIds: null });
    // Somebody else: a membership is kept for a minute, with its role.
    signedIn = niamh;
    role = 'worker';
    expect(await get(`${url}/v1/desk/schedule`, inCompany)).toMatchObject({
      status: 403,
      code: 'forbidden',
    });
  });

  it('R0-15.AC6 a manager has no sites until something says which', async () => {
    const url = await start([DeskModule], { findMember });
    await get(`${url}/v1/desk/schedule`, inCompany);
    expect(seen.member?.siteIds).toEqual([]);
  });

  it("R0-15.AC10 another site's record answers 404, and the attempt is logged with its id", async () => {
    const url = await start([DeskModule], { findMember, sitesOf });
    expect((await get(`${url}/v1/desk/sites/${siteA}`, inCompany)).status).toBe(200);
    expect(recorded).not.toHaveBeenCalled();
    expect(await get(`${url}/v1/desk/sites/${siteB}`, inCompany)).toMatchObject({
      status: 404,
      code: 'not_found',
    });
    expect(recorded.mock.calls.map(([refusal]) => refusal)).toEqual([
      { personId: aoife.personId, route: 'GET /v1/desk/sites/:id', targetId: siteB },
    ]);
  });

  it('R0-15.AC10 a log that cannot be written does not change the answer', async () => {
    recorded.mockRejectedValue(new Error('connect ECONNREFUSED'));
    const url = await start([DeskModule], { findMember, sitesOf });
    expect((await get(`${url}/v1/desk/sites/${siteB}`, inCompany)).status).toBe(404);
  });
});

describe('R0-15 the kept membership', () => {
  it('R0-15.AC7 is read again after 60 seconds, counted from before it was read', async () => {
    let time = 0;
    let status: 'active' | 'deactivated' = 'active';
    const member = { companyId, personId: aoife.personId } as Member;
    const find = vi.fn(() => {
      const found = status === 'active' ? member : undefined;
      time += 500; // The database takes a while.
      return Promise.resolve(found);
    });
    const members = cachedMembers(find, () => time);

    expect(await members(member)).toBe(member);
    status = 'deactivated';
    time = 59_999;
    expect(await members(member)).toBe(member);
    expect(find).toHaveBeenCalledTimes(1);
    time = 60_000;
    expect(await members(member)).toBeUndefined();
  });

  it('R0-15.AC7 never keeps that somebody is not a member, so joining works at once', async () => {
    const member = { companyId, personId: aoife.personId } as Member;
    const find = vi.fn().mockResolvedValueOnce(undefined).mockResolvedValue(member);
    const members = cachedMembers(find, () => 0);
    expect(await members(member)).toBeUndefined();
    expect(await members(member)).toBe(member);
  });

  it('R0-15.AC3 is kept apart for each person and company', async () => {
    const find = vi.fn((asked: { companyId: string; personId: string }) =>
      Promise.resolve(asked as Member),
    );
    const members = cachedMembers(find, () => 0);
    for (const personId of [aoife.personId, niamh.personId]) {
      for (const asked of [companyId, siteA]) {
        expect(await members({ companyId: asked, personId })).toEqual({
          companyId: asked,
          personId,
        });
      }
    }
    expect(find).toHaveBeenCalledTimes(4);
  });
});

describe('R0-15 bodies', () => {
  const serverDecides = ['companyId', 'createdBy', 'accessRole'];

  it('R0-15.AC11 a body that says who did it, or for which company, is refused', async () => {
    const url = await start([DeskModule], { findMember });
    const response = await fetch(`${url}/v1/desk/schedule`, {
      method: 'POST',
      headers: inCompany,
      body: JSON.stringify({
        name: 'Week 13',
        companyId: newId(),
        createdBy: newId(),
        accessRole: 'owner',
      }),
    });
    expect(response.status).toBe(422);
    const { issues } = (await response.json()) as { issues: { field: string }[] };
    expect(issues.map(({ field }) => field)).toEqual(serverDecides);
    expect(seen.body).toBeUndefined();
  });

  /** Routes where one of those fields is the caller's to choose, each with the reason. */
  const chosenByCaller: Record<string, string[]> = {};

  it('R0-15.AC11 no route of the API asks for such a field', async () => {
    await start([]);
    const asking = listRoutes(app!).flatMap(({ method, path, schemas }) => {
      const body = schemas?.body && z.toJSONSchema(schemas.body, { io: 'input' });
      const route = `${method} ${path}`;
      return serverDecides
        .filter((field) => JSON.stringify(body ?? {}).includes(`"${field}":`))
        .filter((field) => !chosenByCaller[route]?.includes(field))
        .map((field) => `${route} asks for ${field}`);
    });
    expect(asking).toEqual([]);
  });
});

describe('R0-15 rate limits', () => {
  it('R0-15.AC12 a signed-in caller counts as a person, and any other call as its address', async () => {
    const counted: string[] = [];
    const countHit: CountHit = ({ class: name, subject }) => {
      counted.push(`${name} ${subject}`);
      return Promise.resolve({ hits: 1, secondsLeft: 1 });
    };
    const url = await start([DeskModule], { findMember, countHit });
    const from = (ip: string) => ({ 'x-real-ip': ip });
    const counts = async (path: string, ip: string) => {
      counted.length = 0;
      await get(`${url}/v1/${path}`, from(ip));
      return counted;
    };
    expect(await counts('desk/mine', '203.0.113.7')).toEqual([`default person:${aoife.personId}`]);
    expect(await counts('desk/mine', '203.0.113.8')).toEqual([`default person:${aoife.personId}`]);
    // Refused for its company, and still this person's call.
    expect(await counts('desk/schedule', '203.0.113.7')).toEqual([
      `default person:${aoife.personId}`,
    ]);
    signedIn = niamh;
    expect(await counts('desk/mine', '203.0.113.7')).toEqual([`default person:${niamh.personId}`]);
    // The page asks this on every visit, and an office shares one address.
    expect(await counts('auth/session', '203.0.113.7')).toEqual([
      `default person:${niamh.personId}`,
    ]);
    expect(await counts('desk/open', '203.0.113.7')).toEqual(['default ip:203.0.113.7']);
    signedIn = undefined;
    expect(await counts('desk/mine', '203.0.113.7')).toEqual(['default ip:203.0.113.7']);
  });
});
