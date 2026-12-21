import { type BuildExtraConfigColumns, sql } from 'drizzle-orm';
import {
  type PgColumnBuilderBase,
  type PgTableExtraConfigValue,
  pgPolicy,
  pgTable,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { createdAt, createdBy, id, updatedAt } from './columns.js';

const standardColumns = () => ({
  id: id(),
  companyId: uuid('company_id').notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  createdBy: createdBy(),
});
type StandardColumns = ReturnType<typeof standardColumns>;

/**
 * A table that holds one company's data (SCHEMA.md, Tenancy and access): the standard columns,
 * `company_id`, `unique (company_id, id)` for composite foreign keys, and the row-level
 * security policy. `pnpm db:generate` adds FORCE ROW LEVEL SECURITY, which Drizzle cannot.
 */
export function companyTable<
  Name extends string,
  Columns extends Record<string, PgColumnBuilderBase>,
>(
  name: Name,
  columns: Columns,
  constraints: (
    table: BuildExtraConfigColumns<Name, Columns & StandardColumns, 'pg'>,
  ) => PgTableExtraConfigValue[] = () => [],
) {
  const allColumns: Columns & StandardColumns = { ...columns, ...standardColumns() };
  return pgTable(name, allColumns, (table) => [
    unique().on(table.companyId, table.id),
    // The setting is an empty string, not null, once a connection has served a company.
    pgPolicy(`${name}_company`, {
      using: sql`company_id = nullif(current_setting('app.company_id', true), '')::uuid`,
    }),
    ...constraints(table),
  ]);
}
