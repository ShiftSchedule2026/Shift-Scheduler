import { setTimeout } from 'node:timers/promises';
import { type Client, Pool } from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { hitCounter } from './count-hit.js';
import { createTestDatabase, noDatabase, rows } from '../test/test-database.js';

describe.skipIf(noDatabase)('R0-13 rate-limit counters', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let admin: Client;
  let pool: Pool;
  let countHit: ReturnType<typeof hitCounter>;

  const hit = { class: 'auth', subject: 'ip:203.0.113.7', windowSeconds: 60 };

  beforeAll(async () => {
    database = await createTestDatabase('r0_13');
    admin = await database.connect(database.env['DATABASE_ADMIN_URL']);
    pool = new Pool({ connectionString: database.env['DATABASE_URL'], max: 10 });
    countHit = hitCounter(pool);
  });

  beforeEach(() => admin.query('delete from rate_limit'));

  afterAll(async () => {
    await pool.end();
    await database.drop();
  });

  const subjects = async () =>
    (await rows<{ subject: string }>(admin, 'select subject from rate_limit')).map(
      ({ subject }) => subject,
    );

  it('R0-13.AC6 50 calls at once are counted 1 to 50, with none lost', async () => {
    const counted = await Promise.all(Array.from({ length: 50 }, () => countHit(hit)));
    expect(counted.map(({ hits }) => hits).toSorted((a, b) => a - b)).toEqual(
      Array.from({ length: 50 }, (_, i) => i + 1),
    );
    for (const { secondsLeft } of counted) {
      expect(secondsLeft).toBeGreaterThan(50);
      expect(secondsLeft).toBeLessThanOrEqual(60);
    }
  });

  it('R0-13.AC6 counts each class and each subject apart', async () => {
    await countHit(hit);
    expect(await countHit({ ...hit, class: 'export' })).toMatchObject({ hits: 1 });
    expect(await countHit({ ...hit, subject: 'ip:203.0.113.8' })).toMatchObject({ hits: 1 });
    expect(await countHit(hit)).toMatchObject({ hits: 2 });
  });

  it('R0-13.AC6 more calls do not move the end of the window, and after it the count starts again', async () => {
    await countHit(hit);
    await admin.query("update rate_limit set resets_at = now() + interval '5 seconds'");
    expect(await countHit(hit)).toEqual({ hits: 2, secondsLeft: 5 });

    await admin.query('update rate_limit set resets_at = now()');
    expect(await countHit(hit)).toEqual({ hits: 1, secondsLeft: 60 });
  });

  it('R0-13.AC6 a call that waited for another is never told to wait longer than the window', async () => {
    await countHit(hit);
    await admin.query('begin');
    await admin.query('select * from rate_limit for update');
    const waiting = countHit(hit);
    await setTimeout(200);
    await admin.query(
      "update rate_limit set resets_at = clock_timestamp() + interval '60 seconds'",
    );
    await admin.query('commit');
    expect(await waiting).toEqual({ hits: 2, secondsLeft: 60 });
  });

  it('R0-13.AC6 a new counter deletes the finished ones, so no IP address is kept', async () => {
    await countHit(hit);
    await countHit({ ...hit, subject: 'ip:203.0.113.8' });
    await admin.query("update rate_limit set resets_at = now() where subject = 'ip:203.0.113.7'");
    await countHit({ ...hit, subject: 'ip:203.0.113.9' });
    expect((await subjects()).toSorted()).toEqual(['ip:203.0.113.8', 'ip:203.0.113.9']);
  });

  it('R0-13.AC6 the sign-in role cannot read or change the counters', async () => {
    const auth = await database.connect(database.env['DATABASE_AUTH_URL']);
    for (const statement of ['select * from rate_limit', 'delete from rate_limit']) {
      await expect(auth.query(statement)).rejects.toMatchObject({ code: '42501' });
    }
  });
});
