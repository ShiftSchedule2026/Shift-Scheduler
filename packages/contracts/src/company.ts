import { z } from 'zod';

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

/** `company.settings`. R0-23 fills `labels`; the tickets that add on/off settings fill `flags`. */
export const companySettingsSchema = z.object({
  labels: z.object({}),
  flags: z.object({}),
});
export type CompanySettings = z.infer<typeof companySettingsSchema>;
