import { sql } from 'drizzle-orm';
import { type Client, Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { companyContext } from './company-context.js';
import { clearOldAddresses, type Delivery, messageLog, newId, recordDelivery } from './index.js';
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
    // `recordDelivery` reads it on first use, which is after this.
    vi.stubEnv('DATABASE_URL', database.env['DATABASE_URL']);
  });

  afterAll(async () => {
    vi.unstubAllEnvs();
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

  /** Saves a message in `companyId` and gives back its provider id. */
  async function sent(companyId: string | null, changes: object = {}): Promise<string> {
    const row = { ...sentEmail(companyId), ...changes };
    await (companyId === null
      ? context.withPerson({ personId: chidi }, (tx) => tx.insert(messageLog).values(row))
      : context.withCompany(harbour, (tx) => tx.insert(messageLog).values(row)));
    return row.providerMessageId;
  }
  const report = (providerMessageId: string, status: Delivery['status'], hard = false) =>
    recordDelivery({ provider: 'resend', providerMessageId, status, hard });
  const state = async (providerMessageId: string) => {
    const [row] = await rows<Record<string, unknown>>(
      admin,
      `select status, hard_failure as hard, address_undeliverable as undeliverable
       from message_log where provider_message_id = '${providerMessageId}'`,
    );
    return row;
  };

  it('R0-21.AC6 a delivery report reaches a message of a company, of a person and of a closed company', async () => {
    const [ofCompany, ofPerson] = [await sent(harbour.companyId), await sent(null)];
    await admin.query(`update company set status = 'closed' where id = $1`, [harbour.companyId]);
    try {
      expect(await report(ofCompany, 'delivered')).toBe(true);
      expect(await report(ofPerson, 'failed', true)).toBe(true);
    } finally {
      await admin.query(`update company set status = 'active' where id = $1`, [harbour.companyId]);
    }
    expect(await state(ofCompany)).toEqual({
      status: 'delivered',
      hard: false,
      undeliverable: false,
    });
    expect(await state(ofPerson)).toEqual({ status: 'failed', hard: true, undeliverable: true });
  });

  it('R0-21.AC6 a report about an unknown message, or from another provider, changes nothing', async () => {
    const id = await sent(harbour.companyId);
    expect(await report('unknown', 'failed')).toBe(false);
    expect(
      await recordDelivery({
        provider: 'brevo',
        providerMessageId: id,
        status: 'failed',
        hard: true,
      }),
    ).toBe(false);
    expect(await state(id)).toMatchObject({ status: 'sent' });
  });

  it('R0-21.AC6 a failure is final, whatever order the reports come in', async () => {
    const id = await sent(harbour.companyId);
    await report(id, 'delivered');
    await report(id, 'failed');
    expect(await state(id)).toEqual({ status: 'failed', hard: false, undeliverable: false });
    await report(id, 'delivered');
    expect(await state(id)).toMatchObject({ status: 'failed' });
    await report(id, 'failed', true);
    await report(id, 'failed');
    expect(await state(id)).toEqual({ status: 'failed', hard: true, undeliverable: true });
  });

  it('R0-21.AC6 two hard SMS failures in a row mark the number, and one between them that arrived does not', async () => {
    const sms = (toAddress: string, id = newId()) =>
      sent(harbour.companyId, {
        id,
        channel: 'sms',
        toAddress,
        segments: 1,
        costMinor: 5,
        currency: 'USD',
      });
    const marks = async (toAddress: string, outcomes: ('hard' | 'delivered')[]) => {
      const marked: unknown[] = [];
      for (const outcome of outcomes) {
        const id = await sms(toAddress);
        await report(id, outcome === 'hard' ? 'failed' : 'delivered', outcome === 'hard');
        marked.push((await state(id))?.['undeliverable']);
      }
      return marked;
    };
    expect(await marks('+447700900001', ['hard', 'hard'])).toEqual([false, true]);
    expect(await marks('+447700900002', ['hard', 'delivered', 'hard'])).toEqual([
      false,
      false,
      false,
    ]);
  });

  it('R0-21.AC8 clears addresses older than 90 days, whoever they belong to, and no newer one', async () => {
    const day = 24 * 60 * 60 * 1000;
    const at = (days: number) => ({ createdAt: new Date(Date.now() - days * day) });
    const old = [await sent(harbour.companyId, at(91)), await sent(null, at(91))];
    const recent = await sent(harbour.companyId, at(89));
    expect(await clearOldAddresses()).toBe(2);
    expect(await clearOldAddresses()).toBe(0);
    const left = await rows<{ id: string; address: string | null }>(
      admin,
      'select provider_message_id as id, to_address as address from message_log',
    );
    const address = (id: string) => left.find((row) => row.id === id)?.address;
    expect(old.map(address)).toEqual([null, null]);
    expect(address(recent)).toBe('chidi.okafor@example.com');
  });

  it('R0-21.AC6 app_auth can call neither function', async () => {
    const auth = await database.connect(database.env['DATABASE_AUTH_URL']);
    for (const call of [
      `select record_delivery('resend', 'x', 'failed', true)`,
      'select clear_old_addresses()',
    ]) {
      await expect(auth.query(call)).rejects.toMatchObject({ code: '42501' });
    }
  });
});
