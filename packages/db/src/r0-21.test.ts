import { sql } from 'drizzle-orm';
import { type Client, Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { companyContext } from './company-context.js';
import { messageLog } from './index.js';
import { createTestDatabase, noDatabase, rows } from '../test/test-database.js';
import { chidi, createTwoCompanies, harbourGuard, sentEmail } from '../test/two-companies.js';

const harbour = { companyId: harbourGuard.id, personId: null };
const refused = { cause: { code: '42501' } };

describe.skipIf(noDatabase)('R0-21 message_log', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let admin: Client;
  let pool: Pool;
  let context: ReturnType<typeof companyContext>;

  beforeAll(async () => {
    database = await createTestDatabase('r0_21');
    admin = await database.connect(database.env['DATABASE_ADMIN_URL']);
    pool = new Pool({ connectionString: database.env['DATABASE_URL'], max: 2 });
    context = companyContext(pool);
    await createTwoCompanies(context.withCompany);
  });

  afterAll(async () => {
    await pool.end();
    await database.drop();
  });

  it('R0-21.AC2 a message that belongs to a person is saved with no company, and nobody reads it', async () => {
    const code = sentEmail(null);
    const seen = await context.withPerson({ personId: chidi }, async (tx) => {
      await tx.insert(messageLog).values(code);
      return tx.select().from(messageLog);
    });
    expect(seen).toEqual([]);
    const inCompany = await context.withCompany(harbour, (tx) => tx.select().from(messageLog));
    expect(inCompany.map(({ companyId }) => companyId)).toEqual([harbour.companyId]);
    expect(
      await rows(
        admin,
        `select company_id from message_log where provider_message_id = '${code.providerMessageId}'`,
      ),
    ).toEqual([{ company_id: null }]);
  });

  it('R0-21.AC2 refuses a row with no company from inside a company, and the reverse', async () => {
    await expect(
      context.withCompany(harbour, (tx) => tx.insert(messageLog).values(sentEmail(null))),
    ).rejects.toMatchObject(refused);
    await expect(
      context.withPerson({ personId: chidi }, (tx) =>
        tx.insert(messageLog).values(sentEmail(harbour.companyId)),
      ),
    ).rejects.toMatchObject(refused);
  });

  it('R0-21.AC2 refuses an SMS without its segments and cost', async () => {
    const sms = { ...sentEmail(harbour.companyId), channel: 'sms' as const, provider: 'brevo' };
    const cost = { segments: 1, costMinor: 6, currency: 'USD' };
    for (const missing of [{ segments: null }, { costMinor: null }, { currency: null }]) {
      await expect(
        context.withCompany(harbour, (tx) =>
          tx.insert(messageLog).values({ ...sms, ...cost, ...missing }),
        ),
      ).rejects.toMatchObject({
        cause: { code: '23514', constraint: 'message_log_sms_cost_check' },
      });
    }
    await context.withCompany(harbour, (tx) => tx.insert(messageLog).values({ ...sms, ...cost }));
  });

  it('R0-21.AC2 app_api cannot change or delete a row, and app_auth cannot reach the table', async () => {
    for (const change of [
      sql`update message_log set status = 'failed'`,
      sql`delete from message_log`,
    ]) {
      await expect(context.withCompany(harbour, (tx) => tx.execute(change))).rejects.toMatchObject(
        refused,
      );
    }
    const auth = await database.connect(database.env['DATABASE_AUTH_URL']);
    await expect(auth.query('select from message_log')).rejects.toMatchObject({ code: '42501' });
  });
});
