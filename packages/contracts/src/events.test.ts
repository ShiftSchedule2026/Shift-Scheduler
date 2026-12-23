import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { eventPersonSchema, eventProperties, events } from './index.js';

const siteId = '7b0c1a52-6a4e-4a0e-9b53-0d6f2a4c8e11';

describe('R0-28 event catalogue', () => {
  // The metrics as PRD 1 words them.
  it.each([
    ['shift_covered', 'minutesToCover', 'Median time from a shift opening to cover confirmed'],
    ['open_shift_ended', 'filledBeforeStart', 'Open shifts filled before their start time'],
    ['schedule_published', 'daysAhead', 'Schedules published at least 14 days ahead'],
    ['shift_worked', 'clockedIn', 'Shifts with a clock-in'],
    ['company_went_live', 'workingDaysToLive', 'New company live without platform help'],
    ['company_month_ended', 'cancelled', 'Monthly company churn'],
  ])('R0-28.AC1 %s measures its metric from %s', (event, property, metric) => {
    const source = readFileSync(new URL('./events.ts', import.meta.url), 'utf8');
    const comment = source
      .split(`\n  ${event}: `)[0]
      ?.split('/**')
      .at(-1)
      ?.replace(/\s+\*?\s*/g, ' ');
    expect(comment).toContain(metric);
    expect(comment).toContain(`\`${property}\``);
    expect(Object.keys(events[event as keyof typeof events].shape)).toContain(property);
  });

  it('R0-28.AC1 has one event for each metric and no other', () => {
    expect(Object.keys(events)).toHaveLength(6);
  });

  const personal = [
    'name',
    'workerName',
    'username',
    'email',
    'contact_email',
    'phone',
    'phoneNumber',
    'address',
    'siteAddress',
    'reason',
    'absenceReason',
    'note',
    'notes',
  ];

  it.each(personal)('R0-28.AC3 no event can be defined with a field called %s', (field) => {
    expect(() => eventProperties({ [field]: z.boolean() })).toThrow(field);
  });

  it.each(personal)('R0-28.AC3 no event accepts a field called %s', (field) => {
    const sent = { siteId, daysAhead: 14, [field]: true };
    expect(events.schedule_published.safeParse(sent).success).toBe(false);
  });

  it('R0-28.AC3 allows fields that only look alike', () => {
    expect(() => eventProperties({ notEnded: z.boolean(), minutes: z.int() })).not.toThrow();
  });

  it.each([
    'niamh.kelly@example.com',
    'Niamh Kelly <niamh@example.com>',
    '+353 1 555 0100',
    '(020) 7946 0018',
    '02079460018',
    'call 087-123-4567',
  ])('R0-28.AC3 refuses the value %s', (value) => {
    const result = eventProperties({ kind: z.string() }).safeParse({ kind: value });
    expect(result.success).toBe(false);
    // The refusal is logged, so it can't repeat the value.
    expect(result.error?.message).not.toContain(value);
  });

  it('R0-28.AC3 refuses a phone number sent as a number', () => {
    expect(events.shift_covered.safeParse({ minutesToCover: 353871234567 }).success).toBe(false);
  });

  it.each([siteId, '12345678-1234-4123-8123-123456789012', 'security', '14'])(
    'R0-28.AC3 accepts the value %s',
    (value) => {
      expect(eventProperties({ kind: z.string() }).safeParse({ kind: value }).success).toBe(true);
    },
  );

  it('R0-28.AC3 takes ids for the company and person, and nothing else about them', () => {
    const who = { companyId: siteId, personId: null };
    expect(eventPersonSchema.safeParse(who).success).toBe(true);
    expect(eventPersonSchema.safeParse({ ...who, personId: 'niamh@example.com' }).success).toBe(
      false,
    );
    expect(eventPersonSchema.safeParse({ ...who, name: 'Niamh Kelly' }).success).toBe(false);
  });
});
