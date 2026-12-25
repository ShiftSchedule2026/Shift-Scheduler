import { auditActorKinds } from '@app/contracts';
import { sql } from 'drizzle-orm';
import {
  check,
  foreignKey,
  index,
  jsonb,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { oneOf } from './columns.js';
import { companyTable } from './company-table.js';
import { membership } from './membership.js';

type Fields = Record<string, unknown>;

/**
 * Every change to a business record, written through `audit.record` in `apps/api`. `app_api` can add
 * and read entries, never change or delete one. A trigger sets the time, `prev_hash` and `hash` of
 * each new entry, whatever the insert says.
 */
export const auditEvent = companyTable(
  'audit_event',
  {
    /** Always later than the company's previous entry, so it is also the order of the chain. */
    occurredAt: timestamp('occurred_at', { withTimezone: true }).notNull().defaultNow(),
    /** Set exactly when a person made the change. */
    actorMembershipId: uuid('actor_membership_id'),
    actorKind: text('actor_kind', { enum: auditActorKinds }).notNull(),
    /** Such as `shift.published`. */
    action: text('action').notNull(),
    recordType: text('record_type').notNull(),
    recordId: uuid('record_id').notNull(),
    recordCode: text('record_code').notNull(),
    /** The changed fields only. Null for a new record. */
    before: jsonb('before').$type<Fields>(),
    /** The changed fields only. Null for a deleted record. */
    after: jsonb('after').$type<Fields>(),
    /** The fields in `before` and `after` that need a grant to be seen. */
    sensitiveFields: text('sensitive_fields').array().notNull(),
    /** The API request, `req_…`, or the background job, `job_…`. */
    requestId: text('request_id').notNull(),
    /** The hash of the company's previous entry. Null for its first. */
    prevHash: text('prev_hash'),
    /** SHA-256 of this entry with `prev_hash`. The trigger replaces the empty text. */
    hash: text('hash')
      .notNull()
      .$defaultFn(() => ''),
  },
  (table) => [
    oneOf('audit_event_actor_kind_check', table.actorKind, auditActorKinds),
    check(
      'audit_event_actor_check',
      sql`(${table.actorKind} = 'person') = (${table.actorMembershipId} is not null)`,
    ),
    foreignKey({
      name: 'audit_event_actor_fk',
      columns: [table.companyId, table.actorMembershipId],
      foreignColumns: [membership.companyId, membership.id],
    }).onDelete('restrict'),
    index().on(table.companyId, table.recordType, table.recordId),
    // Also what the trigger reads: `nullsFirst` is what `order by … desc` means in Postgres.
    uniqueIndex('audit_event_company_occurred_at').on(
      table.companyId,
      table.occurredAt.desc().nullsFirst(),
    ),
  ],
);
