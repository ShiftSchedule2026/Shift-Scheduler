import type { NotificationState } from '@app/contracts';
import { and, eq, inArray, sql } from 'drizzle-orm';
import type { Transaction } from './company-context.js';
import { membership } from './membership.js';
import { notification } from './notification.js';
import { currentCompany, currentPerson } from './row-security.js';

// What `notify` and its send job do with `notification`, for the company `tx` runs as.

export type NewNotification = Pick<
  typeof notification.$inferInsert,
  'membershipId' | 'eventType' | 'eventKey' | 'channel' | 'title' | 'body' | 'link' | 'emailParts'
>;

/** The company's people with these membership ids, with the first name it knows them by. */
export async function recipientsFor(tx: Transaction, membershipIds: readonly string[]) {
  return tx
    .select({ membershipId: membership.id, givenName: membership.givenName })
    .from(membership)
    .where(inArray(membership.id, [...membershipIds]));
}

/** Saves the rows, and gives back the ids of those that were not there yet. */
export async function addNotifications(
  tx: Transaction,
  added: readonly NewNotification[],
): Promise<string[]> {
  const saved = await tx
    .insert(notification)
    .values(added.map((row) => ({ ...row, companyId: currentCompany, createdBy: currentPerson })))
    .onConflictDoNothing()
    .returning({ id: notification.id });
  return saved.map(({ id }) => id);
}

/**
 * The notification with its recipient's address, or undefined when it is no longer queued. Until
 * `tx` ends, a second run of its job waits here, and then finds it sent.
 */
export async function takeQueuedNotification(tx: Transaction, id: string) {
  const [row] = await tx
    .select()
    .from(notification)
    .where(and(eq(notification.id, id), eq(notification.state, 'queued')))
    .for('update');
  if (!row) return undefined;
  const [recipient] = await tx
    .select({ email: membership.email, phone: membership.phone })
    .from(membership)
    .where(eq(membership.id, row.membershipId));
  return { ...row, email: recipient?.email ?? null, phone: recipient?.phone ?? null };
}

/** Moves a notification on. `error` says why it failed, as a code. */
export async function setNotificationState(
  tx: Transaction,
  id: string,
  state: Extract<NotificationState, 'sent' | 'failed'>,
  error: string | null = null,
): Promise<void> {
  await tx
    .update(notification)
    .set({ state, error, sentAt: state === 'sent' ? sql`now()` : null })
    .where(eq(notification.id, id));
}
