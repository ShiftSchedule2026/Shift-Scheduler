import { z } from 'zod';
import { idSchema } from './common.js';

const personalWord = /name|email|phone|address|reason|note/;

/**
 * Whether a field is named like personal data. No product event (R0-28.AC3) and no background
 * job's payload (R0-20.AC7) has one.
 */
export const isPersonalField = (field: string): boolean =>
  field.split(/(?=[A-Z])|[_-]/).some((word) => personalWord.test(word.toLowerCase()));

const looksLikeEmail = (value: string) => /[^\s@]@[^\s@]/.test(value);
/** Seven digits or more, once the spaces and signs people write in a phone number are gone. */
const looksLikePhone = (value: string) => /\d{7}/.test(value.replace(/[ ()./-]/g, ''));

/**
 * The properties of one event: flat, with no other field accepted. Refuses fields named like
 * personal data when the event is defined, and values that look like it when the event is sent.
 */
export function eventProperties<
  Shape extends Record<string, z.ZodType<string | number | boolean | null>>,
>(shape: Shape) {
  for (const field of Object.keys(shape)) {
    if (isPersonalField(field)) {
      throw new Error(`Event property "${field}" is named like personal data.`);
    }
  }
  return z.strictObject(shape).superRefine((properties, context) => {
    for (const [field, value] of Object.entries(properties)) {
      if (typeof value !== 'string' || idSchema.safeParse(value).success) continue;
      if (looksLikeEmail(value) || looksLikePhone(value)) {
        context.addIssue({ code: 'custom', path: [field], message: 'Looks like personal data' });
      }
    }
  });
}

/** Nearly two years in minutes. Also keeps a phone number out of a number field. */
const count = z.int().max(999_999);

/**
 * Every product event, one for each success metric in PRD 1, with what the metric needs and
 * nothing more. The ticket that owns a metric fires its event.
 */
export const events = {
  /**
   * PRD 1, "Median time from a shift opening to cover confirmed": the median of `minutesToCover`,
   * the minutes from the shift opening to its cover being confirmed.
   */
  shift_covered: eventProperties({ minutesToCover: count.min(0) }),
  /**
   * PRD 1, "Open shifts filled before their start time": the share with `filledBeforeStart` true.
   * Sent once for each open shift, when it is filled or when it starts unfilled.
   */
  open_shift_ended: eventProperties({ filledBeforeStart: z.boolean() }),
  /**
   * PRD 1, "Schedules published at least 14 days ahead": the share of sites with `daysAhead` 14 or
   * more, the days from publishing to the first day published. Negative for a day already past.
   */
  schedule_published: eventProperties({ siteId: idSchema, daysAhead: count.min(-999_999) }),
  /**
   * PRD 1, "Shifts with a clock-in": the share with `clockedIn` true. Sent once for each person's
   * shift, after it ends.
   */
  shift_worked: eventProperties({ clockedIn: z.boolean() }),
  /**
   * PRD 1, "New company live without platform help": the share with `workingDaysToLive` 1 or less
   * and `platformHelped` false. The days run from sign-up to the first schedule published.
   */
  company_went_live: eventProperties({
    workingDaysToLive: count.min(0),
    platformHelped: z.boolean(),
  }),
  /**
   * PRD 1, "Monthly company churn": the share with `cancelled` true. Sent at the end of each month
   * for each company that was paying when it began.
   */
  company_month_ended: eventProperties({ cancelled: z.boolean() }),
};

export type EventName = keyof typeof events;
export type EventProperties<Name extends EventName> = z.infer<(typeof events)[Name]>;

/** Who an event is about, as ids only. A background job has no person. */
export const eventPersonSchema = z.strictObject({
  companyId: idSchema,
  personId: idSchema.nullable(),
});
export type EventPerson = z.infer<typeof eventPersonSchema>;
