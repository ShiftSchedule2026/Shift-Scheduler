import { type SQL, sql } from 'drizzle-orm';

// What each policy compares rows with; null, so no rows match, when it is not set. `nullif` is
// for a reused connection, where the setting is an empty string rather than missing.
export const currentCompany: SQL = sql`nullif(current_setting('app.company_id', true), '')::uuid`;
export const currentPerson: SQL = sql`nullif(current_setting('app.person_id', true), '')::uuid`;
