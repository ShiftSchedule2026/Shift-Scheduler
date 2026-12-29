import type { Client } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { companyTableNames } from '../test/policy-coverage.js';
import { createTestDatabase, noDatabase, rows } from '../test/test-database.js';

const loginTables = [
  'person',
  'auth_session',
  'auth_account',
  'auth_verification',
  'remembered_device',
];
const refused = { code: '42501' };

describe.skipIf(noDatabase)('R0-09 sign-in tables', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let admin: Client;
  let api: Client;
  let auth: Client;

  beforeAll(async () => {
    database = await createTestDatabase('r0_09');
    admin = await database.connect(database.env['DATABASE_ADMIN_URL']);
    api = await database.connect(database.env['DATABASE_URL']);
    auth = await database.connect(database.env['DATABASE_AUTH_URL']);
  });

  afterAll(() => database.drop());

  it.each([...loginTables, 'security_event'])(
    'R0-09.AC8 app_api cannot read or change %s',
    async (table) => {
      for (const statement of [
        `select * from ${table}`,
        `delete from ${table}`,
        `insert into ${table} default values`,
      ]) {
        await expect(api.query(statement)).rejects.toMatchObject(refused);
      }
    },
  );

  it('R0-09.AC8 app_auth cannot read any company table', async () => {
    const tables = await companyTableNames(admin);
    expect(tables).toContain('membership');
    for (const table of ['company', ...tables]) {
      await expect(auth.query(`select * from ${table}`)).rejects.toMatchObject(refused);
    }
  });

  it('R0-09.AC8 app_auth is granted the sign-in tables and nothing else', async () => {
    const granted = await rows<{ name: string }>(
      admin,
      `select c.oid::regclass::text as name from pg_class c
       where c.relkind in ('r', 'p', 'v', 'm') and c.relnamespace not in
         (select oid from pg_namespace where nspname in ('pg_catalog', 'information_schema'))
         and has_table_privilege('app_auth', c.oid, 'select, insert, update, delete')
       order by name`,
    );
    expect(granted.map(({ name }) => name)).toEqual([...loginTables, 'security_event'].toSorted());
    for (const table of loginTables) await auth.query(`select * from ${table}`);
  });

  it('R0-09.AC10 person holds only what Better Auth needs, and no company data', async () => {
    const columns = await rows<{ name: string }>(
      admin,
      `select column_name as name from information_schema.columns
       where table_name = 'person' order by column_name`,
    );
    expect(columns.map(({ name }) => name)).toEqual([
      'created_at',
      'email',
      'email_verified',
      'id',
      'image',
      'name',
      'updated_at',
    ]);
  });

  it('R0-09.AC11 a security event can only have its outcome and person changed', async () => {
    const event = `insert into security_event (id, event, outcome, ip_address)
      values (gen_random_uuid(), 'sign_in', $1, '203.0.113.7')`;
    await auth.query(event, ['failure']);
    await auth.query("update security_event set outcome = 'success', person_id = null");
    await expect(
      auth.query("update security_event set ip_address = '203.0.113.8'"),
    ).rejects.toMatchObject(refused);
    await expect(auth.query(event, ['perhaps'])).rejects.toMatchObject({ code: '23514' });
  });
});
