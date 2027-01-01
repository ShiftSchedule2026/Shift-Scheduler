import { and, eq, lt, sql } from 'drizzle-orm';
import type { Transaction } from './company-context.js';
import { idempotencyKey } from './idempotency-key.js';
import { currentCompany, currentPerson } from './row-security.js';

// What `@Idempotent` and the daily clean-up in apps/api do with `idempotency_key`. Nothing else uses
// it.

export interface StoredAnswer {
  requestHash: string;
  status: number;
  response: unknown;
}

/**
 * The answer already given to this key of the company and person `tx` runs as. Until `tx` ends, other
 * calls with the same key wait here, and then find what it stored.
 */
export async function findAnswer(tx: Transaction, key: string): Promise<StoredAnswer | undefined> {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(
    concat_ws('/', 'idempotency', ${currentCompany}, ${currentPerson}, ${key}::uuid), 0))`);
  // A statement of its own: it has to see what was committed while this call waited.
  const [found] = await tx
    .select({
      requestHash: idempotencyKey.requestHash,
      status: idempotencyKey.status,
      response: idempotencyKey.response,
    })
    .from(idempotencyKey)
    .where(and(eq(idempotencyKey.personId, currentPerson), eq(idempotencyKey.key, key)));
  return found;
}

/** Stores the answer in the transaction that did the work, so there is never one without the other. */
export async function storeAnswer(
  tx: Transaction,
  answer: StoredAnswer & { key: string },
): Promise<void> {
  await tx.insert(idempotencyKey).values({
    ...answer,
    companyId: currentCompany,
    personId: currentPerson,
    createdBy: currentPerson,
  });
}

/** Deletes the answers of the company of `tx` that are older than 24 hours. */
export async function deleteOldAnswers(tx: Transaction): Promise<void> {
  await tx
    .delete(idempotencyKey)
    .where(lt(idempotencyKey.createdAt, sql`now() - interval '24 hours'`));
}
