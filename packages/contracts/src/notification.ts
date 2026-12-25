// The values `notification`'s channel and state columns accept. The database checks are made from
// these lists, so a change here needs a migration.

export const notificationChannels = ['in_app', 'email', 'sms', 'push'] as const;
export type NotificationChannel = (typeof notificationChannels)[number];

export const notificationStates = ['queued', 'sent', 'delivered', 'failed', 'read'] as const;
export type NotificationState = (typeof notificationStates)[number];

/**
 * What an email shows besides its subject, first line and link (NOTIFICATIONS.md, Email layout).
 * Plain text: the layout escapes it.
 */
export interface EmailParts {
  /** "Harbour Guard Security via {product}". */
  fromName: string;
  header: string;
  details: { label: string; value: string }[];
  /** The button's words. Null for an email that opens nothing. */
  button: string | null;
  footer: string[];
}
