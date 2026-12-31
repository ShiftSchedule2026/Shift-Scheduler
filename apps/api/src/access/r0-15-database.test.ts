import { idSchema } from '@app/contracts';
import { membership, newId, withCompany } from '@app/db';
import { seed } from '@app/db/seed';
import { noDatabase, rows } from '@app/db/test/test-database';
import { Controller, Get, Module, Param } from '@nestjs/common';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { Endpoint } from '../http/endpoint.js';
import { ApiProblem } from '../http/problem.js';
import { rateLimits } from '../rate-limit/limits.js';
import { RateLimit } from '../rate-limit/rate-limit.js';
import { seededApi } from '../test-seeded-api.js';
import { answer, visitor } from '../test-visitor.js';
import { Requires, SignedIn } from './access.js';
import { type CompanyMember, CurrentMember } from './caller.js';

const harbour = seed.as('Aoife Byrne').companyId;
const meadowbrook = seed.as('Grace Adeyemi').companyId;
const at = (companyId: string) => ({ 'X-Company-Id': companyId });

const profileSchema = z.object({ companyId: idSchema, phone: z.string().nullable() });

/** Endpoints that exist only in this test. They read real rows, as a feature will. */
@Controller('profiles')
class ProfilesController {
  /** The caller's own profiles: every one the database lets this request see. */
  @Get()
  @Requires('shifts.work')
  @Endpoint({ response: z.object({ data: z.array(profileSchema) }) })
  async mine(@CurrentMember() member: CompanyMember) {
    const found = await withCompany(member, (tx) => tx.select().from(membership));
    const own = found.filter(({ personId }) => personId === member.personId);
    return { data: own.map(({ companyId, phone }) => ({ companyId, phone })) };
  }

  @Get(':id')
  @Requires('people.edit')
  @Endpoint({ params: z.object({ id: idSchema }), response: profileSchema })
  async read(@Param() { id }: { id: string }, @CurrentMember() member: CompanyMember) {
    const found = await withCompany(member, (tx) => tx.select().from(membership));
    const one = found.find((row) => row.id === id);
    if (!one) throw new ApiProblem('not_found');
    return { companyId: one.companyId, phone: one.phone };
  }
}

@Controller('claims')
class ClaimsController {
  @Get()
  @SignedIn()
  @RateLimit('claim')
  @Endpoint({ response: z.object({ ok: z.boolean() }) })
  claim() {
    return { ok: true };
  }
}

@Module({ controllers: [ProfilesController, ClaimsController] })
class TestModule {}

describe.skipIf(noDatabase)('R0-15 the guard on the seed companies', { timeout: 40_000 }, () => {
  let api: Awaited<ReturnType<typeof seededApi>>;

  beforeAll(async () => {
    api = await seededApi('r0_15_api', { imports: [TestModule] });
  }, 60_000);

  afterAll(() => api.stop());

  beforeEach(() => api.admin.query('delete from security_event'));

  afterEach(async () => {
    vi.restoreAllMocks();
    await api.admin.query("update membership set status = 'active', deactivated_at = null");
  });

  const attempts = () =>
    rows<Record<string, unknown>>(
      api.admin,
      `select outcome, person_id, route, target_id from security_event
       where event = 'access' order by created_at, id`,
    );

  const deactivate = (membershipId: string) =>
    api.admin.query(
      "update membership set status = 'deactivated', deactivated_at = now() where id = $1",
      [membershipId],
    );

  it('R0-15.AC1 a sign-in that still waits for its code gets 401 on a company call', async () => {
    const browser = visitor(api.url);
    // Nobody else's test: his code may still be on its way when this one ends.
    const { email } = seed.as('Tomasz Nowak');
    const asked = await browser.post('sign-in', { email, password: seed.password });
    expect(asked.body).toMatchObject({ status: 'code_needed' });
    const refused = await browser.call('GET', 'profiles', undefined, at(harbour));
    expect(answer(refused)).toMatchObject({ status: 401, body: { code: 'not_signed_in' } });
  });

  it("R0-15.AC2 another company's id gets the same 404 as an id nobody has", async () => {
    const aoife = await api.signIn('Aoife Byrne');
    const theirs = await aoife.call('GET', 'profiles', undefined, at(meadowbrook));
    const nobodys = await aoife.call('GET', 'profiles', undefined, at(newId()));
    expect(theirs).toMatchObject({ status: 404, body: { code: 'not_found' } });
    expect(answer(theirs)).toEqual(answer(nobodys));
    expect([...theirs.headers.keys()]).toEqual([...nobodys.headers.keys()]);
    expect(JSON.stringify(theirs.body)).not.toContain('Meadowbrook');
  });

  it('R0-15.AC3 Chidi gets the data of the company he names, on one session', async () => {
    const chidi = await api.signIn('Chidi Okafor', 'Harbour Guard Security');
    for (const name of ['Harbour Guard Security', 'Meadowbrook Care'] as const) {
      const { companyId, phone } = seed.as('Chidi Okafor', name);
      const { body } = await chidi.call('GET', 'profiles', undefined, at(companyId));
      expect(body).toEqual({ data: [{ companyId, phone }] });
    }
    expect(await rows(api.admin, "select 1 from security_event where event = 'access'")).toEqual(
      [],
    );
  });

  it('R0-15.AC7 a deactivated person is out of the company within 60 seconds', async () => {
    const sean = await api.signIn('Sean Murphy');
    const call = async () => (await sean.call('GET', 'profiles', undefined, at(harbour))).status;
    expect(await call()).toBe(200);
    await deactivate(seed.as('Sean Murphy').membershipId);

    const clock = performance.now.bind(performance);
    vi.spyOn(performance, 'now').mockImplementation(() => clock() + 60_000);
    expect(await call()).toBe(404);
    // Only the company: the login still works.
    expect((await sean.session()).status).toBe(200);
  });

  it('R0-15.AC8 lists the active memberships of the person, and needs no company', async () => {
    const chidi = await api.signIn('Chidi Okafor', 'Harbour Guard Security');
    const name = { givenName: 'Chidi', familyName: 'Okafor' };
    const inHarbour = {
      companyId: harbour,
      companyName: 'Harbour Guard Security',
      companyCode: 'K7QX3M',
      accessRole: 'worker',
      ...name,
    };
    const inMeadowbrook = {
      companyId: meadowbrook,
      companyName: 'Meadowbrook Care',
      companyCode: 'M4DWBK',
      accessRole: 'worker',
      ...name,
    };
    const list = async () => (await chidi.call('GET', 'me/memberships')).body;
    expect(await list()).toEqual({ data: [inHarbour, inMeadowbrook], nextCursor: null });

    await deactivate(seed.as('Chidi Okafor', 'Harbour Guard Security').membershipId);
    expect(await list()).toEqual({ data: [inMeadowbrook], nextCursor: null });
    await deactivate(seed.as('Chidi Okafor', 'Meadowbrook Care').membershipId);
    expect(await list()).toEqual({ data: [], nextCursor: null });
  });

  it('R0-15.AC10 logs who asked, on which route, and for which company or record', async () => {
    const aoife = await api.signIn('Aoife Byrne');
    const grace = seed.as('Grace Adeyemi');
    const own = seed.as('Sean Murphy').membershipId;
    expect((await aoife.call('GET', `profiles/${own}`, undefined, at(harbour))).status).toBe(200);
    expect(await attempts()).toEqual([]);

    await aoife.call('GET', 'profiles', undefined, at(meadowbrook));
    const record = `profiles/${grace.membershipId}`;
    expect((await aoife.call('GET', record, undefined, at(harbour))).status).toBe(404);
    const attempt = { outcome: 'refused', person_id: seed.as('Aoife Byrne').personId };
    expect(await attempts()).toEqual([
      { ...attempt, route: 'GET /v1/profiles', target_id: meadowbrook },
      { ...attempt, route: 'GET /v1/profiles/:id', target_id: grace.membershipId },
    ]);
  });

  it('R0-15.AC12 each person has a limit of their own, whatever address they call from', async () => {
    const aoife = await api.signIn('Aoife Byrne');
    const declan = await api.signIn('Declan Walsh');
    // `undefined` counts for real, in the database.
    const { url } = await api.start({ countHit: undefined });
    const claim = async (cookies: Map<string, string>, ip: string) => {
      const browser = visitor(url);
      for (const [name, value] of cookies) browser.cookies.set(name, value);
      return (await browser.call('GET', 'claims', undefined, { 'x-real-ip': ip })).status;
    };
    const { hits } = rateLimits.claim;
    const [office, home] = ['203.0.113.7', '203.0.113.8'];

    for (let i = 0; i < hits; i++) {
      expect(await claim(aoife.cookies, i % 2 ? office : home)).toBe(200);
      expect(await claim(declan.cookies, office)).toBe(200);
    }
    expect(await claim(aoife.cookies, office)).toBe(429);
    expect(await claim(aoife.cookies, home)).toBe(429);
    expect(await claim(declan.cookies, home)).toBe(429);

    // Nobody: counted by address, and refused as signed out until the limit.
    for (let i = 0; i < hits; i++) expect(await claim(new Map(), office)).toBe(401);
    expect(await claim(new Map(), office)).toBe(429);
    expect(await claim(new Map(), home)).toBe(401);
  });
});
