import { accessRoles, membershipStatuses } from '@app/contracts';
import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  pgPolicy,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { oneOf, versionColumn } from './columns.js';
import { companyTable } from './company-table.js';
import { currentCompany, currentPerson } from './row-security.js';

/** A person in a company: their role, and their name and contact as that company knows them. */
export const membership = companyTable(
  'membership',
  {
    /** Null until the person accepts an invite. No foreign key: logins sit outside the company. */
    personId: uuid('person_id'),
    code: text('code').notNull(),
    status: text('status', { enum: membershipStatuses }).notNull(),
    accessRole: text('access_role', { enum: accessRoles }).notNull(),
    /** The Release 1 ticket that creates `client` adds the foreign key. */
    clientId: uuid('client_id'),
    canSeeAbsenceReasons: boolean('can_see_absence_reasons').notNull().default(false),
    canSeePayRates: boolean('can_see_pay_rates').notNull().default(false),
    givenName: text('given_name').notNull(),
    familyName: text('family_name').notNull(),
    email: text('email'),
    phone: text('phone'),
    language: text('language').notNull(),
    deactivatedAt: timestamp('deactivated_at', { withTimezone: true }),
    version: versionColumn(),
  },
  (table) => [
    oneOf('membership_status_check', table.status, membershipStatuses),
    oneOf('membership_access_role_check', table.accessRole, accessRoles),
    check(
      'membership_client_viewer_check',
      sql`(${table.accessRole} = 'client_viewer') = (${table.clientId} is not null)`,
    ),
    unique().on(table.companyId, table.code),
    // Rows with no person or no email never clash: Postgres treats nulls as different.
    unique().on(table.companyId, table.personId),
    uniqueIndex('membership_company_email').on(table.companyId, sql`lower(${table.email})`),
    uniqueIndex('membership_one_active_owner')
      .on(table.companyId)
      .where(sql`${table.accessRole} = 'owner' and ${table.deactivatedAt} is null`),
    index().on(table.personId),
    // Lets a person list their companies before choosing one. Read only: with write access,
    // anyone signed in could make themselves an owner.
    pgPolicy('membership_own', {
      for: 'select',
      using: sql`person_id = ${currentPerson} and ${currentCompany} is null`,
    }),
  ],
);
