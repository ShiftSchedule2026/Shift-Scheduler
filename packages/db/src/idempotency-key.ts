import { index, integer, json, text, unique, uuid } from 'drizzle-orm/pg-core';
import { companyTable } from './company-table.js';

/**
 * The answer to each call that carried an `Idempotency-Key`, so that a retry gets it back without
 * doing the work twice. Kept for 24 hours, and never changed.
 */
export const idempotencyKey = companyTable(
  'idempotency_key',
  {
    /** Whose key it is: two people's keys never meet. No foreign key: logins sit outside the company. */
    personId: uuid('person_id').notNull(),
    key: uuid('key').notNull(),
    /** SHA-256 of the method, the address and the body. */
    requestHash: text('request_hash').notNull(),
    status: integer('status').notNull(),
    /** The body as it was sent: `jsonb` would reorder its fields. Null when there was none. */
    response: json('response').$type<unknown>(),
  },
  (table) => [
    unique().on(table.companyId, table.personId, table.key),
    // For the daily clean-up.
    index().on(table.companyId, table.createdAt),
  ],
);
