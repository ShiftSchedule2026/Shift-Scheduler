import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import type { Pool } from 'pg';
import { ignoreLostConnection, sharedPool } from './company-context.js';
import { rateLimit } from './rate-limit.js';

export interface Hit {
  class: string;
  /** Who is calling: `person:<uuid>` or `ip:<address>`. */
  subject: string;
  windowSeconds: number;
}

/**
 * Counts one call and returns the caller's total in the current window, this call included.
 * The window starts with the first call. It holds no company data, so it needs no company.
 */
export type CountHit = (hit: Hit) => Promise<{ hits: number; secondsLeft: number }>;

/** `countHit` on the given pool. Only tests need one of their own. */
export function hitCounter(pool: Pool): CountHit {
  pool.on('error', ignoreLostConnection);
  const db = drizzle(pool);
  const { hits, resetsAt } = rateLimit;

  return async ({ class: name, subject, windowSeconds }) => {
    // One statement, on the database's clock, so calls to different API instances never race.
    const [counted] = await db
      .insert(rateLimit)
      .values({
        class: name,
        subject,
        hits: 1,
        resetsAt: sql`now() + make_interval(secs => ${windowSeconds})`,
      })
      .onConflictDoUpdate({
        target: [rateLimit.class, rateLimit.subject],
        set: {
          hits: sql`case when ${resetsAt} <= now() then 1 else ${hits} + 1 end`,
          resetsAt: sql`case when ${resetsAt} <= now() then excluded.resets_at else ${resetsAt} end`,
        },
      })
      .returning({
        hits,
        // The time of the count itself: now() is earlier when the call waited for another.
        secondsLeft: sql<number>`greatest(1, ceil(extract(epoch from ${resetsAt} - clock_timestamp())))::int`,
      });
    if (!counted) throw new Error('The call was not counted.');

    // Each new window clears finished ones, so IP addresses are not kept. Rows another call is
    // using are skipped, so nothing waits.
    if (counted.hits === 1) {
      await db.execute(sql`
        delete from ${rateLimit} where (class, subject) in (
          select class, subject from ${rateLimit} where resets_at <= now()
          limit 100 for update skip locked
        )`);
    }
    return counted;
  };
}

let shared: CountHit | undefined;

export const countHit: CountHit = async (hit) => (shared ??= hitCounter(sharedPool()))(hit);
