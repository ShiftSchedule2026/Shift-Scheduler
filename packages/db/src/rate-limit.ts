import { index, integer, pgTable, primaryKey, text, timestamp } from 'drizzle-orm/pg-core';

/**
 * How often each caller used each class of endpoint. Calls are counted before any company is
 * known, so there is no `company_id` and no policy: only `app_api` is granted the table.
 */
export const rateLimit = pgTable(
  'rate_limit',
  {
    /** A name from the API's own list of limits. No check, so a new class needs no migration. */
    class: text('class').notNull(),
    /** `person:<uuid>`, or `ip:<address>`, which is personal data: see `countHit`. */
    subject: text('subject').notNull(),
    hits: integer('hits').notNull(),
    resetsAt: timestamp('resets_at', { withTimezone: true }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.class, table.subject] }), index().on(table.resetsAt)],
);
