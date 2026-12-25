import { messageLogChannels, messageLogStatuses } from '@app/contracts';
import { sql } from 'drizzle-orm';
import {
  boolean,
  char,
  check,
  foreignKey,
  index,
  integer,
  pgPolicy,
  pgTable,
  text,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { createdAt, createdBy, id, oneOf, updatedAt } from './columns.js';
import { company } from './company.js';
import { notification } from './notification.js';
import { currentCompany } from './row-security.js';

/**
 * Every email and SMS handed to a provider, written by the wrappers in `packages/vendors`. It never
 * holds the text. Not a `companyTable`, because a message that belongs to a person, such as a
 * sign-in code, has no company.
 */
export const messageLog = pgTable(
  'message_log',
  {
    id: id(),
    /** Null only for a message that belongs to a person rather than a company. */
    companyId: uuid('company_id').references(() => company.id, { onDelete: 'restrict' }),
    /** Null for a sign-in code or an invite. */
    notificationId: uuid('notification_id'),
    channel: text('channel', { enum: messageLogChannels }).notNull(),
    /** Such as `resend`. No check, so a new provider needs no migration. */
    provider: text('provider').notNull(),
    /** Null when the provider refused the message. */
    providerMessageId: text('provider_message_id'),
    /** Personal data: cleared after 90 days. */
    toAddress: text('to_address'),
    status: text('status', { enum: messageLogStatuses }).notNull(),
    /** The provider says this address can never receive messages. */
    hardFailure: boolean('hard_failure').notNull().default(false),
    /** This failure marked the address: an email's first hard one, an SMS's second in a row. */
    addressUndeliverable: boolean('address_undeliverable').notNull().default(false),
    segments: integer('segments'),
    costMinor: integer('cost_minor'),
    currency: char('currency', { length: 3 }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    createdBy: createdBy(),
  },
  (table) => [
    oneOf('message_log_channel_check', table.channel, messageLogChannels),
    oneOf('message_log_status_check', table.status, messageLogStatuses),
    check(
      'message_log_sms_cost_check',
      sql`${table.channel} <> 'sms' or num_nonnulls(${table.segments}, ${table.costMinor}, ${table.currency}) = 3`,
    ),
    foreignKey({
      name: 'message_log_notification_fk',
      columns: [table.companyId, table.notificationId],
      foreignColumns: [notification.companyId, notification.id],
    }),
    // Delivery webhooks know only the provider's id.
    unique().on(table.provider, table.providerMessageId),
    // For the daily SMS cap and the spend report.
    index().on(table.companyId, table.createdAt),
    pgPolicy('message_log_company', { using: sql`company_id = ${currentCompany}` }),
    // Add only: nobody signed in to a company, or to none, can read these rows.
    pgPolicy('message_log_no_company', {
      for: 'insert',
      withCheck: sql`company_id is null and ${currentCompany} is null`,
    }),
    // For the database functions behind `recordDelivery` and `clearOldAddresses`, which run as the
    // owner: they reach rows with no company, and those of a closed one.
    pgPolicy('message_log_owner', { to: 'app_owner', using: sql`true` }),
  ],
);
