import { idSchema } from '@app/contracts';
import { newId, withCompany } from '@app/db';
import { createTestDatabase, noDatabase } from '@app/db/test/test-database';
import { createTwoCompanies, harbourGuard } from '@app/db/test/two-companies';
import { fakeMonitoring } from '@app/vendors';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { JsonLogger } from '../logging/logger.js';
import { defineJob } from './define-job.js';
import { enqueue } from './enqueue.js';
import { startWorker } from './start-worker.js';

const failing = defineJob({
  name: 'test-no-tries-left',
  scope: 'platform',
  payload: z.object({ recordId: idSchema }),
  key: ({ recordId }) => recordId,
  retry: { limit: 0, delaySeconds: 1 },
  run: () => Promise.reject(new Error('No account for sean.murphy@example.com')),
});

describe.skipIf(noDatabase)('R0-25 a running worker', { timeout: 40_000 }, () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;

  beforeAll(async () => {
    database = await createTestDatabase('r0_25_api');
    // `@app/db` reads it on first use, which is after this.
    vi.stubEnv('DATABASE_URL', database.env['DATABASE_URL']);
    await createTwoCompanies(withCompany);
  }, 60_000);

  afterAll(async () => {
    vi.unstubAllEnvs();
    await database.drop();
  });

  it('R0-25.AC5 alerts for each failed job, even one that fails just before the worker stops', async () => {
    const lines: Record<string, unknown>[] = [];
    const sink = (line: string) => void lines.push(JSON.parse(line) as Record<string, unknown>);
    const fail = () =>
      withCompany({ companyId: harbourGuard.id, personId: null }, (tx) =>
        enqueue(tx, failing, { recordId: newId() }),
      );
    const alerts = async () => {
      await fakeMonitoring.flush();
      return fakeMonitoring.alerts.map(({ alert, message }) => [alert, message]);
    };
    const alert = ['job-failed', expect.stringContaining('"test-no-tries-left"')];
    const start = (countIntervalSeconds: number) =>
      startWorker({
        logger: new JsonLogger(sink, 'worker'),
        pollingIntervalSeconds: 0.5,
        countIntervalSeconds,
      });

    const first = await start(0.5);
    await fail();
    await vi.waitFor(async () => expect(await alerts()).toEqual([alert]), 10_000);
    await first.stop();
    expect(await alerts()).toEqual([alert]);

    // A new worker does not repeat it. This one counts only when it starts and stops.
    lines.length = 0;
    const second = await start(600);
    await fail();
    const failures = () => lines.filter((line) => line['msg'] === 'Job failed');
    await vi.waitFor(() => expect(failures()).toHaveLength(1), 10_000);
    expect(await alerts()).toHaveLength(1);
    await second.stop();
    expect(await alerts()).toEqual([alert, alert]);

    // R0-25.AC2: the error itself was reported too, without the address it quotes.
    await fakeMonitoring.flush();
    expect(fakeMonitoring.errors).toHaveLength(2);
    expect(fakeMonitoring.errors[0]).toMatchObject({ app: 'worker', job: 'test-no-tries-left' });
    expect(JSON.stringify(fakeMonitoring.errors)).toContain('No account for [redacted]');
    // R0-25.AC7: the worker's lines are JSON with a level, time and message.
    for (const line of lines) {
      expect(line).toEqual(
        expect.objectContaining({
          level: expect.any(String) as string,
          time: expect.any(String) as string,
          msg: expect.any(String) as string,
        }),
      );
    }
  });
});
