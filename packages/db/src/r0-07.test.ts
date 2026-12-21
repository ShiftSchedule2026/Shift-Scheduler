import { spawnSync } from 'node:child_process';
import { setTimeout } from 'node:timers/promises';
import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { type Client, Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { companyContext, type Transaction } from './company-context.js';
import { company, companyCounter, insertCompany, membership, newId } from './index.js';
import {
  companyTableNames,
  crossCompanyForeignKeys,
  unprotectedTables,
} from '../test/policy-coverage.js';
import { createTestDatabase, noDatabase, rows } from '../test/test-database.js';
import {
  chidi,
  createTwoCompanies,
  harbourGuard,
  meadowbrookCare,
  person,
} from '../test/two-companies.js';

const builtPackage = new URL('../dist/index.js', import.meta.url).href;
const harbour = { companyId: harbourGuard.id, personId: null };
const meadowbrook = { companyId: meadowbrookCare.id, personId: null };

describe.skipIf(noDatabase)('R0-07 company context', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let admin: Client;
  let pool: Pool;
  let context: ReturnType<typeof companyContext>;

  beforeAll(async () => {
    database = await createTestDatabase('r0_07');
    admin = await database.connect(database.env['DATABASE_ADMIN_URL']);
    pool = new Pool({ connectionString: database.env['DATABASE_URL'], max: 2 });
    context = companyContext(pool);
    await createTwoCompanies(context.withCompany);
  });

  afterAll(async () => {
    await pool.end();
    await database.drop();
  });

  const companiesIn = async (tx: Transaction, table: string) =>
    (
      await tx.execute<{ company_id: string }>(
        sql`select distinct company_id from ${sql.raw(table)}`,
      )
    ).rows.map((row) => row.company_id);

  const familyNames = (tx: Transaction) =>
    tx
      .select({ name: membership.familyName })
      .from(membership)
      .then((found) => found.map(({ name }) => name).toSorted());

  /** Names of people saved by a test, read around the policies. */
  const saved = (familyName: string) =>
    rows(admin, `select 1 from membership where family_name = '${familyName}'`);

  it('R0-07.AC1 every company table shows only the rows of the company that is set', async () => {
    const tables = await companyTableNames(admin);
    expect(tables).toContain('membership');
    for (const table of tables) {
      const all = await rows<{ company_id: string }>(
        admin,
        `select distinct company_id from ${table}`,
      );
      expect(
        all.map((row) => row.company_id).toSorted(),
        `${table}: add rows for both companies to test/two-companies.ts`,
      ).toEqual([harbour.companyId, meadowbrook.companyId].toSorted());
      for (const one of [harbour, meadowbrook]) {
        expect(await context.withCompany(one, (tx) => companiesIn(tx, table)), table).toEqual([
          one.companyId,
        ]);
      }
    }
    const names = await context.withCompany(harbour, (tx) => tx.select().from(company));
    expect(names.map(({ name }) => name)).toEqual(['Harbour Guard Security']);
  });

  it('R0-07.AC2 outside withCompany every company table is empty and refuses an insert', async () => {
    await drizzle(pool).transaction(async (tx) => {
      for (const table of await companyTableNames(admin)) {
        expect(await companiesIn(tx, table), table).toEqual([]);
      }
      expect(await tx.select().from(company)).toEqual([]);
    });
    const { id, ...harbourValues } = harbourGuard;
    for (const insert of [
      drizzle(pool).insert(membership).values(person()),
      drizzle(pool).insert(companyCounter).values({ companyId: id, prefix: 'PE', nextValue: 1 }),
      drizzle(pool)
        .insert(company)
        .values({ ...harbourValues, id: newId(), code: 'W4RT9Z' }),
    ]) {
      await expect(insert).rejects.toMatchObject({ cause: { code: '42501' } });
    }
  });

  it('R0-07.AC2 withPerson reads the memberships of that person and no other company data', async () => {
    await context.withPerson({ personId: chidi }, async (tx) => {
      expect(await familyNames(tx)).toEqual(['Okafor', 'Okafor']);
      expect(await tx.select().from(company)).toEqual([]);
      expect(await tx.select().from(companyCounter)).toEqual([]);
    });
    await expect(
      context.withPerson({ personId: chidi }, (tx) => tx.insert(membership).values(person())),
    ).rejects.toMatchObject({ cause: { code: '42501' } });
  });

  it('R0-07.AC3 the next transaction on the same connection has no company or person set', async () => {
    const one = new Pool({ connectionString: database.env['DATABASE_URL'], max: 1 });
    try {
      const settings = sql`select pg_backend_pid() as pid,
        current_setting('app.company_id', true) as company,
        current_setting('app.person_id', true) as person`;
      const ctx = { ...harbour, personId: chidi };
      const inside = await companyContext(one).withCompany(ctx, (tx) => tx.execute(settings));
      const after = await drizzle(one).transaction((tx) => tx.execute(settings));
      const pid = inside.rows[0]?.['pid'];
      expect(inside.rows).toEqual([{ pid, company: harbour.companyId, person: chidi }]);
      expect(after.rows).toEqual([{ pid, company: '', person: '' }]);
    } finally {
      await one.end();
    }
  });

  it('R0-07.AC3 100 alternating transactions on 2 connections never see the other company', async () => {
    const pids = new Set<unknown>();
    await Promise.all(
      Array.from({ length: 100 }, (_, i) => (i % 2 ? harbour : meadowbrook)).map((one) =>
        context.withCompany(one, async (tx) => {
          pids.add((await tx.execute(sql`select pg_backend_pid() as pid`)).rows[0]?.['pid']);
          expect(await companiesIn(tx, 'membership')).toEqual([one.companyId]);
          expect(await companiesIn(tx, 'company_counter')).toEqual([one.companyId]);
        }),
      ),
    );
    expect(pids.size).toBe(2);
  });

  it('R0-07.AC3 work left running after withCompany cannot reach the connection again', async () => {
    let leaked: Transaction | undefined;
    await context.withCompany(harbour, (tx) => {
      leaked = tx;
      return Promise.resolve();
    });
    // Both connections now serve Meadowbrook, whose rows the leaked transaction must not see.
    await context.withCompany(meadowbrook, () =>
      expect(Promise.resolve(leaked?.select().from(membership))).rejects.toMatchObject({
        cause: { message: expect.stringMatching(/has ended/) as string },
      }),
    );
  });

  it('R0-07.AC4 every table with company_id forces row-level security with the company policy', async () => {
    expect(await unprotectedTables(admin)).toEqual([]);
  });

  const policy = `create policy p on site using
    (company_id = nullif(current_setting('app.company_id', true), '')::uuid)`;
  const enable = 'alter table site enable row level security';
  const force = 'alter table site force row level security';
  it.each([
    ['is not enabled', [force, policy], ['site']],
    ['is not forced', [enable, policy], ['site']],
    ['has no policy', [enable, force], ['site']],
    [
      'has a policy that only mentions the setting',
      [
        enable,
        force,
        `create policy p on site using (current_setting('app.company_id', true) = '')`,
      ],
      ['site'],
    ],
    ['is complete', [enable, force, policy], []],
  ])('R0-07.AC4 names a new table when its protection %s', async (_what, statements, named) => {
    await admin.query('begin');
    try {
      await admin.query('create table site (id uuid primary key, company_id uuid not null)');
      for (const statement of statements) await admin.query(statement);
      expect(await unprotectedTables(admin)).toEqual(named);
    } finally {
      await admin.query('rollback');
    }
  });

  it('R0-07.AC5 every foreign key between company tables includes company_id', async () => {
    expect(await crossCompanyForeignKeys(admin)).toEqual([]);
  });

  it.each([
    ['names a key on the id alone', '(member_id) references membership (id)', ['site.member_fk']],
    [
      'accepts a key that includes company_id',
      '(company_id, member_id) references membership (company_id, id)',
      [],
    ],
  ])('R0-07.AC5 %s', async (_what, key, named) => {
    await admin.query('begin');
    try {
      await admin.query(`create table site (company_id uuid not null, member_id uuid not null,
        constraint member_fk foreign key ${key})`);
      expect(await crossCompanyForeignKeys(admin)).toEqual(named);
    } finally {
      await admin.query('rollback');
    }
  });

  it('R0-07.AC7 an exception inside fn rolls back every write, and reaches the caller', async () => {
    const failure = new Error('Priya cannot be saved');
    const id = newId();
    await expect(
      context.withCompany({ companyId: id, personId: null }, async (tx) => {
        await insertCompany(tx, { ...harbourGuard, id });
        await tx.insert(membership).values(person({ companyId: id, familyName: 'Sharma' }));
        throw failure;
      }),
    ).rejects.toBe(failure);
    expect(await saved('Sharma')).toEqual([]);
    expect(await rows(admin, `select 1 from company where id = '${id}'`)).toEqual([]);
  });

  it('R0-07.AC7 a refused query that fn ignores still fails the call: Postgres saved nothing', async () => {
    await expect(
      context.withCompany(harbour, async (tx) => {
        await tx.insert(membership).values(person({ familyName: 'Mensah' }));
        await tx
          .insert(membership)
          .values(person({ companyId: meadowbrook.companyId }))
          .catch(() => undefined);
      }),
    ).rejects.toThrow(/nothing was saved/);
    expect(await saved('Mensah')).toEqual([]);
  });

  it.each(['', 'harbour-guard', `${harbour.companyId}'`, ` ${harbour.companyId}`])(
    'R0-07.AC8 refuses the company id "%s", which is not a UUID',
    async (companyId) => {
      let ran = false;
      const run = () => {
        ran = true;
        return Promise.resolve();
      };
      await expect(context.withCompany({ companyId, personId: null }, run)).rejects.toThrow(/UUID/);
      await expect(context.withCompany({ ...harbour, personId: companyId }, run)).rejects.toThrow(
        /UUID/,
      );
      await expect(context.withPerson({ personId: companyId }, run)).rejects.toThrow(/UUID/);
      expect(ran).toBe(false);
    },
  );

  it('R0-07.AC8 refuses a different company or person, or withPerson, inside an open call', async () => {
    const { withCompany, withPerson } = context;
    const nothing = () => Promise.resolve();
    const asChidi = { ...harbour, personId: chidi };
    for (const inner of [
      () => withCompany({ ...asChidi, companyId: meadowbrook.companyId }, nothing),
      () => withCompany({ ...asChidi, personId: newId() }, nothing),
      () => withCompany(harbour, nothing),
      () => withPerson({ personId: chidi }, nothing),
    ]) {
      await expect(withCompany(asChidi, inner)).rejects.toThrow(/inside/);
    }
    await expect(
      withPerson({ personId: chidi }, () => withCompany(asChidi, nothing)),
    ).rejects.toThrow(/inside/);
  });

  it('R0-07.AC8 a call for the same company and person joins the open transaction', async () => {
    const id = sql`select pg_current_xact_id()::text as id`;
    await context.withCompany(harbour, async (outer) => {
      await outer.insert(membership).values(person({ familyName: 'Begum' }));
      const [first] = (await outer.execute(id)).rows;
      await context.withCompany({ ...harbour }, async (inner) => {
        expect((await inner.execute(id)).rows).toEqual([first]);
        expect(await familyNames(inner)).toContain('Begum');
      });
    });
  });

  it('R0-07.AC8 an error in the inner call undoes both, even if the outer one catches it', async () => {
    const failure = new Error('the audit entry failed');
    await expect(
      context.withCompany(harbour, async (tx) => {
        await tx.insert(membership).values(person({ familyName: 'Nowak' }));
        await context.withCompany(harbour, () => Promise.reject(failure)).catch(() => undefined);
      }),
    ).rejects.toBe(failure);
    expect(await saved('Nowak')).toEqual([]);
  });

  it('R0-07.AC8 a call made after the outer one ended opens its own transaction', async () => {
    let late: Promise<string[]> | undefined;
    await context.withCompany(harbour, () => {
      late = setTimeout(20).then(() => context.withCompany(meadowbrook, familyNames));
      return Promise.resolve();
    });
    expect(await late).toEqual(['Hughes', 'Okafor']);
  });

  it('R0-07 refuses to run as any role but app_api, which the policies apply to', async () => {
    const wrong = new Pool({ connectionString: database.env['DATABASE_ADMIN_URL'] });
    try {
      await expect(companyContext(wrong).withCompany(harbour, familyNames)).rejects.toThrow(
        /app_api/,
      );
    } finally {
      await wrong.end();
    }
  });

  it('R0-07 carries on when the server closes an idle connection, as Neon does', async () => {
    await context.withCompany(harbour, familyNames);
    await admin.query(
      `select pg_terminate_backend(pid) from pg_stat_activity
       where usename = 'app_api' and datname = current_database()`,
    );
    await expect.poll(() => pool.totalCount).toBe(0);
    expect(await context.withCompany(harbour, familyNames)).toContain('Kelly');
  });

  it('R0-07.AC7 a connection lost while fn runs fails that call alone', async () => {
    await expect(
      context.withCompany(harbour, async (tx) => {
        const { rows: own } = await tx.execute(sql`select pg_backend_pid() as pid`);
        await admin.query('select pg_terminate_backend($1)', [own[0]?.['pid']]);
        await setTimeout(50);
      }),
    ).rejects.toThrow();
    expect(await context.withCompany(harbour, familyNames)).toContain('Kelly');
  });

  /** The exported functions, in a process of their own: they read DATABASE_URL. */
  const runBuilt = (env: Record<string, string>) =>
    spawnSync(
      process.execPath,
      [
        '--input-type=module',
        '-e',
        `import { company, withCompany } from ${JSON.stringify(builtPackage)};
         const found = await withCompany(${JSON.stringify(harbour)}, (tx) => tx.select().from(company));
         process.stdout.write(found.map(({ name }) => name).join());`,
      ],
      { env, encoding: 'utf8', timeout: 20_000 },
    );

  it('R0-07.AC1 the exported withCompany connects to DATABASE_URL', () => {
    const run = runBuilt({ DATABASE_URL: database.env['DATABASE_URL'] ?? '' });
    expect(run.stderr).toBe('');
    expect(run.stdout).toBe('Harbour Guard Security');
  });

  it('R0-07.AC1 the exported withCompany names DATABASE_URL when it is not set', () => {
    const run = runBuilt({});
    expect(run.status).toBe(1);
    expect(run.stderr).toContain('DATABASE_URL is not set');
  });
});
