import { randomBytes } from 'node:crypto';
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { text as readAll } from 'node:stream/consumers';
import { setTimeout as wait } from 'node:timers/promises';
import { withCompany } from '@app/db';
import { createTestDatabase, noDatabase, rows } from '@app/db/test/test-database';
import { createTwoCompanies, harbourGuard } from '@app/db/test/two-companies';
import { fakeMonitoring } from '@app/vendors';
import { fakeBackups, readBackup } from '@app/vendors/backups';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiEnvSchema, readEnv } from '../env.js';
import { enqueue } from '../jobs/enqueue.js';
import { startWorker } from '../jobs/start-worker.js';
import { JsonLogger } from '../logging/logger.js';
import { nightlyBackup } from './nightly-backup.job.js';
import { postgresTool } from './postgres-tool.js';

const password = 'hunter2-hunter2';
const secrets = {
  BACKUP_DATABASE_URL: `postgres://app_backup:${password}@db.example.test/app?sslmode=verify-full`,
  BACKUP_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  R2_ACCESS_KEY_ID: 'the-key-id',
  R2_SECRET_ACCESS_KEY: 'the-secret-value',
};
const settings = {
  ...secrets,
  R2_ENDPOINT: `https://${'0a'.repeat(16)}.eu.r2.cloudflarestorage.com`,
  R2_BUCKET: 'okwa-backups-staging',
  RAILWAY_ENVIRONMENT_NAME: 'staging',
};
const hidden = [password, ...Object.values(secrets)];
const today = () => new Date().toISOString().slice(0, 10);

let folder: string;
/** Puts a stand-in for pg_dump first in the PATH. It notes how it was called. */
function standIn(script: string) {
  writeFileSync(
    join(folder, 'pg_dump'),
    `#!/bin/sh\necho "$@" > "${folder}/args"\nenv > "${folder}/env"\n${script}\n`,
  );
  chmodSync(join(folder, 'pg_dump'), 0o755);
}

const printed: string[] = [];
const lines = () =>
  printed.flatMap((text) => text.trim().split('\n')).map((line) => JSON.parse(line) as object);

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'r0-26-'));
  vi.stubEnv('PATH', `${folder}:${process.env['PATH']}`);
  for (const [name, value] of Object.entries(settings)) vi.stubEnv(name, value);
  vi.spyOn(process.stdout, 'write').mockImplementation((text) => {
    printed.push(String(text));
    return true;
  });
  printed.length = 0;
  fakeBackups.objects.clear();
  fakeBackups.failing = false;
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  rmSync(folder, { recursive: true });
});

describe('R0-26 the nightly backup', () => {
  it('R0-26.AC1 is a job of the whole platform that runs every night', () => {
    expect(nightlyBackup).toMatchObject({ scope: 'platform', schedule: '0 2 * * *' });
  });

  it('R0-26.AC4 stores the dump and logs its size and how long it took', async () => {
    standIn('printf "PGDMP the dump"');
    await nightlyBackup.run({});

    const name = `staging/backup-${today()}.dump.enc`;
    const [object] = [...fakeBackups.objects.values()];
    expect([...fakeBackups.objects.keys()]).toEqual([name]);
    expect(lines()).toEqual([
      expect.objectContaining({
        level: 'info',
        msg: 'Backup stored',
        object: name,
        bytes: object?.length,
        seconds: expect.any(Number) as number,
        deleted: 0,
      }),
    ]);
  });

  it('R0-26.AC3 deletes the old ones only once the new one is stored', async () => {
    const old = 'staging/backup-2026-01-01.dump.enc';
    fakeBackups.objects.set(old, Buffer.from('x'));
    standIn('exit 1');
    await expect(nightlyBackup.run({})).rejects.toThrow();
    expect([...fakeBackups.objects.keys()]).toEqual([old]);

    standIn('printf "PGDMP"');
    await nightlyBackup.run({});
    expect([...fakeBackups.objects.keys()]).toEqual([`staging/backup-${today()}.dump.enc`]);
  });

  it('R0-26.AC4 loses nothing of a dump that is done before anyone reads it', async () => {
    standIn('printf "PGDMP the dump"');
    const dump = postgresTool('pg_dump', secrets.BACKUP_DATABASE_URL, []);
    await wait(500);
    expect(await readAll(dump.output())).toBe('PGDMP the dump');
  });

  it('R0-26.AC4 fails, and stores nothing, when pg_dump gives nothing', async () => {
    standIn('exit 0');
    await expect(nightlyBackup.run({})).rejects.toThrow('The dump is empty.');
    expect(fakeBackups.objects.size).toBe(0);
  });

  it('R0-26.AC4 fails, and stores nothing, when pg_dump fails after part of the dump', async () => {
    standIn('printf "PGDMP half"; echo "pg_dump: error: connection lost" >&2; exit 1');
    await expect(nightlyBackup.run({})).rejects.toThrow(
      'pg_dump stopped with 1: pg_dump: error: connection lost',
    );
    vi.stubEnv('PATH', join(folder, 'empty'));
    await expect(nightlyBackup.run({})).rejects.toThrow('ENOENT');
    expect(fakeBackups.objects.size).toBe(0);
  });

  it('R0-26.AC4 fails when the upload fails', async () => {
    standIn('printf "PGDMP"');
    fakeBackups.failing = true;
    await expect(nightlyBackup.run({})).rejects.toThrow('The fake bucket is down.');
  });

  it('R0-26.AC4 fails on a host that lacks a setting, and is skipped on a laptop', async () => {
    standIn('printf "PGDMP"');
    for (const name of Object.keys(settings).filter((each) => !each.startsWith('RAILWAY'))) {
      vi.stubEnv(name, '');
      await expect(nightlyBackup.run({}), name).rejects.toThrow(`${name} is missing.`);
      vi.stubEnv(name, settings[name as keyof typeof settings]);
    }
    vi.stubEnv('R2_ENDPOINT', `https://${'0a'.repeat(16)}.r2.cloudflarestorage.com`);
    await expect(nightlyBackup.run({})).rejects.toThrow('R2_ENDPOINT must be');

    vi.stubEnv('RAILWAY_ENVIRONMENT_NAME', '');
    await nightlyBackup.run({});
    expect(fakeBackups.objects.size).toBe(0);
    expect(lines()).toEqual([expect.objectContaining({ msg: 'Backup skipped: not on a host' })]);
  });

  it('R0-26.AC7 keeps every secret out of the payload, the command, the log and the errors', async () => {
    expect(nightlyBackup.payload.shape).toEqual({});
    standIn('printf "PGDMP"');
    await nightlyBackup.run({});
    const args = readFileSync(join(folder, 'args'), 'utf8');
    const given = readFileSync(join(folder, 'env'), 'utf8');
    standIn('echo "pg_dump: error: no" >&2; exit 1');
    const error = await nightlyBackup.run({}).catch((reason: unknown) => reason as Error);

    expect(args).toContain('app_backup@db.example.test');
    // pg_dump reads the password from its environment, and gets no other secret.
    expect(given).toContain(`PGPASSWORD=${password}\n`);
    expect(given).not.toMatch(/BACKUP_|R2_|DATABASE_URL/);
    for (const secret of hidden) {
      for (const text of [args, printed.join(''), String(error)]) {
        expect(text).not.toContain(secret);
      }
    }
  });

  it('R0-26.AC7 the API refuses to start with the address that reads every company', () => {
    expect(() => readEnv(apiEnvSchema, settings)).toThrow(
      'BACKUP_DATABASE_URL is for the worker only and must not be set for the API.',
    );
  });
});

describe.skipIf(noDatabase)('R0-26 in a running worker', { timeout: 40_000 }, () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  beforeAll(async () => {
    database = await createTestDatabase('r0_26_api');
  }, 60_000);
  afterAll(async () => {
    await database.drop();
  });

  it('R0-26.AC4 a failed backup marks the job failed and alerts, and keeps no secret', async () => {
    vi.stubEnv('DATABASE_URL', database.env['DATABASE_URL']);
    await createTwoCompanies(withCompany);
    standIn('echo "pg_dump: error: no" >&2; exit 1');
    // So that the test does not wait hours for the last try.
    vi.spyOn(nightlyBackup.retry, 'limit', 'get').mockReturnValue(0);
    const worker = await startWorker({
      logger: new JsonLogger(() => undefined, 'worker'),
      pollingIntervalSeconds: 0.5,
      countIntervalSeconds: 0.5,
    });
    await withCompany({ companyId: harbourGuard.id, personId: null }, (tx) =>
      enqueue(tx, nightlyBackup, {}),
    );
    await vi.waitFor(async () => {
      await fakeMonitoring.flush();
      expect(fakeMonitoring.alerts).toContainEqual(
        expect.objectContaining({
          alert: 'job-failed',
          message: expect.stringContaining('"nightly-backup"') as string,
        }),
      );
    }, 15_000);
    await worker.stop();

    const jobs = await rows<{ state: string }>(
      await database.connect(database.env['DATABASE_URL']),
      `select state, data, output from pgboss.job where name = 'nightly-backup'`,
    );
    expect(jobs.map(({ state }) => state)).toEqual(['failed']);
    for (const secret of hidden) expect(JSON.stringify(jobs)).not.toContain(secret);
  });
});

it('R0-26.AC2 the job’s dump is read back with the key from the settings', async () => {
  standIn('printf "PGDMP the dump"');
  await nightlyBackup.run({});
  let text = '';
  await readBackup(async (open) => {
    for await (const part of open()) text += Buffer.from(part).toString();
  });
  expect(text).toBe('PGDMP the dump');
});
