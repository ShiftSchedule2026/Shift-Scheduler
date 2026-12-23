import { type Client, Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { companyContext } from './company-context.js';
import { company, openCompanyIds, workerQueue } from './index.js';
import { createTestDatabase, noDatabase, rows } from '../test/test-database.js';
import { createTwoCompanies, harbourGuard, meadowbrookCare } from '../test/two-companies.js';

describe.skipIf(noDatabase)('R0-20 job tables and the list of companies', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let admin: Client;
  let api: Client;
  let pool: Pool;

  beforeAll(async () => {
    database = await createTestDatabase('r0_20');
    admin = await database.connect(database.env['DATABASE_ADMIN_URL']);
    api = await database.connect(database.env['DATABASE_URL']);
    pool = new Pool({ connectionString: database.env['DATABASE_URL'], max: 2 });
    await createTwoCompanies(companyContext(pool).withCompany);
    // `@app/db` reads it on first use, which is after this.
    vi.stubEnv('DATABASE_URL', database.env['DATABASE_URL']);
  });

  afterAll(async () => {
    vi.unstubAllEnvs();
    await pool.end();
    await database.drop();
  });

  it('R0-20.AC1 the migrated tables are exactly those the installed pg-boss expects', async () => {
    // Starting it also proves the version: it refuses tables older than it needs.
    const boss = workerQueue();
    const warnings: unknown[] = [];
    boss.on('warning', (warning) => warnings.push(warning));
    boss.on('error', (error) => warnings.push(error));
    await boss.start();
    try {
      expect(await boss.detectSchemaDrift()).toMatchObject({ ok: true });
      expect(warnings).toEqual([]);
    } finally {
      await boss.stop();
    }
  });

  it('R0-20.AC1 app_api reads and writes job rows but cannot change the tables', async () => {
    await expect(api.query('select from pgboss.job')).resolves.toBeDefined();
    for (const change of [
      'create table pgboss.extra (id int)',
      'alter table pgboss.job add column extra text',
      'drop table pgboss.warning',
      'truncate pgboss.job',
    ]) {
      await expect(api.query(change), change).rejects.toMatchObject({ code: '42501' });
    }
  });

  it('R0-20.AC6 lists every company that is not closed', async () => {
    const both = [harbourGuard.id, meadowbrookCare.id].toSorted();
    for (const status of ['trial', 'active', 'past_due']) {
      await admin.query('update company set status = $1 where id = $2', [status, harbourGuard.id]);
      expect(await openCompanyIds(), status).toEqual(both);
    }
    await admin.query("update company set status = 'closed' where id = $1", [harbourGuard.id]);
    expect(await openCompanyIds()).toEqual([meadowbrookCare.id]);
    await admin.query("update company set status = 'active' where id = $1", [harbourGuard.id]);
  });

  it('R0-20.AC4 the list gives ids only: app_api still reads no other company', async () => {
    expect(await rows(api, 'select id from company')).toEqual([]);
    const seen = await companyContext(pool).withCompany(
      { companyId: harbourGuard.id, personId: null },
      (tx) => tx.select({ id: company.id }).from(company),
    );
    expect(seen).toEqual([{ id: harbourGuard.id }]);
  });

  it('R0-20.AC4 the sign-in role can neither list companies nor read jobs', async () => {
    const auth = await database.connect(database.env['DATABASE_AUTH_URL']);
    for (const query of ['select open_company_ids()', 'select from pgboss.job']) {
      await expect(auth.query(query), query).rejects.toMatchObject({ code: '42501' });
    }
  });
});
