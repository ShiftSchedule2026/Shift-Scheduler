import { randomUUID } from 'node:crypto';
import { Client, type QueryResultRow } from 'pg';
import { migrateDatabase } from '../src/migrate.js';

/** CI must have the database; a laptop without one skips the tests that need it. */
export const noDatabase = !process.env['DATABASE_ADMIN_URL'] && !process.env['CI'];

export function inDatabase(url: string | undefined, name: string): string {
  const result = new URL(url ?? '');
  result.pathname = `/${name}`;
  return result.href;
}

export async function rows<T extends QueryResultRow>(client: Client, sql: string): Promise<T[]> {
  return (await client.query<T>(sql)).rows;
}

/** A new, migrated database of its own. `drop()` closes every connection it opened. */
export async function createTestDatabase(prefix: string) {
  const name = `${prefix}_${randomUUID().slice(0, 8)}`;
  const open: Client[] = [];

  async function connect(url: string | undefined): Promise<Client> {
    const client = new Client({ connectionString: url });
    await client.connect();
    open.push(client);
    return client;
  }

  const server = await connect(process.env['DATABASE_ADMIN_URL']);
  await server.query(`create database ${name}`);
  const env: Record<string, string> = Object.fromEntries(
    ['DATABASE_ADMIN_URL', 'DATABASE_MIGRATE_URL', 'DATABASE_URL', 'DATABASE_AUTH_URL'].map(
      (variable) => [variable, inDatabase(process.env[variable], name)],
    ),
  );
  await migrateDatabase(env);

  async function drop(): Promise<void> {
    await Promise.all(open.slice(1).map((client) => client.end()));
    await server.query(`drop database if exists ${name} with (force)`);
    await server.end();
  }

  return { name, env, server, connect, drop };
}
