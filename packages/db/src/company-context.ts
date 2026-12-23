import { AsyncLocalStorage } from 'node:async_hooks';
import { sql } from 'drizzle-orm';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool, type PoolClient, type QueryConfig } from 'pg';

/** An open transaction, given to the work done inside `withCompany` or `withPerson`. */
export type Transaction = Parameters<Parameters<NodePgDatabase['transaction']>[0]>[0];

export interface CompanyContext {
  /** Need not exist yet: to create a company, pass its new id, then call `insertCompany`. */
  companyId: string;
  /** Whoever is signed in; null in a background job, so a request cannot leave it out unnoticed. */
  personId: string | null;
}

export interface PersonContext {
  personId: string;
}

/**
 * Signature of `withCompany`: runs `fn` in one transaction that reaches only `companyId`'s
 * rows. It commits when `fn` resolves, and undoes every write when `fn` throws.
 *
 * It trusts `ctx`: the caller has already checked that the person belongs to the company.
 * Refuses an id that is not a UUID.
 *
 * Inside another `withCompany` for the same company and person it joins that transaction, so
 * both commit or neither does. Any other nesting, `withPerson` included, is refused.
 */
export type WithCompany = <T>(
  ctx: CompanyContext,
  fn: (tx: Transaction) => Promise<T>,
) => Promise<T>;

/**
 * Signature of `withPerson`: as `withCompany`, but with no company set, for the few calls made
 * before one is chosen. `fn` can read the person's own memberships and no other company data.
 */
export type WithPerson = <T>(ctx: PersonContext, fn: (tx: Transaction) => Promise<T>) => Promise<T>;

interface OpenCall {
  companyId: string | null;
  personId: string | null;
  tx: Transaction;
  /** Set once `fn` settles: work it left running must not join a transaction that is closing. */
  ended: boolean;
  /** The first error of a call that joined; it undoes the whole transaction. */
  failure?: { error: unknown };
}

const openCall = new AsyncLocalStorage<OpenCall>();

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function requireUuid(name: string, value: string): void {
  if (!uuidPattern.test(value)) throw new Error(`${name} must be a UUID.`);
}

/**
 * For a lost connection, which Neon causes when it closes idle ones. With no listener the event
 * ends the process. The query in progress, if any, reports the loss itself.
 */
export const ignoreLostConnection = () => undefined;

/** `withCompany` and `withPerson` on the given pool. Only tests need one of their own. */
export function companyContext(pool: Pool): { withCompany: WithCompany; withPerson: WithPerson } {
  pool.on('error', ignoreLostConnection);
  return {
    withCompany: async ({ companyId, personId }, fn) => {
      requireUuid('companyId', companyId);
      if (personId !== null) requireUuid('personId', personId);
      return run(pool, companyId, personId, fn);
    },
    withPerson: async ({ personId }, fn) => {
      requireUuid('personId', personId);
      return run(pool, null, personId, fn);
    },
  };
}

async function run<T>(
  pool: Pool,
  companyId: string | null,
  personId: string | null,
  fn: (tx: Transaction) => Promise<T>,
): Promise<T> {
  const open = openCall.getStore();
  if (open && !open.ended) {
    if (open.companyId !== companyId || open.personId !== personId) {
      throw new Error(
        'withCompany and withPerson cannot run inside a call for a different company or person.',
      );
    }
    try {
      return await fn(open.tx);
    } catch (error) {
      open.failure ??= { error };
      throw error;
    }
  }

  const client = await pool.connect();
  // The pool listens only while a connection is idle.
  client.on('error', ignoreLostConnection);
  let committed = false;
  let released = false;
  // Drizzle gets this in place of the client: it calls nothing else on it.
  const connection = {
    query: async (config: QueryConfig, params?: unknown[]) => {
      // By now the connection may be running another company's transaction.
      if (released) throw new Error('This transaction has ended.');
      const result = await client.query(config, params);
      if (result.command === 'COMMIT') committed = true;
      return result;
    },
  } as unknown as PoolClient;
  try {
    const result = await drizzle(connection).transaction(async (tx) => {
      const { rows } = await tx.execute<{ role: string }>(
        sql`select set_config('app.company_id', ${companyId ?? ''}, true),
                   set_config('app.person_id', ${personId ?? ''}, true),
                   current_user as role`,
      );
      if (rows[0]?.role !== 'app_api') {
        throw new Error('DATABASE_URL must sign in as app_api, which the policies apply to.');
      }
      const call: OpenCall = { companyId, personId, tx, ended: false };
      try {
        const value = await openCall.run(call, () => fn(tx));
        if (call.failure) throw call.failure.error;
        return value;
      } finally {
        call.ended = true;
      }
    });
    // Once a query has failed, Postgres answers COMMIT by rolling back, with no error.
    if (!committed) {
      throw new Error('A query failed and its error was ignored, so nothing was saved.');
    }
    return result;
  } finally {
    released = true;
    client.release();
    client.off('error', ignoreLostConnection);
  }
}

let pool: Pool | undefined;

export function databaseUrl(): string {
  const url = process.env['DATABASE_URL'];
  // Without this, pg would quietly try a local database.
  if (!url) throw new Error('DATABASE_URL is not set. See packages/db/README.md.');
  return url;
}

/** Connects to `DATABASE_URL` on first use, so importing this package needs no database. */
export function sharedPool(): Pool {
  if (pool) return pool;
  // Idle connections do not keep a finished script running.
  pool = new Pool({ connectionString: databaseUrl(), allowExitOnIdle: true });
  pool.on('error', ignoreLostConnection);
  return pool;
}

let shared: ReturnType<typeof companyContext> | undefined;

const sharedContext = () => (shared ??= companyContext(sharedPool()));

export const withCompany: WithCompany = async (ctx, fn) => sharedContext().withCompany(ctx, fn);
export const withPerson: WithPerson = async (ctx, fn) => sharedContext().withPerson(ctx, fn);
