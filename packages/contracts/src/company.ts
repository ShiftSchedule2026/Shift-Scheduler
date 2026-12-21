import { z } from 'zod';
import messages from './resources/en.json' with { type: 'json' };

// The values each state or kind column accepts. The database checks are made from these lists,
// so a change here needs a migration.

export const companyStatuses = ['trial', 'active', 'past_due', 'closed'] as const;
export const companyStatusSchema = z.enum(companyStatuses);
export type CompanyStatus = z.infer<typeof companyStatusSchema>;

/** The presets offered at launch (PRD 5.2). */
export const industryPresets = [
  'general',
  'hospitality',
  'retail',
  'care',
  'security',
  'cleaning',
  'staffing_agency',
] as const;
export const industryPresetSchema = z.enum(industryPresets);
export type IndustryPreset = z.infer<typeof industryPresetSchema>;

export const membershipStatuses = ['not_invited', 'invited', 'active', 'deactivated'] as const;
export const membershipStatusSchema = z.enum(membershipStatuses);
export type MembershipStatus = z.infer<typeof membershipStatusSchema>;

export const accessRoles = ['owner', 'admin', 'manager', 'worker', 'client_viewer'] as const;
export const accessRoleSchema = z.enum(accessRoles);
export type AccessRole = z.infer<typeof accessRoleSchema>;

/** The type part of a readable code, such as `PE` in `K7QX3M-PE-0141` (PRD 4). */
export const recordPrefixes = ['SI', 'CL', 'PO', 'PE', 'SH', 'RQ', 'CE', 'TS'] as const;
export const recordPrefixSchema = z.enum(recordPrefixes);
export type RecordPrefix = z.infer<typeof recordPrefixSchema>;

/** The terms a company can rename (PRD 4), named as in the `{L:open_shift}` tokens. */
export const labelTerms = [
  'company',
  'client',
  'site',
  'position',
  'worker',
  'manager',
  'shift',
  'open_shift',
  'schedule',
  'availability',
  'time_off',
  'clock_in',
  'clock_out',
  'coverage',
  'contract',
] as const;
export type LabelTerm = (typeof labelTerms)[number];

const labelText = z.string().max(30, messages.labels.tooLong).optional();
const termLabels = z.object({ singular: labelText, plural: labelText, short: labelText });

/** A company's own labels, as typed. An empty or missing one falls back to the default. */
export const companyLabelsSchema = z.object(
  Object.fromEntries(labelTerms.map((term) => [term, termLabels.optional()])) as Record<
    LabelTerm,
    z.ZodOptional<typeof termLabels>
  >,
);
export type CompanyLabels = z.infer<typeof companyLabelsSchema>;

/** `company.settings`. The tickets that add on/off settings fill `flags`. */
export const companySettingsSchema = z.object({
  labels: companyLabelsSchema,
  flags: z.object({}),
});
export type CompanySettings = z.infer<typeof companySettingsSchema>;
