import { and, eq, sql } from 'drizzle-orm';
import type { PgColumn, PgTable, PgUpdateSetSource } from 'drizzle-orm/pg-core';
import type { Transaction } from './company-context.js';

/** A table whose records carry `versionColumn()`. */
type VersionedTable = PgTable & { id: PgColumn; version: PgColumn };

export interface SavedVersion<Row> {
  /** False when the record has moved on from the version the caller loaded: nothing was saved. */
  saved: boolean;
  /** The record as it is now. */
  record: Row;
}

/**
 * Saves `changes` to one record if it is still at the version the caller loaded, and raises the
 * version by 1. Undefined when `tx` can reach no such record. Of two saves of one version at the same
 * moment, the second waits for the first and then saves nothing.
 *
 * A row read earlier in `tx` at this same version is what the save replaced: give it to
 * `audit.record` as `before`.
 */
export async function saveVersion<Table extends VersionedTable>(
  tx: Transaction,
  table: Table,
  { id, version }: { id: string; version: number },
  changes: Omit<PgUpdateSetSource<Table>, 'id' | 'companyId' | 'version'>,
): Promise<SavedVersion<Table['$inferSelect']> | undefined> {
  // Drizzle cannot work out the row of a table it knows only by its kind.
  const [record] = (await tx
    .update(table)
    .set({ ...changes, version: sql`${table.version} + 1` })
    .where(and(eq(table.id, id), eq(table.version, version)))
    .returning()) as Table['$inferSelect'][];
  if (record) return { saved: true, record };
  const [current] = await tx
    .select()
    .from(table as PgTable)
    .where(eq(table.id, id));
  return current && { saved: false, record: current };
}
