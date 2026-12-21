import type { Client } from 'pg';
import { rows } from './test-database.js';

/** Every table, in any schema, with a `company_id` column. */
const companyTables = `
  select c.oid, c.oid::regclass::text as name, c.relrowsecurity, c.relforcerowsecurity,
         a.attnum as company_id
  from pg_class c join pg_attribute a on a.attrelid = c.oid
  where c.relkind in ('r', 'p') and a.attname = 'company_id' and not a.attisdropped`;

export async function companyTableNames(client: Client): Promise<string[]> {
  const found = await rows<{ name: string }>(client, `${companyTables} order by name`);
  return found.map(({ name }) => name);
}

/** Company tables the database does not fully protect (docs/TESTING.md, Policy coverage). */
export async function unprotectedTables(client: Client): Promise<string[]> {
  // The whole policy is compared: `membership_own` also mentions app.company_id, but does not
  // keep companies apart.
  const found = await rows<{ name: string }>(
    client,
    `select name from (${companyTables}) t
     where not relrowsecurity or not relforcerowsecurity or not exists (
       select from pg_policy
       where polrelid = t.oid and polcmd = '*' and polpermissive and polroles = '{0}'
         and polwithcheck is null
         and pg_get_expr(polqual, polrelid) =
           '(company_id = (NULLIF(current_setting(''app.company_id''::text, true), ''''::text))::uuid)'
     )
     order by name`,
  );
  return found.map(({ name }) => name);
}

/** Foreign keys that could point at another company's record: checks ignore policies. */
export async function crossCompanyForeignKeys(client: Client): Promise<string[]> {
  const found = await rows<{ name: string }>(
    client,
    `select child.name || '.' || conname as name
     from pg_constraint
     join (${companyTables}) child on child.oid = conrelid
     join (${companyTables}) parent on parent.oid = confrelid
     where contype = 'f' and not exists (
       select from unnest(conkey, confkey) as pair (child_column, parent_column)
       where child_column = child.company_id and parent_column = parent.company_id
     )
     order by name`,
  );
  return found.map(({ name }) => name);
}
