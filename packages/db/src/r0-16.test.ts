import { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, expectTypeOf, it } from 'vitest';
import { companyContext } from './company-context.js';
import { membership, newId, saveVersion } from './index.js';
import { createTestDatabase, noDatabase } from '../test/test-database.js';
import {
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
