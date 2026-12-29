import { fileURLToPath } from 'node:url';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Client, escapeIdentifier, escapeLiteral } from 'pg';

export type Env = Readonly<Record<string, string | undefined>>;

/** The database roles (SCHEMA.md, Tenancy and access) and the address each one signs in with. */
export const roleAddresses = {
  app_owner: 'DATABASE_MIGRATE_URL',
  app_api: 'DATABASE_URL',
  app_auth: 'DATABASE_AUTH_URL',
} as const;

const defaultFolder = fileURLToPath(new URL('../migrations', import.meta.url));

/** Applies every migration that has not run yet, as `app_owner`. Running it again changes nothing. */
export async function migrateDatabase(env: Env, migrationsFolder = defaultFolder): Promise<void> {
  // Only a new database needs the administrator, to create the roles.
  if (env['DATABASE_ADMIN_URL']) {
    await withClient(env['DATABASE_ADMIN_URL'], (admin) => createRoles(admin, env));
  }

  await withClient(required(env, 'DATABASE_MIGRATE_URL'), async (owner) => {
    const { rows } = await owner.query<{ is_owner: boolean; safe_roles: number }>(
      `select current_user = 'app_owner' as is_owner,
              (select count(*)::int from pg_roles
               where rolname in ('app_api', 'app_auth') and not rolsuper and not rolbypassrls
              ) as safe_roles`,
    );
    if (!rows[0]?.is_owner) {
      throw new Error('DATABASE_MIGRATE_URL must sign in as app_owner, which owns every table.');
    }
    if (rows[0].safe_roles !== 2) {
      throw new Error(
        'app_api and app_auth must exist, without SUPERUSER or BYPASSRLS. See packages/db/README.md.',
      );
    }
    await migrate(drizzle(owner), { migrationsFolder });
  });
}

/** Creates each missing role with the password from its own address; leaves existing ones alone. */
async function createRoles(admin: Client, env: Env): Promise<void> {
  const { rows } = await admin.query<{ database: string; existing: string[] }>(
    `select current_database() as database,
            array(select rolname::text from pg_roles where rolname = any($1)) as existing`,
    [Object.keys(roleAddresses)],
  );
  const { database = '', existing = [] } = rows[0] ?? {};

  await admin.query('begin');
  for (const [role, variable] of Object.entries(roleAddresses)) {
    if (existing.includes(role)) continue;
    const address = new URL(required(env, variable));
    if (address.username !== role || !address.password) {
      throw new Error(`${variable} must sign in as ${role}, with a password.`);
    }
    const password = escapeLiteral(decodeURIComponent(address.password));
    await admin.query(`create role ${role} login password ${password}`);
  }
  await admin.query(`grant create on database ${escapeIdentifier(database)} to app_owner`);
  await admin.query('grant usage, create on schema public to app_owner');
  await admin.query('commit');
}

/** Closing the connection rolls back whatever was not committed. */
async function withClient(url: string, work: (client: Client) => Promise<void>): Promise<void> {
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    await work(client);
  } finally {
    await client.end();
  }
}

export function required(env: Env, name: string): string {
  const value = env[name];
  if (!value) throw new Error(`${name} is not set. See packages/db/README.md.`);
  return value;
}

if (import.meta.main) {
  await migrateDatabase(process.env);
  process.stdout.write('Every migration is applied.\n');
}
