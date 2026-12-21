import { randomUUID } from 'node:crypto';
import {
  companySettingsSchema,
  companyStatuses,
  industryPresets,
  membershipStatuses,
  accessRoles,
  recordPrefixes,
} from '@app/contracts';
import { eq, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { type Client, Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  company,
  companyCounter,
  insertCompany,
  membership,
  newCompanyCode,
  newId,
  nextRecordCode,
  type Transaction,
} from './index.js';
import { createTestDatabase, noDatabase, rows } from '../test/test-database.js';

describe('R0-06 company codes', () => {
  it('R0-06.AC8 makes 10,000 codes of 6 characters with no look-alikes', () => {
    const codes = Array.from({ length: 10_000 }, () => newCompanyCode());
    for (const code of codes) expect(code).toMatch(/^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/);
    expect(codes.join('')).not.toMatch(/[0O1IL]/);
    // Every character of the alphabet turns up.
    expect(new Set(codes.join('')).size).toBe(31);
  });
});

/** What SCHEMA.md asks for: name, type, required, default. */
const expectedColumns = {
  company: [
    ['id', 'uuid', true, null],
    ['code', 'character(6)', true, null],
    ['name', 'text', true, null],
    ['country', 'character(2)', true, null],
    ['time_zone', 'text', true, null],
    ['locale', 'text', true, null],
    ['industry_preset', 'text', true, null],
    ['status', 'text', true, null],
    ['settings', 'jsonb', true, null],
    ['closed_at', 'timestamp with time zone', false, null],
    ['version', 'integer', true, '1'],
    ['created_at', 'timestamp with time zone', true, 'now()'],
    ['updated_at', 'timestamp with time zone', true, 'now()'],
    ['created_by', 'uuid', false, null],
  ],
  company_counter: [
    ['company_id', 'uuid', true, null],
    ['prefix', 'text', true, null],
    ['next_value', 'bigint', true, null],
    ['created_at', 'timestamp with time zone', true, 'now()'],
    ['updated_at', 'timestamp with time zone', true, 'now()'],
    ['created_by', 'uuid', false, null],
  ],
  membership: [
    ['id', 'uuid', true, null],
    ['company_id', 'uuid', true, null],
    ['person_id', 'uuid', false, null],
    ['code', 'text', true, null],
    ['status', 'text', true, null],
    ['access_role', 'text', true, null],
    ['client_id', 'uuid', false, null],
    ['can_see_absence_reasons', 'boolean', true, 'false'],
    ['can_see_pay_rates', 'boolean', true, 'false'],
    ['given_name', 'text', true, null],
    ['family_name', 'text', true, null],
    ['email', 'text', false, null],
    ['phone', 'text', false, null],
    ['language', 'text', true, null],
    ['deactivated_at', 'timestamp with time zone', false, null],
    ['version', 'integer', true, '1'],
    ['created_at', 'timestamp with time zone', true, 'now()'],
    ['updated_at', 'timestamp with time zone', true, 'now()'],
    ['created_by', 'uuid', false, null],
  ],
};

/** Keys, checks and indexes, apart from the state lists, which AC10 compares with the contracts. */
const expectedConstraints = {
  company: ['PRIMARY KEY (id)', 'UNIQUE (code)'],
  company_counter: [
    'FOREIGN KEY (company_id) REFERENCES company(id) ON DELETE RESTRICT',
    'PRIMARY KEY (company_id, prefix)',
  ],
  membership: [
    "CHECK (((access_role = 'client_viewer'::text) = (client_id IS NOT NULL)))",
    'FOREIGN KEY (company_id) REFERENCES company(id) ON DELETE RESTRICT',
    'PRIMARY KEY (id)',
    'UNIQUE (company_id, code)',
    'UNIQUE (company_id, id)',
    'UNIQUE (company_id, person_id)',
  ],
};

const stateColumns = {
  'company.industry_preset': industryPresets,
  'company.status': companyStatuses,
  'company_counter.prefix': recordPrefixes,
  'membership.access_role': accessRoles,
  'membership.status': membershipStatuses,
};

const tables = Object.keys(expectedColumns) as (keyof typeof expectedColumns)[];

describe.skipIf(noDatabase)('R0-06 tenancy tables', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let admin: Client;
  let pool: Pool;

  const [harbour, meadowbrook] = [newId(), newId()];
  const chidi = newId();
  const settings = companySettingsSchema.parse({ labels: {}, flags: {} });
  const harbourGuard = {
    id: harbour,
    name: 'Harbour Guard Security',
    country: 'IE',
    timeZone: 'Europe/Dublin',
    locale: 'en-IE',
    industryPreset: 'security',
    status: 'active',
    settings,
  } as const;
  const meadowbrookCare = {
    id: meadowbrook,
    name: 'Meadowbrook Care',
    country: 'GB',
    timeZone: 'Europe/London',
    locale: 'en-GB',
    industryPreset: 'care',
    status: 'active',
    settings,
  } as const;

  /** A transaction as `app_api` with the given settings, as R0-07's withCompany will do it. */
  function as<T>(
    who: { company?: string; person?: string },
    work: (tx: Transaction) => Promise<T>,
  ): Promise<T> {
    return drizzle(pool).transaction(async (tx) => {
      await tx.execute(sql`select set_config('app.company_id', ${who.company ?? ''}, true),
                                  set_config('app.person_id', ${who.person ?? ''}, true)`);
      return work(tx);
    });
  }

  type NewMembership = typeof membership.$inferInsert;
  const person = (values: Partial<NewMembership> = {}): NewMembership => ({
    companyId: harbour,
    code: `K7QX3M-PE-${randomUUID()}`,
    status: 'active',
    accessRole: 'worker',
    givenName: 'Sean',
    familyName: 'Murphy',
    language: 'en',
    ...values,
  });

  /** Runs the work and undoes it, so tests do not see each other's rows. */
  async function undone(company: string, work: (tx: Transaction) => Promise<void>): Promise<void> {
    const done = new Error('undo');
    await expect(
      as({ company }, async (tx) => {
        await work(tx);
        throw done;
      }),
    ).rejects.toBe(done);
  }

  beforeAll(async () => {
    database = await createTestDatabase('r0_06');
    admin = await database.connect(database.env['DATABASE_ADMIN_URL']);
    pool = new Pool({ connectionString: database.env['DATABASE_URL'], max: 10 });

    const chidiOkafor = { personId: chidi, givenName: 'Chidi', familyName: 'Okafor' };
    await as({ company: harbour }, async (tx) => {
      await insertCompany(tx, harbourGuard, () => 'K7QX3M');
      await tx.insert(membership).values([
        person({
          accessRole: 'owner',
          givenName: 'Niamh',
          familyName: 'Kelly',
          personId: newId(),
          email: 'niamh.kelly@example.com',
        }),
        person(chidiOkafor),
      ]);
    });
    await as({ company: meadowbrook }, async (tx) => {
      await insertCompany(tx, meadowbrookCare);
      await tx.insert(membership).values([
        person({
          companyId: meadowbrook,
          accessRole: 'owner',
          givenName: 'Margaret',
          familyName: 'Hughes',
          personId: newId(),
        }),
        person({ companyId: meadowbrook, ...chidiOkafor }),
      ]);
    });
  });

  afterAll(async () => {
    await pool.end();
    await database.drop();
  });

  it.each(tables)('R0-06.AC1 %s has exactly the columns SCHEMA.md lists', async (table) => {
    const found = await rows<{ column: unknown[] }>(
      admin,
      `select json_build_array(attname, format_type(atttypid, atttypmod), attnotnull,
                               pg_get_expr(adbin, adrelid)) as column
       from pg_attribute left join pg_attrdef on adrelid = attrelid and adnum = attnum
       where attrelid = '${table}'::regclass and attnum > 0 and not attisdropped`,
    );
    expect(found.map(({ column }) => column).toSorted()).toEqual(expectedColumns[table].toSorted());
  });

  it.each(tables)('R0-06.AC1 %s has the keys and checks SCHEMA.md lists', async (table) => {
    const found = await rows<{ def: string }>(
      admin,
      `select pg_get_constraintdef(oid) as def from pg_constraint
       where conrelid = '${table}'::regclass and contype <> 'n'`,
    );
    const defs = found.map(({ def }) => def).filter((def) => !def.includes('ANY (ARRAY['));
    expect(defs.toSorted()).toEqual(expectedConstraints[table]);
  });

  it('R0-06.AC1 membership has the one-owner, email and person indexes', async () => {
    const found = await rows<{ def: string }>(
      admin,
      `select regexp_replace(pg_get_indexdef(indexrelid), ' INDEX .* USING btree', '') as def
       from pg_index
       where indrelid = 'membership'::regclass
         and not exists (select from pg_constraint where conindid = indexrelid)`,
    );
    expect(found.map(({ def }) => def).toSorted()).toEqual([
      'CREATE (person_id)',
      'CREATE UNIQUE (company_id) WHERE ' +
        "((access_role = 'owner'::text) AND (deactivated_at IS NULL))",
      'CREATE UNIQUE (company_id, lower(email))',
    ]);
  });

  it.each(tables)('R0-06.AC1 %s enables and forces row-level security', async (table) => {
    expect(
      await rows(
        admin,
        `select relrowsecurity, relforcerowsecurity from pg_class where oid = '${table}'::regclass`,
      ),
    ).toEqual([{ relrowsecurity: true, relforcerowsecurity: true }]);
  });

  it('R0-06.AC2 app_api sees only the rows of the company that is set', async () => {
    await as({ company: harbour }, async (tx) => {
      expect((await tx.select().from(company)).map(({ name }) => name)).toEqual([
        'Harbour Guard Security',
      ]);
      const counters = await tx.select().from(companyCounter);
      expect(counters.map(({ prefix }) => prefix).toSorted()).toEqual(recordPrefixes.toSorted());
      expect(new Set(counters.map(({ companyId }) => companyId))).toEqual(new Set([harbour]));
      const members = await tx.select().from(membership);
      expect(members.map(({ familyName }) => familyName).toSorted()).toEqual(['Kelly', 'Okafor']);
      expect(new Set(members.map(({ companyId }) => companyId))).toEqual(new Set([harbour]));
    });
  });

  it('R0-06.AC2 app_api sees nothing with no company set', async () => {
    await as({}, async (tx) => {
      for (const table of [company, companyCounter, membership]) {
        expect(await tx.select().from(table)).toEqual([]);
      }
    });
  });

  it('R0-06.AC2 inside a company, a person sees only the membership they hold there', async () => {
    const seen = await as({ company: harbour, person: chidi }, (tx) =>
      tx.select().from(membership).where(eq(membership.personId, chidi)),
    );
    expect(seen.map(({ companyId }) => companyId)).toEqual([harbour]);
  });

  it('R0-06.AC3 refuses a membership for a company other than the one set', async () => {
    await expect(
      as({ company: harbour }, (tx) =>
        tx.insert(membership).values(person({ companyId: meadowbrook })),
      ),
    ).rejects.toMatchObject({ cause: { code: '42501' } });
  });

  it('R0-06.AC3 the own-memberships policy never lets a person add or change one', async () => {
    // Otherwise anyone signed in could make themselves an owner anywhere.
    await expect(
      as({ person: chidi }, (tx) =>
        tx.insert(membership).values(person({ companyId: meadowbrook, personId: chidi })),
      ),
    ).rejects.toMatchObject({ cause: { code: '42501' } });
    const changed = await as({ person: chidi }, (tx) =>
      tx.update(membership).set({ accessRole: 'admin' }).returning(),
    );
    expect(changed).toEqual([]);
  });

  it('R0-06.AC4 Chidi Okafor sees his two memberships before choosing a company', async () => {
    await as({ person: chidi }, async (tx) => {
      const own = await tx.select().from(membership);
      expect(own.map(({ personId }) => personId)).toEqual([chidi, chidi]);
      expect(own.map(({ companyId }) => companyId).toSorted()).toEqual(
        [harbour, meadowbrook].toSorted(),
      );
      expect(await tx.select().from(company)).toEqual([]);
      expect(await tx.select().from(companyCounter)).toEqual([]);
    });
  });

  it('R0-06.AC5 refuses a second active owner', async () => {
    await expect(
      as({ company: harbour }, (tx) =>
        tx.insert(membership).values(person({ accessRole: 'owner' })),
      ),
    ).rejects.toMatchObject({
      cause: { code: '23505', constraint: 'membership_one_active_owner' },
    });
  });

  it('R0-06.AC5 allows a new owner once the old one is deactivated', async () => {
    await undone(harbour, async (tx) => {
      await tx
        .update(membership)
        .set({ status: 'deactivated', deactivatedAt: new Date() })
        .where(eq(membership.accessRole, 'owner'));
      await tx.insert(membership).values(person({ accessRole: 'owner' }));
      const owners = await tx.select().from(membership).where(eq(membership.accessRole, 'owner'));
      expect(owners).toHaveLength(2);
    });
  });

  it.each([
    ['a client_viewer with no client', { accessRole: 'client_viewer' }],
    ['a worker with a client', { accessRole: 'worker', clientId: newId() }],
  ] as const)('R0-06.AC6 refuses %s', async (_what, values) => {
    await expect(
      as({ company: harbour }, (tx) => tx.insert(membership).values(person(values))),
    ).rejects.toMatchObject({
      cause: { code: '23514', constraint: 'membership_client_viewer_check' },
    });
  });

  it('R0-06.AC6 allows a client_viewer with a client', async () => {
    await undone(harbour, async (tx) => {
      await tx
        .insert(membership)
        .values(person({ accessRole: 'client_viewer', clientId: newId() }));
    });
  });

  it('R0-06.AC7 refuses an email that differs only by case, in one company', async () => {
    const values = { email: 'Niamh.Kelly@Example.com' };
    await expect(
      as({ company: harbour }, (tx) => tx.insert(membership).values(person(values))),
    ).rejects.toMatchObject({ cause: { code: '23505', constraint: 'membership_company_email' } });
    await undone(meadowbrook, async (tx) => {
      await tx.insert(membership).values(person({ companyId: meadowbrook, ...values }));
    });
  });

  it('R0-06.AC7 people with no email or login yet do not clash', async () => {
    await undone(harbour, async (tx) => {
      await tx.insert(membership).values([person(), person()]);
    });
  });

  it('R0-06.AC8 retries with a new code when the first is taken', async () => {
    const id = newId();
    const codes = ['K7QX3M', 'K7QX3M', 'W4RT9Z'];
    await undone(id, async (tx) => {
      const created = await insertCompany(tx, { ...harbourGuard, id }, () => codes.shift() ?? '');
      expect(created).toMatchObject({ id, code: 'W4RT9Z' });
    });
    expect(codes).toEqual([]);
  });

  it('R0-06.AC8 gives up when every code is taken', async () => {
    const id = newId();
    await expect(
      as({ company: id }, (tx) => insertCompany(tx, { ...harbourGuard, id }, () => 'K7QX3M')),
    ).rejects.toThrow(/company code/);
  });

  it('R0-06.AC9 50 people at once get 50 numbers with no gap', async () => {
    const codes = await Promise.all(
      Array.from({ length: 50 }, () =>
        as({ company: harbour }, (tx) => nextRecordCode(tx, harbour, 'PE')),
      ),
    );
    expect(codes.toSorted()).toEqual(
      Array.from({ length: 50 }, (_, i) => `K7QX3M-PE-${String(i + 1).padStart(4, '0')}`),
    );
  });

  it('R0-06.AC9 a record that is not saved gives its number back', async () => {
    await undone(harbour, async (tx) => {
      expect(await nextRecordCode(tx, harbour, 'RQ')).toBe('K7QX3M-RQ-000001');
    });
    await undone(harbour, async (tx) => {
      expect(await nextRecordCode(tx, harbour, 'RQ')).toBe('K7QX3M-RQ-000001');
    });
  });

  it.each([
    ['SI', '0001', '10000'],
    ['CL', '0001', '10000'],
    ['PO', '0001', '10000'],
    ['PE', '0001', '10000'],
    ['SH', '000001', '1000000'],
    ['RQ', '000001', '1000000'],
    ['CE', '000001', '1000000'],
    ['TS', '000001', '1000000'],
  ] as const)('R0-06.AC9 %s numbers start at %s and grow to %s', async (prefix, first, wider) => {
    await undone(harbour, async (tx) => {
      const setNext = (nextValue: number) =>
        tx.update(companyCounter).set({ nextValue }).where(eq(companyCounter.prefix, prefix));
      await setNext(1);
      expect(await nextRecordCode(tx, harbour, prefix)).toBe(`K7QX3M-${prefix}-${first}`);
      await setNext(Number(wider) - 1);
      expect(await nextRecordCode(tx, harbour, prefix)).toBe(
        `K7QX3M-${prefix}-${'9'.repeat(first.length)}`,
      );
      expect(await nextRecordCode(tx, harbour, prefix)).toBe(`K7QX3M-${prefix}-${wider}`);
    });
  });

  it('R0-06.AC9 refuses to number a record for a company that is not set', async () => {
    await expect(
      as({ company: harbour }, (tx) => nextRecordCode(tx, meadowbrook, 'PE')),
    ).rejects.toThrow(/PE/);
  });

  it('R0-06.AC10 every state column accepts exactly the values in its Zod enum', async () => {
    const found = await rows<{ column: string; def: string }>(
      admin,
      `select conrelid::regclass || '.' || attname as column, pg_get_constraintdef(c.oid) as def
       from pg_constraint c join pg_attribute on attrelid = conrelid and attnum = any (conkey)
       where contype = 'c' and pg_get_constraintdef(c.oid) like '%ANY (ARRAY[%'`,
    );
    const inDatabase = Object.fromEntries(
      found.map(({ column, def }) => [
        column,
        [...def.matchAll(/'([^']*)'::text/g)].map(([, value]) => value),
      ]),
    );
    expect(inDatabase).toEqual(stateColumns);
  });
});
