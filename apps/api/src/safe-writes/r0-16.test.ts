import { idSchema } from '@app/contracts';
import { membership, newId, saveVersion, withCompany } from '@app/db';
import { seed } from '@app/db/seed';
import { noDatabase, rows } from '@app/db/test/test-database';
import { person } from '@app/db/test/two-companies';
import { Body, Controller, Get, Module, Param, Patch, Post, Query } from '@nestjs/common';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { Requires, SignedIn } from '../access/access.js';
import { type CompanyMember, CurrentMember } from '../access/caller.js';
import { audit } from '../audit/audit.js';
import { Endpoint } from '../http/endpoint.js';
import { ApiProblem } from '../http/problem.js';
import { defineJob } from '../jobs/define-job.js';
import { enqueue } from '../jobs/enqueue.js';
import { seededApi } from '../test-seeded-api.js';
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

@Module({ controllers: [CrewController] })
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

  describe('version conflicts', () => {
    it('R0-16.AC7 a stale version answers 409 with the record as it is now', async () => {
      const added = await niamh.call(
        'POST',
        'crew',
        { givenName: 'Priya', familyName: 'Sharma' },
        inHarbour,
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
      niamh.call('POST', `crew${query}`, { givenName: 'Priya', familyName }, inHarbour);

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
