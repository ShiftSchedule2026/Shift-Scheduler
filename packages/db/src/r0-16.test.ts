import { readFileSync } from 'node:fs';
import { type Client, Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, expectTypeOf, it } from 'vitest';
import { companyContext } from './company-context.js';
import {
  deleteOldAnswers,
  findAnswer,
  idFrom,
  idempotencyKey,
  insertCompany,
  membership,
  newId,
  saveVersion,
  storeAnswer,
} from './index.js';
import { companyTableNames, unprotectedTables } from '../test/policy-coverage.js';
import { createTestDatabase, noDatabase, rows } from '../test/test-database.js';
import {
  chidi,
  createTwoCompanies,
  harbourGuard,
  meadowbrookCare,
  person,
} from '../test/two-companies.js';

const harbour = { companyId: harbourGuard.id, personId: null };
const meadowbrook = { companyId: meadowbrookCare.id, personId: null };

describe.skipIf(noDatabase)('R0-16 saving a version', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let pool: Pool;
  let context: ReturnType<typeof companyContext>;

  beforeAll(async () => {
    database = await createTestDatabase('r0_16');
    pool = new Pool({ connectionString: database.env['DATABASE_URL'] });
    context = companyContext(pool);
    await createTwoCompanies(context.withCompany);
  });

  afterAll(async () => {
    await pool.end();
    await database.drop();
  });

  async function addPerson(): Promise<string> {
    const id = newId();
    await context.withCompany(harbour, (tx) => tx.insert(membership).values(person({ id })));
    return id;
  }

  it('R0-16.AC7 each save raises the version by 1, and an older one saves nothing', async () => {
    const id = await addPerson();
    const save = (version: number, givenName: string) =>
      context.withCompany(harbour, (tx) =>
        saveVersion(tx, membership, { id, version }, { givenName }),
      );
    expect(await save(1, 'Priya')).toMatchObject({
      saved: true,
      record: { version: 2, givenName: 'Priya' },
    });
    expect(await save(2, 'Orla')).toMatchObject({ saved: true, record: { version: 3 } });
    expect(await save(2, 'Sean')).toMatchObject({
      saved: false,
      record: { version: 3, givenName: 'Orla' },
    });
  });

  it('R0-16.AC7 of two saves of one version at the same moment, one wins', async () => {
    const id = await addPerson();
    const results = await Promise.all(
      ['Priya', 'Orla'].map((givenName) =>
        context.withCompany(harbour, (tx) =>
          saveVersion(tx, membership, { id, version: 1 }, { givenName }),
        ),
      ),
    );
    expect(results.map((result) => result?.saved).toSorted()).toEqual([false, true]);
    // The one that lost is shown what the other saved.
    const [name] = new Set(results.map((result) => result?.record.givenName));
    expect(results.map((result) => result?.record)).toMatchObject([
      { version: 2, givenName: name },
      { version: 2, givenName: name },
    ]);
  });

  it("R0-16.AC7 another company's record is not there, whatever the version", async () => {
    const id = await addPerson();
    for (const version of [1, 2]) {
      const result = await context.withCompany(meadowbrook, (tx) =>
        saveVersion(tx, membership, { id, version }, { givenName: 'Grace' }),
      );
      expect(result).toBeUndefined();
    }
  });

  it('R0-16.AC7 the changes cannot name the version, the id or the company', () => {
    type Changes = Parameters<typeof saveVersion<typeof membership>>[3];
    expectTypeOf<keyof Changes & ('id' | 'companyId' | 'version')>().toBeNever();
  });
});

describe.skipIf(noDatabase)('R0-16 stored answers', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let admin: Client;
  let pool: Pool;
  let context: ReturnType<typeof companyContext>;

  beforeAll(async () => {
    database = await createTestDatabase('r0_16_keys');
    admin = await database.connect(database.env['DATABASE_ADMIN_URL']);
    pool = new Pool({ connectionString: database.env['DATABASE_URL'] });
    context = companyContext(pool);
    await createTwoCompanies(context.withCompany);
  });

  afterAll(async () => {
    await pool.end();
    await database.drop();
  });

  const answer = { requestHash: 'a'.repeat(64), status: 201, response: { z: 1, a: '\u0000' } };

  it('R0-16.AC9 the table is a company table that the policy coverage test accepts', async () => {
    expect(await companyTableNames(admin)).toContain('idempotency_key');
    expect(await unprotectedTables(admin)).toEqual([]);
  });

  it('R0-16.AC9 SCHEMA.md lists the table and describes every column of its own', async () => {
    const schema = readFileSync(new URL('../../../docs/SCHEMA.md', import.meta.url), 'utf8');
    expect(schema).toMatch(/^\| `idempotency_key` \|.*\| Company \| 0 \|$/m);
    const section = /^### idempotency\\_key\n([\s\S]*?)^### /m.exec(schema)?.[1] ?? '';
    const found = await rows<{ name: string }>(
      admin,
      `select attname as name from pg_attribute
       where attrelid = 'idempotency_key'::regclass and attnum > 0
         and attname not in ('id', 'company_id', 'created_at', 'updated_at', 'created_by')`,
    );
    const described = [...section.matchAll(/^\| `(\w+)` \|/gm)].map(([, name]) => name);
    expect(described.toSorted()).toEqual(found.map(({ name }) => name).toSorted());
  });

  it('R0-16.AC5 a key belongs to one person in one company', async () => {
    const key = newId();
    const atHarbour = { companyId: harbourGuard.id, personId: chidi };
    await context.withCompany(atHarbour, (tx) => storeAnswer(tx, { key, ...answer }));
    const found = (who: { companyId: string; personId: string }) =>
      context.withCompany(who, (tx) => findAnswer(tx, key));
    expect(await found(atHarbour)).toEqual(answer);
    expect(await found({ ...atHarbour, personId: newId() })).toBeUndefined();
    expect(await found({ companyId: meadowbrookCare.id, personId: chidi })).toBeUndefined();
  });

  it('R0-16.AC4 the database itself refuses a second answer for one key', async () => {
    const key = newId();
    const twice = context.withCompany({ ...harbour, personId: chidi }, async (tx) => {
      await storeAnswer(tx, { key, ...answer });
      await storeAnswer(tx, { key, ...answer });
    });
    await expect(twice).rejects.toMatchObject({ cause: { code: '23505' } });
  });

  it('R0-16.AC6 deletes what is older than 24 hours, in its own company only', async () => {
    await admin.query('delete from idempotency_key');
    const [old, recent] = [newId(), newId()];
    for (const { companyId } of [harbour, meadowbrook]) {
      await context.withCompany({ companyId, personId: chidi }, async (tx) => {
        for (const key of [old, recent]) await storeAnswer(tx, { key, ...answer });
      });
    }
    await admin.query(
      `update idempotency_key set created_at = now() - case key
         when $1 then interval '24 hours 1 minute' else interval '23 hours 59 minutes' end`,
      [old],
    );
    await context.withCompany(harbour, (tx) => deleteOldAnswers(tx));
    expect(
      await rows(admin, 'select company_id, key from idempotency_key order by company_id, key'),
    ).toEqual(
      [
        { company_id: harbour.companyId, key: recent },
        { company_id: meadowbrook.companyId, key: old },
        { company_id: meadowbrook.companyId, key: recent },
      ].toSorted((a, b) => (a.company_id + a.key < b.company_id + b.key ? -1 : 1)),
    );
  });

  it('R0-16.AC9 sign-up stores its answer in the company it creates', async () => {
    const key = newId();
    // The same id for every try, so a retry looks in the company the first one made.
    const companyId = idFrom('company', chidi, key);
    expect(idFrom('company', chidi, key)).toBe(companyId);
    expect(idFrom('company', newId(), key)).not.toBe(companyId);
    const inNew = { companyId, personId: chidi };
    await context.withCompany(inNew, async (tx) => {
      expect(await findAnswer(tx, key)).toBeUndefined();
      await insertCompany(tx, { ...harbourGuard, id: companyId });
      await storeAnswer(tx, { key, ...answer });
    });
    expect(await context.withCompany(inNew, (tx) => findAnswer(tx, key))).toEqual(answer);
    // The clean-up, which has no person, reaches it like any other.
    await admin.query(`update idempotency_key set created_at = now() - interval '25 hours'`);
    await context.withCompany({ companyId, personId: null }, (tx) => deleteOldAnswers(tx));
    expect(await rows(admin, `select from idempotency_key where key = '${key}'`)).toEqual([]);
  });

  it('a stored answer is never changed', async () => {
    await expect(
      context.withCompany(harbour, (tx) => tx.update(idempotencyKey).set({ status: 200 })),
    ).rejects.toMatchObject({ cause: { code: '42501' } });
  });
});
