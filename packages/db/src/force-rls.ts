/**
 * Adds FORCE ROW LEVEL SECURITY after every ENABLE in a generated migration, so the policy
 * also applies to the table's owner. Drizzle Kit writes only the ENABLE.
 */
export function addForceRls(migration: string): string {
  return migration.replace(
    /ALTER TABLE (\S+) ENABLE ROW LEVEL SECURITY;/g,
    (enable, table: string) =>
      `${enable}--> statement-breakpoint\nALTER TABLE ${table} FORCE ROW LEVEL SECURITY;`,
  );
}
