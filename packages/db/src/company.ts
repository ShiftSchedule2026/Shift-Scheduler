import { type CompanySettings, companyStatuses, industryPresets } from '@app/contracts';
import { sql } from 'drizzle-orm';
import { char, jsonb, pgPolicy, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createdAt, createdBy, id, oneOf, updatedAt, versionColumn } from './columns.js';
import { currentCompany } from './row-security.js';

/** The subscribing company: the root of tenancy, so its policy compares its own `id`. */
export const company = pgTable(
  'company',
  {
    id: id(),
    code: char('code', { length: 6 }).notNull().unique(),
    name: text('name').notNull(),
    country: char('country', { length: 2 }).notNull(),
    timeZone: text('time_zone').notNull(),
    locale: text('locale').notNull(),
    industryPreset: text('industry_preset', { enum: industryPresets }).notNull(),
    status: text('status', { enum: companyStatuses }).notNull(),
    settings: jsonb('settings').$type<CompanySettings>().notNull(),
    closedAt: timestamp('closed_at', { withTimezone: true }),
    version: versionColumn(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    createdBy: createdBy(),
  },
  (table) => [
    oneOf('company_industry_preset_check', table.industryPreset, industryPresets),
    oneOf('company_status_check', table.status, companyStatuses),
    pgPolicy('company_company', { using: sql`id = ${currentCompany}` }),
    // For `open_company_ids()` alone, which runs as the owner: see `openCompanyIds`.
    pgPolicy('company_listing', { for: 'select', to: 'app_owner', using: sql`true` }),
  ],
);

/** The tenancy column every other company table carries. */
export const companyId = () =>
  uuid('company_id')
    .notNull()
    .references(() => company.id, { onDelete: 'restrict' });
