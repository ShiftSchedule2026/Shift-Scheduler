import { idSchema } from '@app/contracts';
import { auditEvent, membership, newId, type Transaction, withCompany } from '@app/db';
import { createTestDatabase, noDatabase, rows } from '@app/db/test/test-database';
import {
  chidi,
  createTwoCompanies,
  harbourGuard,
  meadowbrookCare,
} from '@app/db/test/two-companies';
import { fakeMonitoring } from '@app/vendors';
import { Controller, Delete, Module, Param, Patch, Post } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { Public } from '../access/access.js';
import { createApp } from '../app.js';
import { Endpoint } from '../http/endpoint.js';
import { listRoutes } from '../http/routes.js';
import '../jobs/all-jobs.js';
import { definedJobs, defineJob } from '../jobs/define-job.js';
import { enqueue } from '../jobs/enqueue.js';
import { startWorker } from '../jobs/start-worker.js';
import { JsonLogger, logContext } from '../logging/logger.js';
import { neverLimited } from '../test-setup.js';
import { audit, type AuditChange } from './audit.js';
import { changedFields } from './changed-fields.js';
import { checkAuditChain } from './check-audit-chain.job.js';

type Member = typeof membership.$inferSelect;

const harbour = { companyId: harbourGuard.id, personId: null };
const meadowbrook = { companyId: meadowbrookCare.id, personId: null };
const asChidi = { companyId: harbourGuard.id, personId: chidi };

/** Runs `work` as an API request would, and gives it the request's id. */
function inRequest<T>(work: (requestId: string) => Promise<T>): Promise<T> {
  const requestId = `req_${newId()}`;
  return logContext.run({ requestId }, () => work(requestId));
}

async function chidiIn(tx: Transaction): Promise<Member> {
  const found = await tx.select().from(membership);
  const own = found.find(({ personId }) => personId === chidi);
  if (!own) throw new Error('Chidi Okafor is not in this company.');
  return own;
}

/** Changes Chidi Okafor's membership with `set`, and records it in the same transaction. */
async function changeChidi(tx: Transaction, set: string): Promise<Member> {
  const before = await chidiIn(tx);
  await tx.execute(
    `update membership set ${set}, version = version + 1, updated_at = now()
     where id = '${before.id}'`,
  );
  const after = await chidiIn(tx);
  await audit.record(tx, {
    action: 'membership.updated',
    recordType: 'membership',
    recordId: after.id,
    recordCode: after.code,
    before,
    after,
  });
  return after;
}

/** A change to the company itself, for tests that are not about its fields. */
const companyChange = (companyId: string): AuditChange => ({
  action: 'company.updated',
  recordType: 'company',
  recordId: companyId,
  recordCode: 'K7QX3M',
  before: { name: 'Harbour Guard' },
  after: { name: 'Harbour Guard Security' },
});

// Runs in the worker, to see what its entries say.
const recording = defineJob({
  name: 'test-recording',
  scope: 'company',
  payload: z.object({ companyId: idSchema }),
  key: () => 'one',
  retry: { limit: 0, delaySeconds: 1 },
  run: ({ companyId }, tx) => audit.record(tx, companyChange(companyId)),
});

describe('R0-19 the changed fields', () => {
  it('R0-19.AC3 keeps only what differs, comparing dates and nested values by content', () => {
    const at = '2027-03-28T01:30:00.000Z';
    const before = { name: 'A', deactivatedAt: new Date(at), settings: { flags: {} }, phone: null };
    const after = { name: 'B', deactivatedAt: new Date(at), settings: { flags: {} }, phone: null };
    expect(changedFields(before, after)).toEqual({ before: { name: 'A' }, after: { name: 'B' } });
    expect(changedFields(before, { ...before, settings: { flags: { a: 1 } } })).toEqual({
      before: { settings: { flags: {} } },
      after: { settings: { flags: { a: 1 } } },
    });
    expect(changedFields({ ...before, deactivatedAt: null }, before)).toEqual({
      before: { deactivatedAt: null },
      after: { deactivatedAt: at },
    });
  });

  it('R0-19.AC3 leaves out the columns that change with every save', () => {
    const row = { id: 'a', companyId: 'b', createdBy: null, version: 1, updatedAt: new Date(0) };
    expect(changedFields(row, { ...row, version: 2, updatedAt: new Date(1) })).toEqual({
      before: {},
      after: {},
    });
  });

  it('R0-19.AC3 keeps every field of a new or deleted record on its one side', () => {
    expect(changedFields(null, { id: 'a', name: 'A' })).toEqual({
      before: null,
      after: { name: 'A' },
    });
    expect(changedFields({ id: 'a', name: 'A' }, null)).toEqual({
      before: { name: 'A' },
      after: null,
    });
  });

  it('R0-19.AC3 refuses two sides with different fields, naming them and not their values', () => {
    const wrong = () => changedFields({ name: 'A', phone: '+353 1 555 0100' }, { name: 'B' });
    expect(wrong).toThrow(/phone/);
    expect(wrong).not.toThrow(/555/);
  });
});

describe('R0-19 the integrity job', () => {
  it('R0-19.AC5 runs every day for every open company', () => {
    expect(definedJobs.get(checkAuditChain.name)).toMatchObject({
      scope: 'company',
      schedule: expect.stringMatching(/^\d+ \d+ \* \* \*$/) as string,
    });
  });
});

/** Test-only routes: one that records its change, and one whose author forgot. */
@Controller('test-members')
@Public()
class MembersController {
  @Patch(':id')
  @Endpoint({ params: z.object({ id: idSchema }), response: z.object({ id: idSchema }) })
  async update(@Param() { id }: { id: string }) {
    await withCompany(asChidi, (tx) => changeChidi(tx, `language = 'pl'`));
    return { id };
  }

  @Delete('forgotten')
  @Endpoint({ response: z.object({ id: idSchema }) })
  async forget() {
    await withCompany(asChidi, (tx) =>
      tx.execute(`update membership set language = 'en' where person_id = '${chidi}'`),
    );
    return { id: chidi };
  }

  @Post('untried')
  @Endpoint({ response: z.object({ id: idSchema }) })
  untried() {
    return { id: chidi };
  }
}

@Module({ controllers: [MembersController] })
class MembersModule {}

/** How to call each mutating route with valid seed data. A new route adds its call here. */
const validCalls: Record<string, { path?: string; body?: unknown }> = {};

/** Mutating routes that write no audit entry, each with the reason. Keep it short. */
const exempt = new Set([
  // Delivery reports from Resend and Brevo. They update `message_log`, itself a log and not a
  // business record, for whichever company or person the message was; the caller is no one of ours.
  'POST /v1/webhooks/resend',
  'POST /v1/webhooks/brevo',
  // Staging only. It throws on purpose and changes nothing (R0-25.AC1).
  'POST /v1/test-error',
  // Signing up, in and out, resetting a password (R0-09) and emailed codes (R0-10). A login belongs to no company, and an
  // audit entry must. `security_event` records them instead (PRD D46).
  'POST /v1/auth/sign-up',
  'POST /v1/auth/sign-up/code',
  'POST /v1/auth/sign-in',
  'POST /v1/auth/sign-in/code',
  'POST /v1/auth/code',
  'POST /v1/auth/password-reset',
  'POST /v1/auth/password-reset/code',
  'POST /v1/auth/password-reset/password',
  'POST /v1/auth/sign-out',
]);

describe.skipIf(noDatabase)('R0-19 the audit log', { timeout: 40_000 }, () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let admin: Awaited<ReturnType<(typeof database)['connect']>>;
  let app: NestExpressApplication | undefined;

  beforeAll(async () => {
    database = await createTestDatabase('r0_19_api');
    // `@app/db` reads it on first use, which is after this.
    vi.stubEnv('DATABASE_URL', database.env['DATABASE_URL']);
    admin = await database.connect(database.env['DATABASE_ADMIN_URL']);
    await createTwoCompanies(withCompany);
  }, 60_000);

  afterEach(async () => {
    await app?.close();
    app = undefined;
    fakeMonitoring.alerts.length = 0;
  });

  afterAll(async () => {
    vi.unstubAllEnvs();
    await database.drop();
  });

  /** The entries of one request or job, read around the policies. */
  const entriesOf = (requestId: string) =>
    rows<Record<string, unknown>>(
      admin,
      `select * from audit_event where request_id = '${requestId}' order by occurred_at`,
    );
  const languageOf = async () => (await withCompany(harbour, chidiIn)).language;

  /** Runs jobs in a real worker until each is completed. */
  async function runJobs(work: () => Promise<void>, count: number): Promise<void> {
    await admin.query('delete from pgboss.job');
    await work();
    const logger = new JsonLogger(() => undefined, 'worker');
    const worker = await startWorker({ logger, pollingIntervalSeconds: 0.5 });
    try {
      await vi.waitFor(
        async () =>
          expect(
            await rows(admin, `select 1 from pgboss.job where state = 'completed'`),
          ).toHaveLength(count),
        { timeout: 20_000, interval: 100 },
      );
    } finally {
      await worker.stop();
    }
  }
  const checkBothChains = () =>
    runJobs(async () => {
      for (const ctx of [harbour, meadowbrook]) {
        await withCompany(ctx, (tx) => enqueue(tx, checkAuditChain, { companyId: ctx.companyId }));
      }
    }, 2);
  const alerts = async () => {
    await fakeMonitoring.flush();
    return fakeMonitoring.alerts.map(({ alert, message }) => [alert, message]);
  };

  it('R0-19.AC2 a change and its entry are saved together', async () => {
    await inRequest(async (requestId) => {
      await withCompany(asChidi, (tx) => changeChidi(tx, `language = 'fr'`));
      expect(await entriesOf(requestId)).toHaveLength(1);
      expect(await languageOf()).toBe('fr');
    });
  });

  it('R0-19.AC2 a transaction that rolls back leaves no entry', async () => {
    await inRequest(async (requestId) => {
      await expect(
        withCompany(asChidi, async (tx) => {
          await changeChidi(tx, `language = 'de'`);
          throw new Error('Changed my mind');
        }),
      ).rejects.toThrow('Changed my mind');
      expect(await entriesOf(requestId)).toEqual([]);
      expect(await languageOf()).not.toBe('de');
    });
  });

  it('R0-19.AC2 a change is undone when its entry cannot be written', async () => {
    // No request and no job: the entry could not say where it came from.
    await expect(withCompany(asChidi, (tx) => changeChidi(tx, `language = 'de'`))).rejects.toThrow(
      /request or job/,
    );
    expect(await languageOf()).not.toBe('de');
  });

  it('R0-19.AC3 changing one field of a membership stores exactly that field', async () => {
    await inRequest(async (requestId) => {
      await withCompany(asChidi, async (tx) => {
        await tx.execute(`update membership set language = 'en' where person_id = '${chidi}'`);
        await changeChidi(tx, `language = 'ga'`);
      });
      expect(await entriesOf(requestId)).toMatchObject([
        { before: { language: 'en' }, after: { language: 'ga' }, sensitive_fields: [] },
      ]);
      const [entry] = await entriesOf(requestId);
      expect(Object.keys(entry?.['before'] ?? {})).toEqual(['language']);
      expect(Object.keys(entry?.['after'] ?? {})).toEqual(['language']);
    });
  });

  it('R0-19.AC4 who, when and which request come from the server', async () => {
    await inRequest(async (requestId) => {
      const started = Date.now();
      const member = await withCompany(asChidi, async (tx) => {
        const own = await chidiIn(tx);
        const forged = {
          ...companyChange(harbour.companyId),
          actorKind: 'system',
          actorMembershipId: null,
          occurredAt: new Date(0),
          requestId: 'req_forged',
        };
        await audit.record(tx, forged);
        return own;
      });
      const [entry, ...others] = await entriesOf(requestId);
      expect(others).toEqual([]);
      expect(entry).toMatchObject({
        company_id: harbour.companyId,
        actor_kind: 'person',
        actor_membership_id: member.id,
        created_by: chidi,
        request_id: requestId,
      });
      // The database's clock is not this machine's.
      expect((entry?.['occurred_at'] as Date).getTime()).toBeGreaterThan(started - 60_000);
      expect(await entriesOf('req_forged')).toEqual([]);
    });
    const change = companyChange(harbour.companyId);
    // @ts-expect-error -- there is no parameter for who made the change
    const refused: AuditChange = { ...change, actorKind: 'system' };
    expect(refused).toBeDefined();
  });

  it('R0-19.AC4 refuses an entry by someone who is not in the company', async () => {
    await inRequest(async (requestId) => {
      await expect(
        withCompany({ ...harbour, personId: newId() }, (tx) =>
          audit.record(tx, companyChange(harbour.companyId)),
        ),
      ).rejects.toMatchObject({ cause: { constraint: 'audit_event_actor_check' } });
      expect(await entriesOf(requestId)).toEqual([]);
    });
  });

  it("R0-19.AC4 a background job's entry is by the system, and names the job", async () => {
    await runJobs(
      () => withCompany(harbour, (tx) => enqueue(tx, recording, { companyId: harbour.companyId })),
      1,
    );
    const [job] = await rows<{ id: string }>(
      admin,
      `select id from pgboss.job where name = '${recording.name}'`,
    );
    expect(await entriesOf(`job_${job?.id}`)).toMatchObject([
      { actor_kind: 'system', actor_membership_id: null, created_by: null },
    ]);
  });

  it('R0-19.AC5 an edited entry makes the job name the company and that entry, and alert', async () => {
    await inRequest(async () => {
      for (const language of ['fr', 'de', 'pl', 'en']) {
        await withCompany(asChidi, (tx) => changeChidi(tx, `language = '${language}'`));
      }
    });
    await checkBothChains();
    expect(await alerts()).toEqual([]);

    const entries = () =>
      rows<{ id: string }>(
        admin,
        `select id from audit_event where company_id = '${harbour.companyId}' order by occurred_at`,
      );
    const chain = await entries();
    const target = chain.at(-3)?.id ?? '';
    const owner = await database.connect(database.env['DATABASE_MIGRATE_URL']);
    await owner.query(`select set_config('app.company_id', '${harbour.companyId}', false)`);
    const edit = (set: string, id: string) =>
      owner.query(`update audit_event set ${set} where id = '${id}'`);
    /** Hashes every entry again, in order. */
    const rebuild = async () => {
      let previous = 'null';
      for (const { id } of await entries()) {
        await edit(`prev_hash = ${previous}`, id);
        await edit('hash = audit_hash(audit_event)', id);
        previous = `(select hash from audit_event where id = '${id}')`;
      }
    };
    const alertFor = (id: string) => [
      'audit-chain',
      expect.stringMatching(new RegExp(`K7QX3M.*${id}`)) as string,
    ];

    expect((await edit(`after = '{"language": "xx"}'`, target)).rowCount).toBe(1);
    await checkBothChains();
    expect(await alerts()).toEqual([alertFor(target)]);

    // Its hash made to fit again: now the next entry no longer follows it.
    fakeMonitoring.alerts.length = 0;
    await edit('hash = audit_hash(audit_event)', target);
    await checkBothChains();
    expect(await alerts()).toEqual([alertFor(chain.at(-2)?.id ?? '')]);

    // A removed entry shows on the one that followed it.
    await rebuild();
    fakeMonitoring.alerts.length = 0;
    await owner.query(`delete from audit_event where id = '${target}'`);
    await checkBothChains();
    expect(await alerts()).toEqual([alertFor(chain.at(-2)?.id ?? '')]);

    // Whole again, for the tests that follow.
    await rebuild();
    fakeMonitoring.alerts.length = 0;
    await checkBothChains();
    expect(await alerts()).toEqual([]);
  });

  it('R0-19.AC6 changes at the same time each get an entry, in a whole chain', async () => {
    await inRequest(async (requestId) => {
      await Promise.all(
        Array.from({ length: 10 }, () =>
          withCompany(asChidi, (tx) => audit.record(tx, companyChange(harbour.companyId))),
        ),
      );
      expect(await entriesOf(requestId)).toHaveLength(10);
    });
    await checkBothChains();
    expect(await alerts()).toEqual([]);
  });

  /** Calls every mutating route that is not exempt, and names those that left no entry. */
  async function unrecordedRoutes(calls: typeof validCalls): Promise<string[]> {
    if (!app) throw new Error('Start the app first.');
    const url = await app.getUrl();
    const missing: string[] = [];
    for (const { method, path } of listRoutes(app)) {
      const route = `${method} ${path}`;
      if (method === 'GET' || exempt.has(route)) continue;
      const call = calls[route];
      if (!call) {
        missing.push(`${route}: add a valid call for it to validCalls`);
        continue;
      }
      const response = await fetch(`${url}${call.path ?? path}`, {
        method,
        ...(call.body === undefined ? {} : { body: JSON.stringify(call.body) }),
      });
      expect(response.ok, `${route} answered ${response.status}`).toBe(true);
      const entries = await entriesOf(response.headers.get('x-request-id') ?? '');
      if (entries.length === 0) missing.push(`${route}: wrote no audit entry`);
    }
    return missing;
  }

  async function start(...imports: (typeof MembersModule)[]) {
    app = await createApp(
      // Staging has every route.
      { WEB_ORIGINS: 'https://app.example.test', RAILWAY_ENVIRONMENT_NAME: 'staging' },
      { imports, logSink: () => undefined, countHit: neverLimited },
    );
    await app.listen(0);
    return app;
  }

  it('R0-19.AC7 every mutating route writes an audit entry with its request id', async () => {
    const running = await start();
    expect(await unrecordedRoutes(validCalls)).toEqual([]);
    // A route that is gone leaves the lists too.
    const routes = listRoutes(running).map(({ method, path }) => `${method} ${path}`);
    expect(routes).toEqual(expect.arrayContaining([...exempt, ...Object.keys(validCalls)]));
  });

  it('R0-19.AC7 names a route that writes no entry, and one nobody gave a valid call', async () => {
    await start(MembersModule);
    expect(
      await unrecordedRoutes({
        ...validCalls,
        'PATCH /v1/test-members/:id': { path: `/v1/test-members/${newId()}` },
        'DELETE /v1/test-members/forgotten': {},
      }),
    ).toEqual([
      'DELETE /v1/test-members/forgotten: wrote no audit entry',
      'POST /v1/test-members/untried: add a valid call for it to validCalls',
    ]);
  });

  it('R0-19.AC8 a sensitive field is stored, and named on the entry', async () => {
    await inRequest(async (requestId) => {
      await withCompany(asChidi, async (tx) => {
        await tx.execute(`update membership set phone = null where person_id = '${chidi}'`);
        await changeChidi(tx, `phone = '+353 1 555 0100', family_name = 'Okafor-Byrne'`);
      });
      expect(await entriesOf(requestId)).toMatchObject([
        {
          before: { phone: null, familyName: 'Okafor' },
          after: { phone: '+353 1 555 0100', familyName: 'Okafor-Byrne' },
          sensitive_fields: ['phone'],
        },
      ]);
    });
  });

  it('R0-19.AC8 the flag is readable by the company, for the audit screen', async () => {
    const seen = await withCompany(harbour, (tx) =>
      tx.select({ sensitive: auditEvent.sensitiveFields }).from(auditEvent),
    );
    expect(seen.map(({ sensitive }) => sensitive)).toContainEqual(['phone']);
  });
});
