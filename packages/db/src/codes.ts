import { randomInt } from 'node:crypto';
import { type RecordPrefix, recordPrefixes } from '@app/contracts';
import { and, eq, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { company } from './company.js';
import { companyCounter } from './company-counter.js';

/** An open transaction with the company already set. */
export type Transaction = Parameters<Parameters<NodePgDatabase['transaction']>[0]>[0];

/** No 0, O, 1, I or L, which people misread (PRD 4). */
const codeAlphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/** A random 6-character company code. It may be taken: `insertCompany` handles that. */
export const newCompanyCode = (): string =>
  Array.from({ length: 6 }, () => codeAlphabet[randomInt(codeAlphabet.length)]).join('');

/**
 * Creates a company with an unused code, and its counters at 1. The transaction must already
 * have `app.company_id` set to the new company's id, or the policy refuses the row.
 */
export async function insertCompany(
  tx: Transaction,
  values: Omit<typeof company.$inferInsert, 'code'> & { id: string },
  newCode = newCompanyCode,
): Promise<typeof company.$inferSelect> {
  for (let attempt = 0; attempt < 10; attempt++) {
    // Skipping a clash, rather than catching its error, keeps the transaction usable.
    const [created] = await tx
      .insert(company)
      .values({ ...values, code: newCode() })
      .onConflictDoNothing({ target: company.code })
      .returning();
    if (!created) continue;
    await tx.insert(companyCounter).values(
      recordPrefixes.map((prefix) => ({
        companyId: created.id,
        prefix,
        nextValue: 1,
        createdBy: created.createdBy,
      })),
    );
    return created;
  }
  throw new Error('No unused company code found in 10 tries.');
}

/** Fewest digits in each type's number, from PRD 4's examples. */
const digits: Record<RecordPrefix, number> = {
  SI: 4,
  CL: 4,
  PO: 4,
  PE: 4,
  SH: 6,
  RQ: 6,
  CE: 6,
  TS: 6,
};

/**
 * Takes the next readable code, such as `K7QX3M-PE-0141`. Call it in the transaction that
 * creates the record: others wait for that to end, and a rollback gives the number back.
 */
export async function nextRecordCode(
  tx: Transaction,
  companyId: string,
  prefix: RecordPrefix,
): Promise<string> {
  const [taken] = await tx
    .update(companyCounter)
    .set({ nextValue: sql`${companyCounter.nextValue} + 1` })
    .from(company)
    .where(
      and(
        eq(company.id, companyCounter.companyId),
        eq(companyCounter.companyId, companyId),
        eq(companyCounter.prefix, prefix),
      ),
    )
    .returning({ code: company.code, nextValue: companyCounter.nextValue });
  if (!taken) throw new Error(`Company ${companyId} has no ${prefix} counter, or is not set.`);
  return `${taken.code}-${prefix}-${String(taken.nextValue - 1).padStart(digits[prefix], '0')}`;
}
