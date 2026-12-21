import { sql } from 'drizzle-orm';
import { type AnyPgColumn, check, integer, timestamp, uuid } from 'drizzle-orm/pg-core';
import { newId } from './id.js';

/** Primary key, generated in the API so records can also be created offline. */
export const id = () => uuid('id').primaryKey().$defaultFn(newId);

export const createdAt = () =>
  timestamp('created_at', { withTimezone: true }).notNull().defaultNow();

export const updatedAt = () =>
  timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

/** The person who created the row; null when a background job did. */
export const createdBy = () => uuid('created_by');

/** For records more than one person edits: the API refuses a save from a stale version. */
export const versionColumn = () => integer('version').notNull().default(1);

/** For records others point at: archived, never deleted. */
export const archivedAt = () => timestamp('archived_at', { withTimezone: true });

/** Refuses a value that is not in the column's list, which comes from `@app/contracts`. */
export const oneOf = (name: string, column: AnyPgColumn, values: readonly string[]) =>
  check(name, sql`${column} in (${sql.raw(values.map((value) => `'${value}'`).join(', '))})`);
