import { recordPrefixes } from '@app/contracts';
import { sql } from 'drizzle-orm';
import { bigint, pgPolicy, pgTable, primaryKey, text } from 'drizzle-orm/pg-core';
import { createdAt, createdBy, oneOf, updatedAt } from './columns.js';
import { companyId } from './company.js';
import { currentCompany } from './row-security.js';

/** The next readable code number per record type. Has no `id`, so it is not a `companyTable()`. */
export const companyCounter = pgTable(
  'company_counter',
  {
    companyId: companyId(),
    prefix: text('prefix', { enum: recordPrefixes }).notNull(),
    nextValue: bigint('next_value', { mode: 'number' }).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    createdBy: createdBy(),
  },
  (table) => [
    primaryKey({ columns: [table.companyId, table.prefix] }),
    oneOf('company_counter_prefix_check', table.prefix, recordPrefixes),
    pgPolicy('company_counter_company', { using: sql`company_id = ${currentCompany}` }),
  ],
);
