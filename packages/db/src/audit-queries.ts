import { sql } from 'drizzle-orm';
import { auditEvent } from './audit-event.js';
import type { Transaction } from './company-context.js';
import { membership } from './membership.js';
import { currentCompany, currentPerson } from './row-security.js';

// What `audit.record` and the daily integrity job in apps/api do with `audit_event`. Nothing else
// writes to it.

export type NewAuditEvent = Pick<
  typeof auditEvent.$inferInsert,
  | 'action'
  | 'recordType'
  | 'recordId'
  | 'recordCode'
  | 'before'
  | 'after'
  | 'sensitiveFields'
  | 'requestId'
>;

/**
 * Adds an entry for the company and person `tx` runs as, or for the system when there is no person.
 * The database refuses a person who has no membership in the company. Release 6 adds support sessions.
 */
export async function addAuditEvent(tx: Transaction, entry: NewAuditEvent): Promise<void> {
  await tx.insert(auditEvent).values({
    ...entry,
    companyId: currentCompany,
    createdBy: currentPerson,
    actorKind: sql`case when ${currentPerson} is null then 'system' else 'person' end`,
    actorMembershipId: sql`(select id from ${membership}
      where company_id = ${currentCompany} and person_id = ${currentPerson})`,
  });
}

/**
 * The id of the first entry of the company of `tx` that no longer fits its chain: its content was
 * changed, or the entry before it was changed or removed. Undefined when the chain is whole.
 */
export async function firstBrokenAuditEvent(tx: Transaction): Promise<string | undefined> {
  const { rows } = await tx.execute<{ id: string }>(sql`
    select id from (
      select id, occurred_at,
             hash <> audit_hash(entry)
               or prev_hash is distinct from lag(hash) over (order by occurred_at) as broken
      from ${auditEvent} entry where company_id = ${currentCompany}
    ) chain
    where broken order by occurred_at limit 1`);
  return rows[0]?.id;
}
