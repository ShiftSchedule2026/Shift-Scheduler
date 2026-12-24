import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as sleep } from 'node:timers/promises';
import { idSchema, isPersonalField } from '@app/contracts';
import { membership, newId, withCompany } from '@app/db';
import { createTestDatabase, noDatabase, rows } from '@app/db/test/test-database';
import {
  createTwoCompanies,
  harbourGuard,
  meadowbrookCare,
  person,
} from '@app/db/test/two-companies';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import './all-jobs.js';
import { InvalidEnv, readEnv, workerEnvSchema } from '../env.js';
import { JsonLogger } from '../logging/logger.js';
import { definedJobs, defineJob, payloadFields } from './define-job.js';
import { enqueue } from './enqueue.js';
import { startWorker, type Worker, type WorkerOptions } from './start-worker.js';

// Read before this file defines jobs of its own.
const productJobs = [...definedJobs.values()];

const harbour = { companyId: harbourGuard.id, personId: null };
const retry = { limit: 0, delaySeconds: 1 };
const companyPayload = z.object({ companyId: idSchema });
const recordPayload = z.object({ companyId: idSchema, recordId: idSchema });

/** What each job of this file did, by job name. */
const runs: Record<string, string[]> = {};
const ran = (job: string, what: string) => (runs[job] ??= []).push(what);

const simple = defineJob({
  name: 'test-simple',
  scope: 'company',
  payload: recordPayload,
  key: ({ recordId }) => recordId,
  retry,
  run: ({ recordId }) => {
    ran('test-simple', recordId);
    return Promise.resolve();
  },
});

const platform = defineJob({
  name: 'test-platform',
  scope: 'platform',
  payload: z.object({ recordId: idSchema }),
  key: ({ recordId }) => recordId,
  retry,
  run: ({ recordId }) => {
    ran('test-platform', recordId);
    return Promise.resolve();
  },
});

const failing = defineJob({
  name: 'test-failing',
  scope: 'platform',
  payload: z.object({ recordId: idSchema }),
  key: ({ recordId }) => recordId,
  retry: { limit: 2, delaySeconds: 1 },
  run: ({ recordId }) => {
    const attempt = ran('test-failing', recordId);
    ran('test-failing times', String(Date.now()));
    const error = new Error('No account for Sean Murphy, sean.murphy@example.com');
    error.name = `Failure${attempt}`;
    return Promise.reject(Object.assign(error, { code: 'E_TEST', detail: 'Sean Murphy' }));
  },
});

const reads = defineJob({
  name: 'test-reads',
  scope: 'company',
  payload: companyPayload,
  key: () => 'reads',
  retry,
  run: async (_payload, tx) => {
    const found = await tx.select({ companyId: membership.companyId }).from(membership);
    for (const { companyId } of found) ran('test-reads', companyId);
  },
});

let brokenCompany = '';
const scheduled = defineJob({
  name: 'test-scheduled',
  scope: 'company',
  payload: companyPayload,
  key: () => 'scheduled',
  retry: { limit: 1, delaySeconds: 1 },
  // Yearly, so that it is due only when a test says so.
  schedule: '0 0 1 1 *',
  run: async ({ companyId }, tx) => {
    const { rows: found } = await tx.execute<{ id: string }>(
      'select pg_current_xact_id()::text as id',
    );
    ran('test-scheduled', companyId);
    ran('test-scheduled transactions', found[0]?.id ?? '');
    await tx.insert(membership).values(person({ companyId, familyName: 'Scheduled' }));
    if (companyId === brokenCompany) throw new Error('This company is broken.');
  },
});

let hold: Promise<void> | undefined;
const slow = defineJob({
  name: 'test-slow',
  scope: 'company',
  payload: recordPayload,
  key: ({ recordId }) => recordId,
  retry: { limit: 1, delaySeconds: 1 },
  run: async ({ companyId, recordId }, tx) => {
    const attempt = ran('test-slow', recordId);
    // Safe to repeat: the counter goes up only for work not done before.
    await tx.execute(`
      with done as (
        insert into work_done values ('${recordId}') on conflict do nothing returning id)
      insert into work_counted select id, '${companyId}' from done`);
    if (attempt === 1) await hold;
  },
});

describe('R0-20 defining a job', () => {
  const job = {
    name: 'test-refused',
    scope: 'platform' as const,
    key: () => 'one',
    retry,
    run: () => Promise.resolve(),
  };

  it('R0-20.AC7 no product job has a payload field named like personal data', () => {
    for (const { name, payload } of productJobs) {
      expect(payloadFields(payload).filter(isPersonalField), name).toEqual([]);
    }
  });

  it.each([
    ['email', z.object({ email: z.string() })],
    ['phone', z.object({ workerPhone: z.string() })],
    ['name', z.object({ family_name: z.string() })],
    ['reason', z.object({ reason: z.string().optional() })],
    ['a nested field', z.object({ people: z.array(z.object({ givenName: z.string() })) })],
    ['either of two', z.object({ who: z.union([idSchema, z.object({ email: z.string() })]) })],
    ['fields nobody listed', z.looseObject({ recordId: idSchema })],
    ['fields named by the data', z.object({ values: z.record(z.string(), z.string()) })],
    ['anything at all', z.object({ values: z.unknown() })],
  ])('R0-20.AC7 refuses a payload with %s', (_what, payload) => {
    expect(() => defineJob({ ...job, payload })).toThrow(/test-refused/);
    expect(definedJobs.has('test-refused')).toBe(false);
  });

  it('refuses a second job of the same name, and a name a queue cannot have', () => {
    const payload = z.object({ recordId: idSchema });
    expect(() => defineJob({ ...job, name: 'test-simple', payload })).toThrow(/test-simple/);
    expect(() => defineJob({ ...job, name: 'Test job', payload })).toThrow(/Test job/);
  });

  it('R0-20.AC6 refuses a schedule for a job whose payload needs more than the company', () => {
    const schedule = '0 2 * * *';
    expect(() => defineJob({ ...job, schedule, payload: recordPayload })).toThrow(/test-refused/);
    expect(() => defineJob({ ...job, scope: 'company', schedule, payload: recordPayload })).toThrow(
      /test-refused/,
    );
  });
});

describe('R0-20 worker environment', () => {
  const DATABASE_URL = 'postgres://app_api:hunter2@localhost/app';

  it('needs the database address alone, and refuses a migration address', () => {
    expect(readEnv(workerEnvSchema, { DATABASE_URL })).toEqual({ DATABASE_URL });
    expect(() => readEnv(workerEnvSchema, {})).toThrow(new InvalidEnv('DATABASE_URL is missing.'));
    expect(() =>
      readEnv(workerEnvSchema, { DATABASE_URL, DATABASE_MIGRATE_URL: DATABASE_URL }),
    ).toThrow(/^DATABASE_MIGRATE_URL is for migrations only/);
  });
});

describe.skipIf(noDatabase)('R0-20 jobs', { timeout: 40_000 }, () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let admin: Awaited<ReturnType<(typeof database)['connect']>>;
  let worker: Worker | undefined;
  let lines: Record<string, unknown>[] = [];

  beforeAll(async () => {
    database = await createTestDatabase('r0_20_api');
    // `@app/db` reads it on first use, which is after this.
    vi.stubEnv('DATABASE_URL', database.env['DATABASE_URL']);
    admin = await database.connect(database.env['DATABASE_ADMIN_URL']);
    await createTwoCompanies(withCompany);
    await admin.query(`
      create table work_done (id uuid primary key);
      create table work_counted (id uuid not null, company_id uuid not null);
      grant select, insert on work_done, work_counted to app_api`);
  }, 60_000);

  afterEach(async () => {
    await worker?.stop();
    worker = undefined;
    lines = [];
    hold = undefined;
    brokenCompany = '';
    for (const job of Object.keys(runs)) delete runs[job];
    // Each test starts with no jobs and no schedule. The queues stay.
    await admin.query('delete from pgboss.job; delete from pgboss.schedule');
  });

  afterAll(async () => {
    vi.unstubAllEnvs();
    await database.drop();
  });

  const logger = new JsonLogger((line) => lines.push(JSON.parse(line) as Record<string, unknown>));
  const start = async (options: WorkerOptions = {}) => {
    worker = await startWorker({
      logger,
      pollingIntervalSeconds: 0.5,
      superviseIntervalSeconds: 1,
      cronMonitorIntervalSeconds: 1,
      ...options,
    });
  };

  interface JobRow {
    name: string;
    state: string;
    data: Record<string, unknown>;
    output: Record<string, unknown> | null;
    retry_count: number;
  }
  /** The schedules of this file's own jobs. */
  const testSchedules = () =>
    rows(
      admin,
      `select name, cron, timezone from pgboss.schedule where name like 'test-%' order by name`,
    );
  const jobRows = (name: string) =>
    rows<JobRow>(
      admin,
      `select name, state, data, output, retry_count from pgboss.job
       where name = '${name}' order by created_on, id`,
    );
  const states = async (name: string) => (await jobRows(name)).map(({ state }) => state);
  const settled = (name: string, expected: string[]) =>
    vi.waitFor(async () => expect((await states(name)).toSorted()).toEqual(expected.toSorted()), {
      timeout: 20_000,
      interval: 100,
    });

  it('R0-20.AC1 a job queued in a transaction that commits runs once, and one that rolls back never does', async () => {
    const [kept, undone] = [newId(), newId()];
    await start();
    await withCompany(harbour, (tx) =>
      enqueue(tx, simple, { companyId: harbourGuard.id, recordId: kept }),
    );
    await expect(
      withCompany(harbour, async (tx) => {
        await enqueue(tx, simple, { companyId: harbourGuard.id, recordId: undone });
        throw new Error('Changed my mind');
      }),
    ).rejects.toThrow('Changed my mind');
    await settled('test-simple', ['completed']);
    // Time for the worker to look again.
    await sleep(1200);
    expect(runs['test-simple']).toEqual([kept]);
    expect(await states('test-simple')).toEqual(['completed']);
  });

  it('R0-20.AC1 a job can be queued while no worker has ever run', async () => {
    await admin.query('delete from pgboss.queue');
    const recordId = newId();
    await withCompany(harbour, (tx) => enqueue(tx, platform, { recordId }));
    expect(await states('test-platform')).toEqual(['created']);
    await start();
    await settled('test-platform', ['completed']);
    expect(runs['test-platform']).toEqual([recordId]);
  });

  it('R0-20.AC2 a job that throws is retried with growing waits, then marked failed with the last error', async () => {
    const recordId = newId();
    await start();
    await withCompany(harbour, (tx) => enqueue(tx, failing, { recordId }));
    const [job] = await rows<{ retry_backoff: boolean; retry_delay: number; retry_limit: number }>(
      admin,
      `select retry_backoff, retry_delay, retry_limit from pgboss.job where name = 'test-failing'`,
    );
    expect(job).toEqual({ retry_backoff: true, retry_delay: 1, retry_limit: 2 });

    await settled('test-failing', ['failed']);
    expect(runs['test-failing']).toHaveLength(3);
    const [failed] = await jobRows('test-failing');
    expect(failed).toMatchObject({ retry_count: 2, output: { name: 'Failure3' } });
    // At least 1 second before the first retry and 2 before the second.
    const [first = 0, second = 0, third = 0] = (runs['test-failing times'] ?? []).map(Number);
    expect(second - first).toBeGreaterThanOrEqual(1000);
    expect(third - second).toBeGreaterThanOrEqual(2000);
  });

  it('R0-20.AC7 the job tables hold the kind of error and where it happened, never its message', async () => {
    await start();
    await withCompany(harbour, (tx) => enqueue(tx, failing, { recordId: newId() }));
    await settled('test-failing', ['failed']);
    const [failed] = await jobRows('test-failing');
    expect(failed?.output).toMatchObject({ name: 'Failure3', code: 'E_TEST' });
    expect(String(failed?.output?.['stack'])).toContain('r0-20.test');
    const everything = await rows<{ row: string }>(
      admin,
      `select row_to_json(j)::text as row from pgboss.job j
       union all select row_to_json(w)::text from pgboss.warning w
       union all select row_to_json(s)::text from pgboss.schedule s`,
    );
    expect(JSON.stringify(everything)).not.toMatch(/Sean|Murphy|@example/);
    expect(lines.filter(({ msg }) => msg === 'Job failed')).toHaveLength(3);
  });

  it('R0-20.AC7 a field the schema does not have is not stored', async () => {
    const payload = { recordId: newId(), email: 'sean.murphy@example.com' };
    await withCompany(harbour, (tx) => enqueue(tx, platform, payload));
    expect((await jobRows('test-platform'))[0]?.data).toEqual({ recordId: payload.recordId });
  });

  it('R0-20.AC3 the same key queued twice before it runs gives one run', async () => {
    const payload = { companyId: harbourGuard.id, recordId: newId() };
    await withCompany(harbour, async (tx) => {
      await enqueue(tx, simple, payload);
      await enqueue(tx, simple, payload);
    });
    await withCompany(harbour, (tx) => enqueue(tx, simple, payload));
    await start();
    await settled('test-simple', ['completed']);
    expect(runs['test-simple']).toEqual([payload.recordId]);

    // Once it has started, the same key is new work.
    await withCompany(harbour, (tx) => enqueue(tx, simple, payload));
    await settled('test-simple', ['completed', 'completed']);
    expect(runs['test-simple']).toHaveLength(2);
  });

  it('R0-20.AC4 a company job sees only the rows of its company', async () => {
    for (const { id: companyId } of [harbourGuard, meadowbrookCare]) {
      await withCompany({ companyId, personId: null }, (tx) => enqueue(tx, reads, { companyId }));
      // The same key, but another company: both run.
    }
    await start();
    await settled('test-reads', ['completed', 'completed']);
    expect(runs['test-reads']?.toSorted()).toEqual(
      [harbourGuard.id, harbourGuard.id, meadowbrookCare.id, meadowbrookCare.id].toSorted(),
    );
  });

  it('R0-20.AC4 R0-20.AC5 refuses a payload with no company, or one that does not fit, when queued', async () => {
    const recordId = newId();
    const wrong = [
      { recordId },
      { companyId: harbourGuard.id, recordId: 'K7QX3M-SH-1' },
      { companyId: 'K7QX3M', recordId },
      {},
    ];
    for (const payload of wrong) {
      await expect(
        withCompany(harbour, (tx) => enqueue(tx, simple, payload as never)),
        JSON.stringify(payload),
      ).rejects.toThrow('test-simple');
    }
    // A platform job is the exception: it has no company to name.
    await withCompany(harbour, (tx) => enqueue(tx, platform, { recordId }));
    expect(await states('test-simple')).toEqual([]);
    expect(await states('test-platform')).toEqual(['created']);
  });

  it('R0-20.AC5 refuses a job the worker does not know', async () => {
    await expect(
      withCompany(harbour, (tx) =>
        enqueue(
          tx,
          { ...simple, name: 'test-unknown' },
          {
            companyId: harbourGuard.id,
            recordId: newId(),
          },
        ),
      ),
    ).rejects.toThrow('test-unknown');
  });

  it('R0-20.AC6 a scheduled company job runs once for each open company, and a failure stays alone', async () => {
    brokenCompany = harbourGuard.id;
    await start();
    expect(await testSchedules()).toEqual([
      { name: 'test-scheduled/companies', cron: scheduled.schedule, timezone: 'UTC' },
    ]);
    // As if no worker had run for over a year: the new one makes up for the run it missed.
    await admin.query(`
      update pgboss.schedule set created_on = now() - interval '400 days', sent_on = null;
      update pgboss.version set cron_on = now() - interval '400 days'`);
    await settled('test-scheduled', ['completed', 'failed']);

    const [first] = await jobRows('test-scheduled/companies');
    expect(first?.state).toBe('completed');
    const found = await jobRows('test-scheduled');
    expect(
      Object.fromEntries(found.map(({ data, ...job }) => [data['companyId'], job])),
    ).toMatchObject({
      [harbourGuard.id]: { state: 'failed', retry_count: 1 },
      [meadowbrookCare.id]: { state: 'completed', retry_count: 0 },
    });
    // Harbour Guard ran twice, Meadowbrook once, each time in a transaction of its own.
    expect(runs['test-scheduled']?.toSorted()).toEqual(
      [harbourGuard.id, harbourGuard.id, meadowbrookCare.id].toSorted(),
    );
    expect(new Set(runs['test-scheduled transactions']).size).toBe(3);
    // Both of Harbour Guard's tries were undone, and Meadowbrook's work was kept.
    expect(
      await rows(admin, `select company_id from membership where family_name = 'Scheduled'`),
    ).toEqual([{ company_id: meadowbrookCare.id }]);
  });

  it('R0-20.AC6 a schedule that is no longer defined is removed', async () => {
    await admin.query(`
      select pgboss.create_queue('test-gone', '{"policy":"short"}');
      insert into pgboss.schedule (name, cron) values ('test-gone', '* * * * *')`);
    await start();
    expect(await testSchedules()).toMatchObject([{ name: 'test-scheduled/companies' }]);
  });

  const timesDone = async (recordId: string) =>
    (await rows(admin, `select from work_counted where id = '${recordId}'`)).length;

  it('R0-20.AC8 a worker stopped mid-job leaves it to the next one, which finishes it once', async () => {
    const recordId = newId();
    let release = () => {};
    hold = new Promise((resolve) => (release = resolve));
    await start({ stopSeconds: 1 });
    await withCompany(harbour, (tx) => enqueue(tx, slow, { companyId: harbourGuard.id, recordId }));
    await vi.waitFor(() => expect(runs['test-slow']).toHaveLength(1), { timeout: 5000 });
    // It gives the job one second, then hands it back.
    await worker?.stop();
    expect(await states('test-slow')).toEqual(['retry']);
    await start();
    // The first try ends late, after the job was handed back: its work is saved only once.
    release();
    await settled('test-slow', ['completed']);
    expect(runs['test-slow']).toHaveLength(2);
    expect(await timesDone(recordId)).toBe(1);
  });

  it('R0-20.AC8 a worker killed mid-job: the next one notices and finishes the job once', async () => {
    const recordId = newId();
    // Another process, so that it can be killed. It runs the built code.
    const crashing = `
      import { z } from 'zod';
      import { idSchema } from '@app/contracts';
      import { defineJob } from './dist/jobs/define-job.js';
      import { startWorker } from './dist/jobs/start-worker.js';
      defineJob({
        name: 'test-slow', scope: 'company', key: () => 'one', retry: { limit: 1, delaySeconds: 1 },
        payload: z.object({ companyId: idSchema, recordId: idSchema }),
        run: async ({ companyId, recordId }, tx) => {
          await tx.execute(\`insert into work_done values ('\${recordId}')\`);
          await tx.execute(\`insert into work_counted values ('\${recordId}', '\${companyId}')\`);
          process.stdout.write('halfway');
          await new Promise((resolve) => setTimeout(resolve, 60_000));
        },
      });
      await startWorker({ pollingIntervalSeconds: 0.5 });`;
    await withCompany(harbour, (tx) => enqueue(tx, slow, { companyId: harbourGuard.id, recordId }));
    const child = spawn(process.execPath, ['--input-type=module', '--eval', crashing], {
      cwd: new URL('../..', import.meta.url),
      env: { ...process.env, DATABASE_URL: database.env['DATABASE_URL'] },
    });
    try {
      let output = '';
      child.stdout.on('data', (chunk) => (output += String(chunk)));
      child.stderr.on('data', (chunk) => (output += String(chunk)));
      await vi.waitFor(() => expect(output).toContain('halfway'), { timeout: 15_000 });
    } finally {
      child.kill('SIGKILL');
      await once(child, 'close');
    }
    expect(await states('test-slow')).toEqual(['active']);
    // A dead worker sends no more heartbeats. This is the minute it takes to notice, gone by.
    await admin.query(`update pgboss.job set heartbeat_on = now() - interval '5 minutes'
      where name = 'test-slow'`);
    await start();
    await settled('test-slow', ['completed']);
    expect(runs['test-slow']).toEqual([recordId]);
    expect(await timesDone(recordId)).toBe(1);
  });

  it('R0-20.AC3 a backlog runs without waiting for the next poll', async () => {
    const recordIds = Array.from({ length: 5 }, newId);
    await withCompany(harbour, async (tx) => {
      for (const recordId of recordIds) await enqueue(tx, platform, { recordId });
    });
    // One poll at the start, and the next only after the test has given up.
    await start({ pollingIntervalSeconds: 60 });
    await settled(
      'test-platform',
      Array.from(recordIds, () => 'completed'),
    );
    expect(runs['test-platform']?.toSorted()).toEqual(recordIds.toSorted());
  });

  it('R0-20.AC8 the worker process starts, and closes by itself when the host stops it', async () => {
    const child = spawn(process.execPath, ['dist/worker.js'], {
      cwd: new URL('../..', import.meta.url),
      env: { DATABASE_URL: database.env['DATABASE_URL'] },
    });
    let output = '';
    child.stdout.on('data', (chunk) => (output += String(chunk)));
    child.stderr.on('data', (chunk) => (output += String(chunk)));
    const closed = once(child, 'close');
    await vi.waitFor(() => expect(output).toContain('Worker started'), { timeout: 15_000 });
    child.kill('SIGTERM');
    expect(await closed).toEqual([0, null]);
    expect(output).not.toContain('"level":"error"');
  });

  it('R0-20.AC9 logs what waits, runs and has failed for every job, again and again', async () => {
    await start({ countIntervalSeconds: 0.5 });
    await withCompany(harbour, (tx) => enqueue(tx, failing, { recordId: newId() }));
    await settled('test-failing', ['failed']);
    await worker?.stop();
    worker = undefined;
    lines = [];
    await withCompany(harbour, (tx) => enqueue(tx, platform, { recordId: newId() }));
    hold = new Promise(() => undefined);
    await start({ countIntervalSeconds: 0.5 });
    const counts = (job: string) =>
      lines.filter((line) => line['msg'] === 'Job counts' && line['job'] === job);
    await vi.waitFor(() => expect(counts('test-failing').length).toBeGreaterThan(1), 5000);
    expect(counts('test-failing').at(-1)).toMatchObject({ waiting: 0, active: 0, failed: 1 });
    // A job with nothing to report still has a line, so silence means the worker is off.
    expect(counts('test-reads').at(-1)).toMatchObject({ waiting: 0, active: 0, failed: 0 });
  });
});
