import { describe, expect, it } from 'vitest';
import {
  type CompanyLabels,
  companySettingsSchema,
  label,
  labelPresets,
  labelTerms,
  saveLabelsSchema,
} from './index.js';

const withLabels = (labels: CompanyLabels) => ({ labels });
const harbourGuard = withLabels(labelPresets.security);
const meadowbrook = withLabels(labelPresets.care);
const noLabels = withLabels({});

/** The issues a save is refused with, as `[field, message]`. */
function refusals(labels: CompanyLabels): [string, string][] {
  const result = saveLabelsSchema.safeParse(labels);
  return (result.error?.issues ?? []).map((issue) => [issue.path.join('.'), issue.message]);
}

describe('R0-23 label renderer', () => {
  it.each([
    ['Harbour Guard', harbourGuard, ['duty', 'Duty', 'duties']],
    ['Meadowbrook Care', meadowbrook, ['shift', 'Shift', 'shifts']],
    ['a company with no labels', noLabels, ['shift', 'Shift', 'shifts']],
  ])('R0-23.AC1 renders lower, sentence and plural for %s', (_name, settings, expected) => {
    const forms = (['lower', 'sentence', 'plural'] as const).map((form) =>
      label(settings, 'shift', { form }),
    );
    expect(forms).toEqual(expected);
  });

  it("R0-23.AC1 gives a company with no labels the General preset's values", () => {
    for (const term of labelTerms) {
      expect(label(noLabels, term, { form: 'sentence' })).toBe(labelPresets.general[term].singular);
    }
    expect(label(noLabels, 'worker', { form: 'sentence' })).toBe('Employee');
    expect(label(noLabels, 'site', { form: 'plural' })).toBe('locations');
  });

  it.each([
    ['Wellbeing Specialist', 'wellbeing specialist', 'Wellbeing Specialist'],
    ['WBS', 'WBS', 'WBS'],
    ['Senior WBS', 'senior WBS', 'Senior WBS'],
    ['UK-Based Carer', 'UK-based carer', 'UK-Based Carer'],
    ['HCAs', 'HCAs', 'HCAs'],
    ['élève', 'élève', 'Élève'],
  ])('R0-23.AC2 lowers words but never an all-capitals one: %s', (singular, lower, sentence) => {
    const settings = withLabels({ worker: { singular } });
    expect(label(settings, 'worker', { form: 'lower' })).toBe(lower);
    expect(label(settings, 'worker', { form: 'sentence' })).toBe(sentence);
  });

  it.each([
    [0, '0 Officers', '0 officers'],
    [1, '1 Officer', '1 officer'],
    [3, '3 Officers', '3 officers'],
  ])('R0-23.AC3 uses the singular only for a count of 1: %i', (count, sentence, lower) => {
    const render = (form: 'lower' | 'sentence' | 'plural') =>
      `${count} ${label(harbourGuard, 'worker', { form, count })}`;
    expect(render('sentence')).toBe(sentence);
    expect(render('lower')).toBe(lower);
    expect(render('plural')).toBe(lower);
  });

  it('R0-23.AC4 falls back to the default for an empty or missing label, form by form', () => {
    const settings = withLabels({
      worker: { singular: 'Officer' },
      site: { singular: '', plural: '   ' },
    });
    expect(label(settings, 'worker', { form: 'lower' })).toBe('officer');
    expect(label(settings, 'worker', { form: 'plural' })).toBe('employees');
    expect(label(settings, 'site', { form: 'sentence' })).toBe('Location');
    expect(label(settings, 'site', { form: 'plural' })).toBe('locations');
    expect(label(settings, 'manager', { form: 'lower' })).toBe('manager');
    expect(refusals(settings.labels)).toEqual([]);
  });
});

describe('R0-23 saving labels', () => {
  const duplicate = 'Another term already uses this name';
  const reserved = 'This word is used by the system. Choose another';

  it('R0-23.AC5 refuses any form over 30 characters', () => {
    const tooLong = 'x'.repeat(31);
    const message = 'Use 30 characters or fewer';
    expect(refusals({ worker: { singular: tooLong, plural: 'Officers', short: tooLong } })).toEqual(
      [
        ['worker.singular', message],
        ['worker.short', message],
      ],
    );
    expect(refusals({ worker: { plural: tooLong } })).toEqual([['worker.plural', message]]);
    expect(refusals({ worker: { singular: 'x'.repeat(30) } })).toEqual([]);
  });

  it('R0-23.AC5 refuses two terms with the same singular or plural, whatever the case', () => {
    expect(
      refusals({
        worker: { singular: 'Guard' },
        manager: { singular: ' gUARD ', plural: 'Leads' },
      }),
    ).toEqual([
      ['worker.singular', duplicate],
      ['manager.singular', duplicate],
    ]);
    expect(refusals({ worker: { plural: 'Team' }, manager: { singular: 'team' } })).toEqual([
      ['worker.plural', duplicate],
      ['manager.singular', duplicate],
    ]);
  });

  it('R0-23.AC5 refuses a name another term has by default', () => {
    expect(refusals({ worker: { singular: 'Location' } })).toEqual([
      ['worker.singular', duplicate],
    ]);
    expect(refusals({ worker: { singular: 'Location' }, site: { singular: 'Unit' } })).toEqual([]);
  });

  it('R0-23.AC5 allows one term to use one word for its singular and plural', () => {
    expect(refusals({ worker: { singular: 'Staff', plural: 'Staff', short: 'Staff' } })).toEqual(
      [],
    );
  });

  it.each([
    'Draft',
    'published',
    'PENDING',
    'Approved',
    'Declined',
    'Cancelled',
    'In  progress',
    'Past due',
    'Awaiting check',
    'Owner',
    'Admin',
    'Manager',
    'Client viewer',
    'Super admin',
  ])('R0-23.AC5 refuses the reserved word %s in every form', (word) => {
    for (const form of ['singular', 'plural', 'short'] as const) {
      expect(refusals({ shift: { [form]: word } })).toContainEqual([`shift.${form}`, reserved]);
    }
  });

  it('R0-23.AC5 allows Manager and Worker only on their own terms', () => {
    expect(refusals({ manager: { singular: 'Manager' }, worker: { singular: 'Worker' } })).toEqual(
      [],
    );
    expect(refusals({ worker: { short: 'Manager' }, manager: { short: 'Worker' } })).toEqual([
      ['worker.short', reserved],
      ['manager.short', reserved],
    ]);
  });

  it.each(['Officer\nBcc', 'Officer\n', 'Dra\u200Bft', '\u202EOfficer'])(
    'R0-23.AC5 refuses line breaks and invisible characters: %j',
    (singular) => {
      expect(refusals({ worker: { singular } })).toEqual([
        ['worker.singular', 'Use letters, numbers and symbols only'],
      ]);
    },
  );

  it.each(['<b>Officer</b>', '<script>alert(1)</script>'])(
    'R0-23.AC6 stores %s as typed and renders it as a plain string',
    (singular) => {
      const labels = { worker: { singular } };
      expect(saveLabelsSchema.parse(labels)).toEqual(labels);
      const settings = companySettingsSchema.parse({ labels, flags: {} });
      expect(settings.labels).toEqual(labels);
      expect(label(settings, 'worker', { form: 'sentence' })).toBe(singular);
    },
  );
});

describe('R0-23 terms and presets', () => {
  it('R0-23.AC7 has exactly the 15 terms in PRD 4', () => {
    const terms = [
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
    ];
    expect(labelTerms).toEqual(terms);
    expect(Object.keys(companySettingsSchema.shape.labels.shape)).toEqual(terms);
  });

  // Singulars and clock in: PRD Appendix B. Plurals and clock out: pending confirmation there.
  const expected = {
    general: {
      worker: ['Employee', 'Employees'],
      manager: ['Manager', 'Managers'],
      site: ['Location', 'Locations'],
      shift: ['Shift', 'Shifts'],
      open_shift: ['Open shift', 'Open shifts'],
      clock_in: ['Clock in', 'Clock in'],
      clock_out: ['Clock out', 'Clock out'],
      coverage: ['Coverage', 'Coverage'],
    },
    care: {
      worker: ['Staff member', 'Staff members'],
      manager: ['Shift lead', 'Shift leads'],
      site: ['Unit', 'Units'],
      shift: ['Shift', 'Shifts'],
      open_shift: ['Vacant shift', 'Vacant shifts'],
      clock_in: ['Sign in', 'Sign in'],
      clock_out: ['Sign out', 'Sign out'],
      coverage: ['Staffing', 'Staffing'],
    },
    security: {
      worker: ['Officer', 'Officers'],
      manager: ['Supervisor', 'Supervisors'],
      site: ['Site', 'Sites'],
      shift: ['Duty', 'Duties'],
      open_shift: ['Uncovered duty', 'Uncovered duties'],
      clock_in: ['Book on', 'Book on'],
      clock_out: ['Book off', 'Book off'],
      coverage: ['Post coverage', 'Post coverage'],
    },
  };
  const everyPreset = {
    company: ['Company', 'Companies'],
    client: ['Client', 'Clients'],
    position: ['Position', 'Positions'],
    schedule: ['Schedule', 'Schedules'],
    availability: ['Availability', 'Availability'],
    time_off: ['Time off', 'Time off'],
    contract: ['Contract', 'Contracts'],
  };

  it.each(['general', 'care', 'security'] as const)(
    'R0-23.AC8 the %s preset matches PRD Appendix B and can be saved',
    (preset) => {
      const values = Object.fromEntries(
        Object.entries(labelPresets[preset]).map(([term, forms]) => [
          term,
          [forms.singular, forms.plural],
        ]),
      );
      expect(values).toEqual({ ...everyPreset, ...expected[preset] });
      expect(refusals(labelPresets[preset])).toEqual([]);
    },
  );
});
