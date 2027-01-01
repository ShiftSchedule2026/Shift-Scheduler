import { idSchema } from '@app/contracts';
import { insertCompany, membership, newId, saveVersion, withCompany } from '@app/db';
import { seed } from '@app/db/seed';
import { noDatabase, rows } from '@app/db/test/test-database';
import { harbourGuard, person } from '@app/db/test/two-companies';
import { Body, Controller, Get, HttpCode, Module, Param, Patch, Post, Query } from '@nestjs/common';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { Public, Requires, SignedIn } from '../access/access.js';
import {
  type CompanyMember,
  CurrentMember,
  CurrentPerson,
  type SignedInPerson,
} from '../access/caller.js';
import { createApp } from '../app.js';
import { audit } from '../audit/audit.js';
import { Endpoint } from '../http/endpoint.js';
import { ApiProblem } from '../http/problem.js';
import { openApiDocument } from '../http/openapi.js';
import { listRoutes } from '../http/routes.js';
import '../jobs/all-jobs.js';
import { definedJobs, defineJob } from '../jobs/define-job.js';
import { enqueue } from '../jobs/enqueue.js';
import { startWorker } from '../jobs/start-worker.js';
import { JsonLogger } from '../logging/logger.js';
import { seededApi } from '../test-seeded-api.js';
import { webOrigin } from '../test-visitor.js';
import { deleteOldKeys } from './delete-old-keys.job.js';
import { Idempotent, NewCompanyId } from './idempotent.js';
import { savedOrConflict } from './saved-or-conflict.js';

const harbour = seed.as('Niamh Kelly').companyId;
const inHarbour = { 'X-Company-Id': harbour };

/** Stands in for a message: queued in the same transaction as the record. */
const welcome = defineJob({
  name: 'test-welcome',
  scope: 'company',
  payload: z.object({ companyId: idSchema, membershipId: idSchema }),
  key: ({ membershipId }) => membershipId,
  retry: { limit: 0, delaySeconds: 1 },
  run: () => Promise.resolve(),
});

const personSchema = z.object({ id: idSchema, givenName: z.string(), version: z.int() });
const addSchema = z.object({ givenName: z.string().min(1), familyName: z.string() });
const warningSchema = z.object({ field: z.string(), message: z.string() });

const toPerson = ({ id, givenName, version }: typeof membership.$inferSelect) => ({
  id,
  givenName,
  version,
});

/** Endpoints that exist only in this test. They save real rows, as a feature will. */
@Controller('crew')
class CrewController {
  @Post()
  @Requires('people.edit')
  @Idempotent()
  @Endpoint({
    query: z.object({ note: z.string().optional() }),
    body: addSchema,
    response: z.object({ data: personSchema, warnings: z.array(warningSchema) }),
  })
  async add(
    @Body() { givenName, familyName }: z.infer<typeof addSchema>,
    @Query() _query: { note?: string },
    @CurrentMember() member: CompanyMember,
  ) {
    return withCompany(member, async (tx) => {
      const id = newId();
      const [added] = await tx
        .insert(membership)
        .values(person({ id, companyId: member.companyId, givenName, familyName }))
        .returning();
      if (!added) throw new Error('Nobody was added.');
      if (familyName === 'Slow') await tx.execute('select pg_sleep(0.3)');
      await enqueue(tx, welcome, { companyId: member.companyId, membershipId: id });
      await audit.record(tx, {
        action: 'membership.created',
        recordType: 'membership',
        recordId: id,
        recordCode: added.code,
        before: null,
        after: added,
      });
      // A rule that blocks, found only once everything was written.
      if (familyName === 'Blocked') {
        throw new ApiProblem('rule_breach', {
          issues: [{ field: 'familyName', message: 'Blocked by a rule' }],
        });
      }
      const warnings =
        familyName === 'Warned' ? [{ field: 'familyName', message: 'Close to a limit' }] : [];
      return { data: toPerson(added), warnings };
    });
  }

  @Patch(':id')
  @Requires('people.edit')
  @Endpoint({
    params: z.object({ id: idSchema }),
    body: z.object({ version: z.int(), givenName: z.string() }),
    response: personSchema,
  })
  async edit(
    @Param() { id }: { id: string },
    @Body() { version, ...changes }: { version: number; givenName: string },
    @CurrentMember() member: CompanyMember,
  ) {
    return withCompany(member, async (tx) =>
      toPerson(
        savedOrConflict(await saveVersion(tx, membership, { id, version }, changes), toPerson),
      ),
    );
  }

  @Post(':id/welcome')
  @HttpCode(202)
  @Requires('people.edit')
  @Idempotent()
  @Endpoint({ params: z.object({ id: idSchema }), response: z.object({ sentTo: idSchema }) })
  async welcome(@Param() { id }: { id: string }, @CurrentMember() member: CompanyMember) {
    await withCompany(member, (tx) =>
      enqueue(tx, welcome, { companyId: member.companyId, membershipId: id }),
    );
    return { sentTo: id };
  }

  @Get()
  @Requires('people.edit')
  @Endpoint({ response: z.object({ ok: z.boolean() }) })
  read() {
    return { ok: true };
  }

  @Post('nowhere')
  @SignedIn()
  @Endpoint({ response: z.object({ ok: z.boolean() }) })
  nowhere() {
    return { ok: true };
  }
}

/** As sign-up will be (Release 1): somebody signed in, and no company until this makes one. */
@Controller('test-companies')
class CompaniesController {
  @Post()
  @SignedIn()
  @Idempotent()
  @Endpoint({ response: z.object({ id: idSchema, code: z.string() }) })
  async create(@CurrentPerson() { personId }: SignedInPerson, @NewCompanyId() companyId: string) {
    return withCompany({ companyId, personId }, async (tx) => {
      const { id, code } = await insertCompany(tx, { ...harbourGuard, id: companyId });
      return { id, code };
    });
  }
}

@Module({ controllers: [CrewController, CompaniesController] })
class TestModule {}

describe.skipIf(noDatabase)('R0-16 safe writes', { timeout: 40_000 }, () => {
  let api: Awaited<ReturnType<typeof seededApi>>;
  let niamh: Awaited<ReturnType<typeof api.signIn>>;

  beforeAll(async () => {
    api = await seededApi('r0_16_api', { imports: [TestModule] });
    niamh = await api.signIn('Niamh Kelly');
  }, 60_000);

  afterAll(() => api.stop());

  afterEach(() => api.admin.query(`delete from membership where code like 'K7QX3M-PE-%-%'`));

  /** What a write leaves behind: people, queued jobs, audit entries. */
  async function saved() {
    const [found] = await rows<{ people: number; jobs: number; audits: number }>(
      api.admin,
      `select (select count(*)::int from membership) as people,
              (select count(*)::int from pgboss.job where name = 'test-welcome') as jobs,
              (select count(*)::int from audit_event) as audits`,
    );
    if (!found) throw new Error('No counts.');
    return found;
  }

  const withKey = (key: string = newId()) => ({ ...inHarbour, 'Idempotency-Key': key });

  const keys = async () => (await rows(api.admin, 'select from idempotency_key')).length;

  describe('idempotency keys', () => {
    const body = { givenName: 'Priya', familyName: 'Sharma' };

    it('R0-16.AC1 refuses a call with no key, or one that is not a UUID', async () => {
      const before = await saved();
      for (const headers of [
        inHarbour,
        withKey(''),
        withKey('a'),
        withKey(`${newId()}0`),
        withKey(`${newId()}, ${newId()}`),
      ]) {
        expect(await niamh.call('POST', 'crew', body, headers)).toMatchObject({
          status: 400,
          body: { code: 'bad_request', issues: [{ field: 'Idempotency-Key' }] },
        });
      }
      expect(await saved()).toEqual(before);
    });

    it('R0-16.AC2 the same call twice does the work once, and gets the first answer', async () => {
      const before = await saved();
      const key = newId();
      const first = await niamh.call('POST', 'crew', body, withKey(key));
      // A UUID is the same in capitals.
      const second = await niamh.call('POST', 'crew', body, withKey(key.toUpperCase()));
      expect(first.status).toBe(201);
      expect([second.status, second.body]).toEqual([first.status, first.body]);
      expect(await saved()).toEqual({
        people: before.people + 1,
        jobs: before.jobs + 1,
        audits: before.audits + 1,
      });
    });

    it('R0-16.AC2 the first answer comes back with its own status, whatever changed since', async () => {
      const added = await niamh.call('POST', 'crew', body, withKey());
      const { id } = added.body['data'] as { id: string };
      const key = newId();
      const send = () => niamh.call('POST', `crew/${id}/welcome`, undefined, withKey(key));
      expect(await send()).toMatchObject({ status: 202, body: { sentTo: id } });
      await api.admin.query('delete from membership where id = $1', [id]);
      expect(await send()).toMatchObject({ status: 202, body: { sentTo: id } });
    });

    it('R0-16.AC2 a call that failed keeps no answer, so it can be put right and sent again', async () => {
      const key = newId();
      const before = await keys();
      const blocked = { ...body, familyName: 'Blocked' };
      expect((await niamh.call('POST', 'crew', blocked, withKey(key))).status).toBe(422);
      expect(await keys()).toBe(before);
      expect((await niamh.call('POST', 'crew', body, withKey(key))).status).toBe(201);
    });

    it('R0-16.AC3 the same key with another body, or for another record, answers 409', async () => {
      const key = newId();
      const first = await niamh.call('POST', 'crew', body, withKey(key));
      const { id } = first.body['data'] as { id: string };
      const before = await saved();
      const conflict = { status: 409, body: { code: 'idempotency_conflict' } };
      const other = { ...body, givenName: 'Orla' };
      expect(await niamh.call('POST', 'crew', other, withKey(key))).toMatchObject(conflict);

      // No body at all: only the address says whom it is for.
      const sent = newId();
      const welcomeTo = (to: string) =>
        niamh.call('POST', `crew/${to}/welcome`, undefined, withKey(sent));
      expect((await welcomeTo(id)).status).toBe(202);
      expect(await welcomeTo(newId())).toMatchObject(conflict);
      expect((await saved()).people).toBe(before.people);
    });

    it('R0-16.AC4 identical calls at the same moment create one record, on any API instance', async () => {
      const before = await saved();
      const other = await api.start();
      const key = newId();
      const slow = { givenName: 'Priya', familyName: 'Slow' };
      const cookie = [...niamh.cookies].map(([name, value]) => `${name}=${value}`).join('; ');
      const replies = await Promise.all(
        [api.url, other.url, api.url, other.url].map(async (url) => {
          const response = await fetch(`${url}/v1/crew`, {
            method: 'POST',
            headers: { ...withKey(key), Cookie: cookie, Origin: webOrigin },
            body: JSON.stringify(slow),
          });
          return { status: response.status, body: await response.text() };
        }),
      );
      expect(replies[0]?.status).toBe(201);
      expect(new Set(replies.map((reply) => JSON.stringify(reply))).size).toBe(1);
      expect(await saved()).toEqual({
        people: before.people + 1,
        jobs: before.jobs + 1,
        audits: before.audits + 1,
      });
    });

    it('R0-16.AC5 another person, or the same one in another company, has keys of their own', async () => {
      const key = newId();
      const id = async (who: typeof niamh, headers: object) => {
        const reply = await who.call('POST', 'crew', body, headers);
        expect(reply.status).toBe(201);
        return (reply.body['data'] as { id: string }).id;
      };
      const declan = await api.signIn('Declan Walsh');
      // Niamh Kelly helps out at Meadowbrook too, for this test.
      const { companyId } = seed.as('Grace Adeyemi');
      await api.admin.query(
        `insert into membership (id, company_id, person_id, code, status, access_role, given_name,
                                 family_name, language)
         values ($1, $2, $3, 'M4DWBK-PE-test', 'active', 'admin', 'Niamh', 'Kelly', 'en')`,
        [newId(), companyId, seed.as('Niamh Kelly').personId],
      );
      const ids = [
        await id(niamh, withKey(key)),
        await id(declan, withKey(key)),
        await id(niamh, { ...withKey(key), 'X-Company-Id': companyId }),
      ];
      expect(new Set(ids).size).toBe(3);
      expect(await id(niamh, withKey(key))).toBe(ids[0]);
    });

    it('R0-16.AC9 a sign-up sent twice makes one company, and its key belongs to it', async () => {
      const key = newId();
      const signUp = () =>
        niamh.call('POST', 'test-companies', undefined, { 'Idempotency-Key': key });
      const [first, second] = [await signUp(), await signUp()];
      expect(first.status).toBe(201);
      expect(second.body).toEqual(first.body);
      expect(
        await rows(api.admin, `select company_id from idempotency_key where key = '${key}'`),
      ).toEqual([{ company_id: first.body['id'] }]);
      // Another key is another company.
      const other = await niamh.call('POST', 'test-companies', undefined, {
        'Idempotency-Key': newId(),
      });
      expect(other.body['id']).not.toBe(first.body['id']);
    });

    it('R0-16.AC6 a daily job deletes old keys in every company', async () => {
      expect(definedJobs.get(deleteOldKeys.name)).toMatchObject({
        scope: 'company',
        schedule: expect.stringMatching(/^\d+ \d+ \* \* \*$/) as string,
      });
      await niamh.call('POST', 'crew', body, withKey());
      await niamh.call('POST', 'test-companies', undefined, { 'Idempotency-Key': newId() });
      await api.admin.query(`update idempotency_key set created_at = now() - interval '25 hours'`);
      const recent = newId();
      await niamh.call('POST', 'crew', body, withKey(recent));

      const worker = await startWorker({
        logger: new JsonLogger(() => undefined),
        pollingIntervalSeconds: 0.5,
        cronMonitorIntervalSeconds: 1,
      });
      try {
        // As if no worker had run for days: this one makes up for the run it missed.
        await api.admin.query(`
          update pgboss.schedule set created_on = now() - interval '3 days', sent_on = null;
          update pgboss.version set cron_on = now() - interval '3 days'`);
        await vi.waitFor(
          async () =>
            expect(await rows(api.admin, 'select key from idempotency_key')).toEqual([
              { key: recent },
            ]),
          { timeout: 20_000, interval: 200 },
        );
      } finally {
        await worker.stop();
      }
    });

    it('R0-16.AC1 the OpenAPI document says which calls need a key', () => {
      const { paths } = openApiDocument(listRoutes(api.app));
      const parameters = (path: string, method: string) =>
        paths[path]?.[method]?.parameters?.map((one) => `${one.in} ${one.name} ${one.required}`);
      expect(parameters('/v1/crew', 'post')).toEqual([
        'query note false',
        'query validateOnly false',
        'header Idempotency-Key true',
      ]);
      expect(parameters('/v1/crew/{id}', 'patch')).toEqual([
        'path id true',
        'query validateOnly false',
      ]);
      expect(parameters('/v1/crew', 'get')).toBeUndefined();
      expect(parameters('/v1/test-companies', 'post')).toEqual(['header Idempotency-Key true']);
    });
  });

  describe('version conflicts', () => {
    it('R0-16.AC7 a stale version answers 409 with the record as it is now', async () => {
      const added = await niamh.call(
        'POST',
        'crew',
        { givenName: 'Priya', familyName: 'Sharma' },
        withKey(),
      );
      const { id } = added.body['data'] as { id: string };
      const edit = (version: number, givenName: string) =>
        niamh.call('PATCH', `crew/${id}`, { version, givenName }, inHarbour);

      expect(await edit(1, 'Orla')).toMatchObject({
        status: 200,
        body: { id, givenName: 'Orla', version: 2 },
      });
      const late = await edit(1, 'Sean');
      expect(late).toMatchObject({ status: 409, body: { code: 'version_conflict' } });
      // What the endpoint returns for a record, and no other column of it.
      expect(late.body['current']).toEqual({ id, givenName: 'Orla', version: 2 });
      expect((await edit(2, 'Sean')).body).toEqual({ id, givenName: 'Sean', version: 3 });
    });

    it('R0-16.AC7 a record that is not there answers 404', async () => {
      const reply = await niamh.call(
        'PATCH',
        `crew/${newId()}`,
        { version: 1, givenName: 'Orla' },
        inHarbour,
      );
      expect(reply).toMatchObject({ status: 404, body: { code: 'not_found' } });
    });
  });

  describe('checking without saving', () => {
    const add = (familyName: string, query = '') =>
      niamh.call(
        'POST',
        `crew${query}`,
        { givenName: 'Priya', familyName },
        // A check saves nothing, so it needs no key.
        query.includes('validateOnly=true') ? inHarbour : withKey(),
      );

    it('R0-16.AC8 gives the warnings of the real call, and saves nothing', async () => {
      const before = await saved();
      const checked = await add('Warned', '?validateOnly=true');
      expect(await saved()).toEqual(before);
      const real = await add('Warned');
      expect(checked.status).toBe(real.status);
      expect(checked.body['warnings']).toEqual([
        { field: 'familyName', message: 'Close to a limit' },
      ]);
      expect(checked.body['warnings']).toEqual(real.body['warnings']);
      // The same three writes, really made.
      expect(await saved()).toEqual({
        people: before.people + 1,
        jobs: before.jobs + 1,
        audits: before.audits + 1,
      });
    });

    it('R0-16.AC8 gives the 422 findings of the real call, and saves nothing', async () => {
      const before = await saved();
      for (const familyName of ['Blocked', 7 as never]) {
        const checked = await add(familyName, '?validateOnly=true');
        const real = await add(familyName);
        expect(checked.status).toBe(422);
        expect({ ...checked.body, requestId: '' }).toEqual({ ...real.body, requestId: '' });
      }
      expect(await saved()).toEqual(before);
    });

    it('R0-16.AC8 an edit is checked against the version too, and is not saved', async () => {
      const { id } = (await add('Sharma')).body['data'] as { id: string };
      const edit = (version: number, query = '') =>
        niamh.call('PATCH', `crew/${id}${query}`, { version, givenName: 'Orla' }, inHarbour);
      expect((await edit(1, '?validateOnly=true')).status).toBe(200);
      expect((await edit(5, '?validateOnly=true')).status).toBe(409);
      expect((await edit(1)).body['version']).toBe(2);
    });

    it('R0-16.AC8 a check leaves its key free for the real call', async () => {
      const key = newId();
      const send = (query: string, givenName: string) =>
        niamh.call('POST', `crew${query}`, { givenName, familyName: 'Sharma' }, withKey(key));
      const before = await keys();
      expect((await send('?validateOnly=true', 'Pri')).status).toBe(201);
      expect(await keys()).toBe(before);
      expect((await send('', 'Priya')).body['data']).toMatchObject({ givenName: 'Priya' });
    });

    it('R0-16.AC8 false saves, and the endpoint keeps its other query fields', async () => {
      const before = await saved();
      expect((await add('Sharma', '?validateOnly=false&note=a')).status).toBe(201);
      expect((await saved()).people).toBe(before.people + 1);
      expect((await add('Sharma', '?validateOnly=true&note=a')).status).toBe(201);
      expect((await add('Sharma', '?validateOnly=true&other=a')).status).toBe(400);
      expect((await saved()).people).toBe(before.people + 1);
    });

    it('R0-16.AC8 is refused, never ignored, where it cannot be kept', async () => {
      const before = await saved();
      const refused = { status: 400, body: { issues: [{ field: 'validateOnly' }] } };
      for (const query of ['yes', '', 'true&validateOnly=true']) {
        expect(await add('Sharma', `?validateOnly=${query}`)).toMatchObject(refused);
      }
      // No company, so no transaction of ours to undo.
      const nowhere = await niamh.call('POST', 'crew/nowhere?validateOnly=true');
      expect(nowhere).toMatchObject(refused);
      expect(await niamh.call('GET', 'crew?validateOnly=true', undefined, inHarbour)).toMatchObject(
        refused,
      );
      expect(await saved()).toEqual(before);
    });
  });
});

describe('R0-16 a route that cannot keep its keys', () => {
  @Controller('open')
  class OpenController {
    @Post()
    @Public()
    @Idempotent()
    @Endpoint({ response: z.object({ ok: z.boolean() }) })
    open() {
      return { ok: true };
    }
  }
  @Controller('edits')
  class EditsController {
    @Patch()
    @SignedIn()
    @Idempotent()
    @Endpoint({ response: z.object({ ok: z.boolean() }) })
    edit() {
      return { ok: true };
    }
  }

  it.each([
    ['POST /v1/open', OpenController],
    ['PATCH /v1/edits', EditsController],
  ])('R0-16.AC5 the API does not start with %s: a key needs a person', async (name, controller) => {
    @Module({ controllers: [controller] })
    class RefusedModule {}
    await expect(
      createApp(
        { WEB_ORIGINS: webOrigin, CLIENT_IP_HEADER: 'x-real-ip' },
        { imports: [RefusedModule], logSink: () => undefined },
      ),
    ).rejects.toThrow(name);
  });
});
