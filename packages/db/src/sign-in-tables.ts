import { securityOutcomes } from '@app/contracts';
import { sql } from 'drizzle-orm';
import { boolean, index, pgTable, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core';
import { createdAt, id, oneOf, updatedAt } from './columns.js';

// The login identity (docs/SCHEMA.md): Better Auth's own tables, with its `user` named `person`.
// They sit outside the company boundary, so they have no `company_id` and no policy. Only
// `app_auth` is granted them. Better Auth finds each column by its name here, not in the database.

const at = (name: string) => timestamp(name, { withTimezone: true });

/** One login. It never holds company data: each company keeps its own on `membership`. */
export const person = pgTable('person', {
  id: id(),
  /** Better Auth requires it. Empty in Release 0, where sign-up asks for no name. */
  name: text('name').notNull(),
  /** Always in lower case. */
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

const personId = () =>
  uuid('person_id')
    .notNull()
    .references(() => person.id, { onDelete: 'cascade' });

/** Where a person is signed in. Checked on every call, so deleting a row signs that device out. */
export const authSession = pgTable(
  'auth_session',
  {
    id: id(),
    userId: personId(),
    token: text('token').notNull().unique(),
    expiresAt: at('expires_at').notNull(),
    /** Better Auth's column, left empty: only `security_event` keeps an address. */
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index().on(table.userId)],
);

/** How a person can sign in: a password, and from Release 1 Google or Microsoft. */
export const authAccount = pgTable(
  'auth_account',
  {
    id: id(),
    userId: personId(),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: at('access_token_expires_at'),
    refreshTokenExpiresAt: at('refresh_token_expires_at'),
    scope: text('scope'),
    /** The password's scrypt hash. */
    password: text('password'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index().on(table.userId), unique().on(table.providerId, table.accountId)],
);

/** Emailed codes and unfinished steps, each for a short time. Codes and identifiers are hashed. */
export const authVerification = pgTable(
  'auth_verification',
  {
    id: id(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: at('expires_at').notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index().on(table.identifier), index().on(table.expiresAt)],
);

/**
 * Where one person's password is enough, without an emailed code (PRD D34). A device holds one token
 * in a cookie, and has a row for each person it is remembered for.
 */
export const rememberedDevice = pgTable(
  'remembered_device',
  {
    id: id(),
    personId: personId(),
    /** A keyed hash of the token. Only the device has the token itself. */
    tokenHash: text('token_hash').notNull(),
    expiresAt: at('expires_at').notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    unique().on(table.tokenHash, table.personId),
    index().on(table.personId),
    index().on(table.expiresAt),
  ],
);

/**
 * What happened around sign-in, for alerts and for looking into a stolen account. It holds the
 * caller's IP address, which no log may, so a row is deleted after 90 days (PRD 20.4).
 */
export const securityEvent = pgTable(
  'security_event',
  {
    id: id(),
    createdAt: createdAt(),
    /** A name from `securityEvents` in the contracts. No check, so a new one needs no migration. */
    event: text('event').notNull(),
    outcome: text('outcome', { enum: securityOutcomes }).notNull(),
    /** Null when nobody is known, such as for an email address with no login. */
    personId: uuid('person_id').references(() => person.id, { onDelete: 'set null' }),
    /** A keyed hash of the email address tried, so failures count per address and never show it. */
    emailHash: text('email_hash'),
    ipAddress: text('ip_address').notNull(),
    userAgent: text('user_agent'),
    /** For `access`: the route's pattern, such as `GET /v1/shifts/:id`, never the address called. */
    route: text('route'),
    /** For `access`: the id asked for. No foreign key: it may be another company's, or nobody's. */
    targetId: uuid('target_id'),
  },
  (table) => [
    oneOf('security_event_outcome_check', table.outcome, securityOutcomes),
    index().on(table.createdAt),
    index()
      .on(table.emailHash, table.createdAt)
      .where(sql`${table.emailHash} is not null`),
  ],
);
