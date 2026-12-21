/**
 * The one label engine (R0-23): the API, the web app and later the mobile app render every
 * renameable term here. A label is plain text; whatever puts it in HTML must escape it.
 */
import {
  type CompanyLabels,
  type CompanySettings,
  type IndustryPreset,
  type LabelTerm,
  accessRoles,
  companyLabelsSchema,
  companyStatuses,
  labelTerms,
  membershipStatuses,
} from './company.js';
import messages from './resources/en.json' with { type: 'json' };

type PresetLabels = Record<LabelTerm, { singular: string; plural: string }>;

// PRD Appendix B. Every plural and clock_out value is pending confirmation by both founders.
const general: PresetLabels = {
  company: { singular: 'Company', plural: 'Companies' },
  client: { singular: 'Client', plural: 'Clients' },
  site: { singular: 'Location', plural: 'Locations' },
  position: { singular: 'Position', plural: 'Positions' },
  worker: { singular: 'Employee', plural: 'Employees' },
  manager: { singular: 'Manager', plural: 'Managers' },
  shift: { singular: 'Shift', plural: 'Shifts' },
  open_shift: { singular: 'Open shift', plural: 'Open shifts' },
  schedule: { singular: 'Schedule', plural: 'Schedules' },
  availability: { singular: 'Availability', plural: 'Availability' },
  time_off: { singular: 'Time off', plural: 'Time off' },
  clock_in: { singular: 'Clock in', plural: 'Clock in' },
  clock_out: { singular: 'Clock out', plural: 'Clock out' },
  coverage: { singular: 'Coverage', plural: 'Coverage' },
  contract: { singular: 'Contract', plural: 'Contracts' },
};

/** Labels a preset starts a company with. `general` is also the default for an empty label. */
export const labelPresets = {
  general,
  care: {
    ...general,
    site: { singular: 'Unit', plural: 'Units' },
    worker: { singular: 'Staff member', plural: 'Staff members' },
    manager: { singular: 'Shift lead', plural: 'Shift leads' },
    open_shift: { singular: 'Vacant shift', plural: 'Vacant shifts' },
    clock_in: { singular: 'Sign in', plural: 'Sign in' },
    clock_out: { singular: 'Sign out', plural: 'Sign out' },
    coverage: { singular: 'Staffing', plural: 'Staffing' },
  },
  security: {
    ...general,
    site: { singular: 'Site', plural: 'Sites' },
    worker: { singular: 'Officer', plural: 'Officers' },
    manager: { singular: 'Supervisor', plural: 'Supervisors' },
    shift: { singular: 'Duty', plural: 'Duties' },
    open_shift: { singular: 'Uncovered duty', plural: 'Uncovered duties' },
    clock_in: { singular: 'Book on', plural: 'Book on' },
    clock_out: { singular: 'Book off', plural: 'Book off' },
    coverage: { singular: 'Post coverage', plural: 'Post coverage' },
  },
} satisfies Partial<Record<IndustryPreset, PresetLabels>>;

export type LabelForm = 'lower' | 'sentence' | 'plural';

type Settings = Pick<CompanySettings, 'labels'>;

/** The company's label, or the default when it is empty or missing. */
function effective(labels: CompanyLabels, term: LabelTerm, form: 'singular' | 'plural'): string {
  return labels[term]?.[form]?.trim() || general[term][form];
}

/** An all-capitals word such as WBS, or its plural, such as HCAs. */
const capitals = /^(?:[\p{Lu}\p{M}\p{N}]+|[\p{Lu}\p{N}]{2,}s)$/u;

function lower(text: string): string {
  return text.replace(/[\p{L}\p{M}\p{N}]+/gu, (word) =>
    capitals.test(word) ? word : word.toLowerCase(),
  );
}

/**
 * A company's word for a term.
 * - `lower`: "duty". `plural`: "duties".
 * - `sentence`: "Duty". Raises the first letter only; the rest stays as the company typed it.
 * - `count`, with any form: 1 gives the singular, any other number the plural. The caller
 *   writes the number itself.
 */
export function label(
  settings: Settings,
  term: LabelTerm,
  { form, count }: { form: LabelForm; count?: number },
): string {
  const plural = count === undefined ? form === 'plural' : count !== 1;
  const text = effective(settings.labels, term, plural ? 'plural' : 'singular');
  return form === 'sentence'
    ? text.replace(/^\p{Ll}/u, (letter) => letter.toUpperCase())
    : lower(text);
}

/** One spelling for comparing: "  gUARD " and "Guard" are the same name. */
function normalise(text: string): string {
  return text.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
}

/** State and role names no label may imitate (PRD 4 and 21, A26). States from PRD 6 and SCHEMA.md. */
const reservedWords = new Set(
  [
    ...companyStatuses,
    ...membershipStatuses,
    ...accessRoles,
    'super_admin',
    // Shifts, their draft changes and assignments
    'draft',
    'published',
    'in_progress',
    'completed',
    'approved',
    'cover_requested',
    'open',
    'unfilled',
    'added',
    'changed',
    'removed',
    'released',
    // Requests
    'pending',
    'declined',
    'cancelled',
    // Qualifications
    'awaiting_check',
    'verified',
    'rejected',
    // Messages and imports
    'queued',
    'sent',
    'delivered',
    'failed',
    'read',
    'uploaded',
    'mapped',
    'previewed',
    'imported',
    'undone',
  ].map((word) => word.replaceAll('_', ' ')),
);

/** Control, invisible and line-break characters: "Dra\u200Bft" would pass for Draft. */
const notPlainText = /[\p{C}\p{Zl}\p{Zp}]/u;

/** Checks labels before they are saved. Each issue's path names the term and form. */
export const saveLabelsSchema = companyLabelsSchema.superRefine((labels, context) => {
  const termsByName = new Map<string, Set<LabelTerm>>();
  for (const term of labelTerms) {
    for (const form of ['singular', 'plural'] as const) {
      const name = normalise(effective(labels, term, form));
      termsByName.set(name, (termsByName.get(name) ?? new Set()).add(term));
    }
  }

  for (const term of labelTerms) {
    for (const form of ['singular', 'plural', 'short'] as const) {
      const typed = labels[term]?.[form];
      if (!typed?.trim()) continue;
      const name = normalise(typed);
      const refuse = (message: string) =>
        context.addIssue({ code: 'custom', path: [term, form], message });

      if (notPlainText.test(typed)) refuse(messages.labels.notPlainText);
      // The manager term may be Manager and the worker term Worker, as in PRD Appendix B.
      else if (reservedWords.has(name) && name !== term) refuse(messages.labels.reserved);
      else if (form !== 'short' && (termsByName.get(name)?.size ?? 0) > 1) {
        refuse(messages.labels.duplicate);
      }
    }
  }
});
