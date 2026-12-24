import type { messageLogStatuses } from '@app/contracts';
import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { sharedPool, type Transaction } from './company-context.js';
import { messageLog } from './message-log.js';
import { currentCompany, currentPerson } from './row-security.js';

// What the wrappers in packages/vendors, the delivery webhooks and the daily clean-up do with
// `message_log`. Nothing else writes to it.

export type LoggedMessage = Omit<
  typeof messageLog.$inferInsert,
  'id' | 'companyId' | 'createdBy' | 'createdAt' | 'updatedAt'
>;

/**
 * Saves a message handed to a provider, for the company and person `tx` runs as. A provider that
 * was asked twice gives the same id, and the first row is kept.
 */
export async function logMessage(tx: Transaction, message: LoggedMessage): Promise<void> {
  await tx
    .insert(messageLog)
    .values({ ...message, companyId: currentCompany, createdBy: currentPerson })
    .onConflictDoNothing();
}

/**
 * How many SMS the company of `tx` has sent in the last 24 hours; 0 with no company. Until `tx`
 * ends, the company's other sends wait here, so two at once cannot both be the last one allowed.
 */
export async function countRecentSms(tx: Transaction): Promise<number> {
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended('sms/' || ${currentCompany}, 0))`,
  );
  const { rows } = await tx.execute<{ sent: number }>(sql`
    select count(*)::int as sent from ${messageLog}
    where channel = 'sms' and company_id = ${currentCompany}
      and created_at > now() - interval '24 hours'`);
  return rows[0]?.sent ?? 0;
}

export interface Delivery {
  provider: string;
  providerMessageId: string;
  status: Exclude<(typeof messageLogStatuses)[number], 'sent'>;
  /** The provider says this address can never receive messages. */
  hard: boolean;
}

/**
 * Saves what a provider reports about a message, whichever company it belongs to. A failure is
 * final: a report of delivery that comes after it changes nothing. Resolves to false when no
 * message has that id.
 */
export async function recordDelivery(delivery: Delivery): Promise<boolean> {
  const { provider, providerMessageId, status, hard } = delivery;
  const { rows } = await drizzle(sharedPool()).execute<{ known: boolean }>(
    sql`select record_delivery(${provider}, ${providerMessageId}, ${status}, ${hard}) as known`,
  );
  return rows[0]?.known ?? false;
}

/** Clears the address of every message older than 90 days, and resolves to how many. */
export async function clearOldAddresses(): Promise<number> {
  const { rows } = await drizzle(sharedPool()).execute<{ cleared: number }>(
    sql`select clear_old_addresses() as cleared`,
  );
  return rows[0]?.cleared ?? 0;
}
