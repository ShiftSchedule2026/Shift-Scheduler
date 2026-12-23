import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { fromDrizzle, PgBoss, type SendOptions } from 'pg-boss';
import { databaseUrl, sharedPool, type Transaction } from './company-context.js';

// A migration creates pg-boss's tables (R0-20), and app_api may not change them. So everything in
// pg-boss that would create, migrate or rebuild one stays off.
const settings = {
  schema: 'pgboss',
  migrate: false,
  createSchema: false,
  reindex: false,
  persistQueueStats: false,
} as const;

/** How often the worker looks for work, in seconds. Only tests change them. */
export interface WorkerQueueOptions {
  /** Finding jobs whose worker died. */
  superviseIntervalSeconds?: number;
  /** Finding scheduled jobs that are due. */
  cronMonitorIntervalSeconds?: number;
}

/** pg-boss for the worker process, on its own connections to `DATABASE_URL`. */
export function workerQueue(options: WorkerQueueOptions = {}): PgBoss {
  const { superviseIntervalSeconds = 60, cronMonitorIntervalSeconds = 30 } = options;
  return new PgBoss({
    ...settings,
    connectionString: databaseUrl(),
    superviseIntervalSeconds,
    monitorIntervalSeconds: superviseIntervalSeconds,
    cronMonitorIntervalSeconds,
  });
}

/** A queue where one job for each `singletonKey` waits to start; the rest are not added. */
export const queueOptions = { policy: 'short' } as const;

/**
 * Adds a job in the caller's transaction. pg-boss is never started here: a started one queries
 * the database every minute, which would keep Neon awake.
 */
export async function addJob(
  tx: Transaction,
  queue: string,
  payload: object,
  options: SendOptions,
): Promise<void> {
  const boss = new PgBoss({ ...settings, db: fromDrizzle(tx, sql) });
  // The worker creates its queues when it starts, but may never have run. `boss.createQueue` would
  // commit the caller's transaction.
  if (!(await boss.getQueue(queue))) {
    await tx.execute(sql`select pgboss.create_queue(${queue}, ${JSON.stringify(queueOptions)})`);
  }
  await boss.send(queue, payload, options);
}

/**
 * The id of every company that is not closed: on trial, active or past due. It gives ids and
 * nothing else, so a job for every company still opens each one with `withCompany`.
 */
export async function openCompanyIds(): Promise<string[]> {
  const { rows } = await drizzle(sharedPool()).execute<{ id: string }>(
    sql`select id from open_company_ids() as id`,
  );
  return rows.map(({ id }) => id);
}

export interface JobCounts {
  queue: string;
  /** Not started yet, or waiting for another try. */
  waiting: number;
  active: number;
  /** Out of tries. pg-boss deletes a failed job after 7 days, so this can go down. */
  failed: number;
  /** When a job last ran out of tries, in milliseconds. */
  lastFailedAt: number | null;
}

/** What each queue holds now. pg-boss's own counts can be a minute old. */
export async function countJobs(): Promise<JobCounts[]> {
  const { rows } = await drizzle(sharedPool()).execute<JobCounts & Record<string, unknown>>(sql`
    select queue.name as queue,
           (count(*) filter (where state in ('created', 'retry')))::int as waiting,
           (count(*) filter (where state = 'active'))::int as active,
           (count(*) filter (where state = 'failed'))::int as failed,
           (extract(epoch from max(completed_on) filter (where state = 'failed')) * 1000)::float8
             as "lastFailedAt"
    from pgboss.queue left join pgboss.job
      on job.name = queue.name and state in ('created', 'retry', 'active', 'failed')
    group by queue.name order by queue.name`);
  return rows;
}
