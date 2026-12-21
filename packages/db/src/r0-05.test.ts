import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { cpSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateDrizzleJson, generateMigration } from 'drizzle-kit/api';
import { text } from 'drizzle-orm/pg-core';
import { Client, type QueryResultRow } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { addForceRls } from './force-rls.js';
import { archivedAt, companyTable, newId, versionColumn } from './index.js';
import { migrateDatabase } from './migrate.js';

const adminUrl = process.env['DATABASE_ADMIN_URL'];
const migrationsFolder = fileURLToPath(new URL('../migrations', import.meta.url));
const builtMigrate = new URL('../dist/migrate.js', import.meta.url).href;

describe('R0-05 ids and migration files', () => {
  it('R0-05.AC6 makes 1,000 UUID version 7 ids in a loop that sort by creation time', () => {
    const startedAt = Date.now();
    const ids = Array.from({ length: 1000 }, () => newId());
    for (const id of ids) {
      expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    }
    expect(ids.toSorted()).toEqual(ids);
    expect(new Set(ids).size).toBe(1000);
    const firstMs = Number.parseInt((ids[0] ?? '').replace('-', '').slice(0, 12), 16);
    expect(Math.abs(firstMs - startedAt)).toBeLessThan(1000);
  });

  it('R0-05.AC6 the id is generated in the API, with no database default', () => {
    const { id } = sampleTable;
    expect(id.hasDefault).toBe(true);
    expect(id.defaultFn).toBe(newId);
    expect(id.default).toBeUndefined();
  });

  it('R0-05.AC2 every migration file is in the journal, in time order, so none is skipped', () => {
    const journal = JSON.parse(readFileSync(`${migrationsFolder}/meta/_journal.json`, 'utf8')) as {
      entries: { tag: string; when: number }[];
    };
    const files = readdirSync(migrationsFolder).filter((file) => file.endsWith('.sql'));
    expect(journal.entries.map((entry) => `${entry.tag}.sql`)).toEqual(files.toSorted());
    // Drizzle ignores a migration whose time is not after the last one applied.
    const times = journal.entries.map((entry) => entry.when);
    expect(times).toEqual([...new Set(times)].toSorted((a, b) => a - b));
  });

  it('R0-05.AC9 refuses to migrate without DATABASE_MIGRATE_URL and names it', async () => {
    await expect(migrateDatabase({})).rejects.toThrow(/DATABASE_MIGRATE_URL/);
  });
});

const sampleTable = companyTable('r0_05_sample', {
  name: text('name').notNull(),
  version: versionColumn(),
  archivedAt: archivedAt(),
});

// CI must have the database; a laptop without one skips these.
describe.skipIf(!adminUrl && !process.env['CI'])('R0-05 database', () => {
  const database = `r0_05_${randomUUID().slice(0, 8)}`;
  const open: Client[] = [];
  let env: Record<string, string>;
  let admin: Client;
  let owner: Client;
  let api: Client;

  const inDatabase = (url: string | undefined, name: string) => {
    const result = new URL(url ?? '');
    result.pathname = `/${name}`;
    return result.href;
  };

  async function connect(url: string | undefined): Promise<Client> {
    const client = new Client({ connectionString: url });
    await client.connect();
    open.push(client);
    return client;
  }

  async function rows<T extends QueryResultRow>(client: Client, sql: string): Promise<T[]> {
    return (await client.query<T>(sql)).rows;
  }

  beforeAll(async () => {
    const server = await connect(adminUrl);
    await server.query(`create database ${database}`);
    env = Object.fromEntries(
      ['DATABASE_ADMIN_URL', 'DATABASE_MIGRATE_URL', 'DATABASE_URL', 'DATABASE_AUTH_URL'].map(
        (name) => [name, inDatabase(process.env[name], database)],
      ),
    );
    await migrateDatabase(env);
    admin = await connect(env['DATABASE_ADMIN_URL']);
    owner = await connect(env['DATABASE_MIGRATE_URL']);
    api = await connect(env['DATABASE_URL']);

    // Drizzle Kit's own types for a snapshot need a zod it does not install.
    const before: unknown = generateDrizzleJson({});
    const after: unknown = generateDrizzleJson({ sampleTable });
    const generate = generateMigration as (from: unknown, to: unknown) => Promise<string[]>;
    await owner.query(addForceRls((await generate(before, after)).join('\n')));
    await owner.query('grant select, insert, update, delete on r0_05_sample to app_api');
  });

  afterAll(async () => {
    const [server, ...others] = open;
    await Promise.all(others.map((client) => client.end()));
    await server?.query(`drop database if exists ${database}`);
    await server?.end();
  });

  /** Everything a migration could change, passwords included. */
  const snapshot = async () =>
    JSON.stringify([
      await rows(admin, 'select * from pg_authid order by oid'),
      await rows(admin, 'select * from pg_auth_members order by oid'),
      await rows(admin, 'select oid, extname, extversion from pg_extension order by oid'),
      await rows(admin, 'select oid, proname, proowner from pg_proc order by oid'),
      await rows(admin, 'select oid, relname, relowner, relacl from pg_class order by oid'),
      await rows(admin, 'select oid, nspname, nspowner, nspacl from pg_namespace order by oid'),
      await rows(
        admin,
        'select oid, datname, datacl from pg_database where datname = current_database()',
      ),
      await rows(admin, 'select * from drizzle.__drizzle_migrations order by id'),
    ]);

  it('R0-05.AC1 migrating an empty database creates the roles and btree_gist', async () => {
    const roles = await rows(
      admin,
      `select rolname, rolcanlogin, rolsuper, rolbypassrls, rolcreaterole, rolcreatedb
       from pg_roles where rolname in ('app_owner', 'app_api', 'app_auth') order by rolname`,
    );
    const plain = {
      rolcanlogin: true,
      rolsuper: false,
      rolbypassrls: false,
      rolcreaterole: false,
      rolcreatedb: false,
    };
    expect(roles).toEqual([
      { rolname: 'app_api', ...plain },
      { rolname: 'app_auth', ...plain },
      { rolname: 'app_owner', ...plain },
    ]);
    expect(await rows(admin, 'select extname from pg_extension')).toContainEqual({
      extname: 'btree_gist',
    });
  });

  it('R0-05.AC1 migrating a second time changes nothing', async () => {
    const before = await snapshot();
    await migrateDatabase(env);
    expect(await snapshot()).toBe(before);
  });

  it('R0-05.AC1 later runs need only the app_owner sign-in', async () => {
    await expect(
      migrateDatabase({ DATABASE_MIGRATE_URL: env['DATABASE_MIGRATE_URL'] }),
    ).resolves.toBeUndefined();
  });

  it('R0-05.AC2 a migration that fails to apply fails the run', async () => {
    const folder = mkdtempSync(join(tmpdir(), 'r0-05-broken-'));
    cpSync(migrationsFolder, folder, { recursive: true });
    const journalPath = join(folder, 'meta/_journal.json');
    const journal = JSON.parse(readFileSync(journalPath, 'utf8')) as {
      entries: { idx: number; when: number; tag: string }[];
    };
    const last = journal.entries.at(-1);
    journal.entries.push({
      ...last,
      idx: journal.entries.length,
      when: (last?.when ?? 0) + 1,
      tag: 'broken',
    });
    writeFileSync(journalPath, JSON.stringify(journal));
    writeFileSync(
      join(folder, 'broken.sql'),
      'create table half_done (id int);--> statement-breakpoint\nselect * from no_such_table;',
    );

    const run = spawnSync(
      process.execPath,
      [
        '--input-type=module',
        '-e',
        `import { migrateDatabase } from ${JSON.stringify(builtMigrate)};
         await migrateDatabase(process.env, ${JSON.stringify(folder)});`,
      ],
      { env, encoding: 'utf8' },
    );
    expect(run.status).toBe(1);
    expect(run.stderr).toContain('no_such_table');
    // Nothing of the failed migration stays behind.
    expect(await rows(admin, "select to_regclass('half_done') as left_over")).toEqual([
      { left_over: null },
    ]);
  });

  it('R0-05.AC9 refuses to migrate as any role but app_owner', async () => {
    await expect(migrateDatabase({ DATABASE_MIGRATE_URL: env['DATABASE_URL'] })).rejects.toThrow(
      /app_owner/,
    );
  });

  it('R0-05.AC8 migrates as the owner Neon gives a project, who is not a superuser', async () => {
    const [name, password] = [`${database}_neon`, randomUUID()];
    const server = open[0];
    await server?.query(`create role ${name} login createdb createrole password '${password}'`);
    await server?.query(`create database ${name} owner ${name}`);
    try {
      const neon = Object.fromEntries(
        Object.entries(env).map(([key, url]) => [key, inDatabase(url, name)]),
      );
      const neonOwner = new URL(neon['DATABASE_ADMIN_URL'] ?? '');
      neonOwner.username = name;
      neonOwner.password = password;
      await migrateDatabase({ ...neon, DATABASE_ADMIN_URL: neonOwner.href });
    } finally {
      await server?.query(`drop database ${name}`);
      await server?.query(`drop role ${name}`);
    }
  });

  it.each([
    ['CREATE TABLE', 'create table public.sneaky (id int)'],
    ['ALTER TABLE', 'alter table r0_05_sample add column sneaky int'],
    [
      'ALTER TABLE to drop row-level security',
      'alter table r0_05_sample disable row level security',
    ],
    ['DROP TABLE', 'drop table r0_05_sample'],
    ['ALTER ROLE on itself to skip policies', 'alter role app_api bypassrls'],
    ['ALTER ROLE on itself to become superuser', 'alter role app_api superuser'],
    ['ALTER ROLE on app_owner', "alter role app_owner password 'x'"],
    ['ALTER ROLE on app_auth', "alter role app_auth password 'x'"],
    ['SET ROLE to app_owner', 'set role app_owner'],
  ])('R0-05.AC3 app_api is refused %s', async (_what, statement) => {
    await expect(api.query(statement)).rejects.toMatchObject({ code: '42501' });
  });

  it('R0-05.AC3 app_api gains nothing from SET row_security = off: its queries are refused', async () => {
    // Postgres lets every role run the SET itself; what it does is turn filtering into an error.
    await api.query('set row_security = off');
    try {
      await expect(api.query('select * from r0_05_sample')).rejects.toMatchObject({
        code: '42501',
      });
    } finally {
      await api.query('reset row_security');
    }
  });

  it('R0-05.AC7 companyTable() makes company_id required and (company_id, id) unique', async () => {
    expect(
      await rows(
        admin,
        `select format_type(atttypid, null) as type, attnotnull from pg_attribute
         where attrelid = 'r0_05_sample'::regclass and attname = 'company_id'`,
      ),
    ).toEqual([{ type: 'uuid', attnotnull: true }]);
    expect(
      await rows(
        admin,
        `select pg_get_constraintdef(oid) as def from pg_constraint
         where conrelid = 'r0_05_sample'::regclass and contype = 'u'`,
      ),
    ).toEqual([{ def: 'UNIQUE (company_id, id)' }]);
  });

  it('R0-05.AC7 companyTable() enables and forces row-level security with the company policy', async () => {
    expect(
      await rows(
        admin,
        `select relrowsecurity, relforcerowsecurity from pg_class where relname = 'r0_05_sample'`,
      ),
    ).toEqual([{ relrowsecurity: true, relforcerowsecurity: true }]);
    expect(
      await rows(
        admin,
        `select permissive, roles::text, cmd, qual, with_check from pg_policies
         where tablename = 'r0_05_sample'`,
      ),
    ).toEqual([
      {
        permissive: 'PERMISSIVE',
        roles: '{public}',
        cmd: 'ALL',
        qual: "(company_id = (NULLIF(current_setting('app.company_id'::text, true), ''::text))::uuid)",
        with_check: null,
      },
    ]);
  });

  it('R0-05.AC7 the policy keeps companies apart for reads and writes, for the owner too', async () => {
    const [harbour, meadowbrook] = [randomUUID(), randomUUID()];
    const insert = 'insert into r0_05_sample (id, company_id, name) values ($1, $2, $3)';

    for (const client of [api, owner]) {
      await client.query('begin');
      await client.query("select set_config('app.company_id', $1, true)", [harbour]);
      await client.query(insert, [newId(), harbour, 'Docklands Main Gate']);
      expect(await rows(client, 'select name from r0_05_sample')).toEqual([
        { name: 'Docklands Main Gate' },
      ]);
      await expect(
        client.query(insert, [newId(), meadowbrook, 'Riverside Lodge']),
      ).rejects.toMatchObject({ code: '42501' });
      await client.query('rollback');

      // The same connection with the company gone: no rows, and no error.
      expect(await rows(client, 'select name from r0_05_sample')).toEqual([]);
    }
  });

  it('R0-05.AC9 the three addresses sign in as three different roles', async () => {
    const auth = await connect(env['DATABASE_AUTH_URL']);
    const who = async (client: Client) =>
      (await rows<{ current_user: string }>(client, 'select current_user'))[0]?.current_user;
    expect([await who(api), await who(auth), await who(owner)]).toEqual([
      'app_api',
      'app_auth',
      'app_owner',
    ]);
  });
});
