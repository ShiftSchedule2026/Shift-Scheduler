import { type EmailParts, notificationChannels, notificationStates } from '@app/contracts';
import { sql } from 'drizzle-orm';
import {
  check,
  foreignKey,
  index,
  jsonb,
  pgPolicy,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { oneOf } from './columns.js';
import { companyTable } from './company-table.js';
import { membership } from './membership.js';

/** One message to one person on one channel, with its delivery state. Written by `notify`. */
export const notification = companyTable(
  'notification',
  {
    /** The recipient. */
    membershipId: uuid('membership_id').notNull(),
    /** Such as `schedule.published`. */
    eventType: text('event_type').notNull(),
    /** Names the event instance, and starts with its type. */
    eventKey: text('event_key').notNull(),
    channel: text('channel', { enum: notificationChannels }).notNull(),
    // The words, with the company's labels as they were when `notify` ran, so that every try of the
    // send job carries the same message. Never an absence reason, a time-off type, a note or pay.
    /** The push title or the email's subject. */
    title: text('title').notNull(),
    /** The push body, the email's first line, or the whole SMS. */
    body: text('body').notNull(),
    /** Where tapping it goes: a path in the web app, starting with a slash. */
    link: text('link'),
    /** The rest of an email; null for the other channels. */
    emailParts: jsonb('email_parts').$type<EmailParts>(),
    state: text('state', { enum: notificationStates }).notNull().default('queued'),
    sentAt: timestamp('sent_at', { withTimezone: true }),
    readAt: timestamp('read_at', { withTimezone: true }),
    /** Why it was not sent or delivered, as a code. */
    error: text('error'),
  },
  (table) => [
    oneOf('notification_channel_check', table.channel, notificationChannels),
    oneOf('notification_state_check', table.state, notificationStates),
    check(
      'notification_email_parts_check',
      sql`(${table.channel} = 'email') = (${table.emailParts} is not null)`,
    ),
    foreignKey({
      name: 'notification_membership_fk',
      columns: [table.companyId, table.membershipId],
      foreignColumns: [membership.companyId, membership.id],
    }),
    // One message for each event, recipient and channel, however often `notify` runs.
    unique().on(table.companyId, table.eventKey, table.membershipId, table.channel),
    // The inbox.
    index().on(table.companyId, table.membershipId, table.state, table.createdAt.desc()),
    // For `record_delivery`, which runs as the owner and knows only the provider's id.
    pgPolicy('notification_owner', { to: 'app_owner', using: sql`true` }),
  ],
);
