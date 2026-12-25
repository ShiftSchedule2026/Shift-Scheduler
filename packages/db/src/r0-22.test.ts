import { sql } from 'drizzle-orm';
import { type Client, Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { companyContext } from './company-context.js';
import { type Delivery, messageLog, newId, notification, recordDelivery } from './index.js';
import { createTestDatabase, noDatabase, rows } from '../test/test-database.js';
import {
  chidi,
  createTwoCompanies,
  harbourGuard,
  meadowbrookCare,
  queuedEmail,
  sentEmail,
} from '../test/two-companies.js';

const harbour = { companyId: harbourGuard.id, personId: null };
const meadowbrook = { companyId: meadowbrookCare.id, personId: null };

describe.skipIf(noDatabase)('R0-22 notification', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let admin: Client;
  let pool: Pool;
  let context: ReturnType<typeof companyContext>;
  /** Chidi Okafor's memberships. */
  let atHarbour: string;
  let atMeadowbrook: string;

  beforeAll(async () => {
    database = await createTestDatabase('r0_22');
    admin = await database.connect(database.env['DATABASE_ADMIN_URL']);
    pool = new Pool({ connectionString: database.env['DATABASE_URL'], max: 2 });
    context = companyContext(pool);
    await createTwoCompanies(context.withCompany);
    // `recordDelivery` reads it on first use, which is after this.
    vi.stubEnv('DATABASE_URL', database.env['DATABASE_URL']);
    const found = await rows<{ id: string; company_id: string }>(
      admin,
      `select id, company_id from membership where person_id = '${chidi}'`,
    );
    const at = (company: string) => found.find((row) => row.company_id === company)?.id ?? '';
    [atHarbour, atMeadowbrook] = [at(harbour.companyId), at(meadowbrook.companyId)];
  });

  afterAll(async () => {
    vi.unstubAllEnvs();
    await pool.end();
    await database.drop();
  });

  const add = (values: Partial<typeof notification.$inferInsert> = {}) => {
    const row = { id: newId(), ...queuedEmail(harbour.companyId, atHarbour), ...values };
    return context.withCompany(harbour, async (tx) => {
      await tx.insert(notification).values(row);
      return row;
    });
  };

  it('has exactly the columns SCHEMA.md lists', async () => {
    const found = await rows<{ name: string }>(
      admin,
      `select column_name || case is_nullable when 'YES' then '?' else '' end as name
       from information_schema.columns where table_name = 'notification'`,
    );
    expect(found.map(({ name }) => name).toSorted()).toEqual(
      [
        ...['id', 'company_id', 'created_at', 'updated_at', 'created_by?'],
        ...['membership_id', 'event_type', 'event_key', 'channel', 'title', 'body'],
        ...['link?', 'email_parts?', 'state', 'sent_at?', 'read_at?', 'error?'],
      ].toSorted(),
    );
  });

  it('refuses a second row for the same event, recipient and channel', async () => {
    const { eventKey } = await add();
    await expect(add({ eventKey })).rejects.toMatchObject({ cause: { code: '23505' } });
    await add({ eventKey, channel: 'sms', emailParts: null });
  });

  it('refuses a recipient of another company', async () => {
    await expect(add({ membershipId: atMeadowbrook })).rejects.toMatchObject({
      cause: { code: '23503', constraint: 'notification_membership_fk' },
    });
  });

  it('refuses an email without its parts, and another channel with them', async () => {
    for (const wrong of [{ emailParts: null }, { channel: 'sms' as const }]) {
      await expect(add(wrong)).rejects.toMatchObject({
        cause: { code: '23514', constraint: 'notification_email_parts_check' },
      });
    }
  });

  it('app_api can change its state, but not its words or recipient, and cannot delete it', async () => {
    const { id } = await add();
    await context.withCompany(harbour, (tx) =>
      tx.execute(sql`update notification set state = 'sent', sent_at = now() where id = ${id}`),
    );
    for (const change of [
      sql`update notification set body = 'x'`,
      sql`update notification set membership_id = ${atHarbour}`,
      sql`delete from notification`,
    ]) {
      await expect(context.withCompany(harbour, (tx) => tx.execute(change))).rejects.toMatchObject({
        cause: { code: '42501' },
      });
    }
    const auth = await database.connect(database.env['DATABASE_AUTH_URL']);
    await expect(auth.query('select from notification')).rejects.toMatchObject({ code: '42501' });
  });

  it("refuses a message_log row for another company's notification", async () => {
    const { id } = await add();
    await expect(
      context.withCompany(meadowbrook, (tx) =>
        tx.insert(messageLog).values({ ...sentEmail(meadowbrook.companyId), notificationId: id }),
      ),
    ).rejects.toMatchObject({
      cause: { code: '23503', constraint: 'message_log_notification_fk' },
    });
  });

  /** Saves a sent email with its notification, and gives back the state after each report. */
  async function reported(...reports: Pick<Delivery, 'status' | 'hard'>[]) {
    const { id } = await add({ state: 'sent' });
    const message = { ...sentEmail(harbour.companyId), notificationId: id };
    await context.withCompany(harbour, (tx) => tx.insert(messageLog).values(message));
    const states: string[] = [];
    for (const report of reports) {
      const { provider, providerMessageId } = message;
      expect(await recordDelivery({ provider, providerMessageId, ...report })).toBe(true);
      const [row] = await rows<{ state: string; error: string | null }>(
        admin,
        `select state, error from notification where id = '${id}'`,
      );
      states.push([row?.state, row?.error].filter(Boolean).join(': '));
    }
    return states;
  }

  it('R0-22.AC10 a delivery report moves the notification too, and a failure is final', async () => {
    const [delivered, bounced] = [
      { status: 'delivered', hard: false } as const,
      { status: 'failed', hard: true } as const,
    ];
    expect(await reported(delivered)).toEqual(['delivered']);
    expect(await reported(bounced, delivered)).toEqual([
      'failed: not_delivered',
      'failed: not_delivered',
    ]);
    expect(await reported(delivered, bounced)).toEqual(['delivered', 'failed: not_delivered']);
  });

  it('R0-22.AC10 a report leaves every other notification as it was', async () => {
    const { id } = await add({ state: 'sent' });
    await reported({ status: 'failed', hard: true });
    expect(await rows(admin, `select state, error from notification where id = '${id}'`)).toEqual([
      { state: 'sent', error: null },
    ]);
  });
});
