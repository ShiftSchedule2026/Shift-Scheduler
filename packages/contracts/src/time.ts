/**
 * The one time module (R0-24). Every feature on the API, web and mobile does its
 * time maths here, so the rules in PRD 18.5 live in one place:
 * - moments are UTC instants; a site's IANA zone turns them into local dates and times;
 * - durations come from instants, in whole minutes (NFR-TIME-02, NFR-INT-05);
 * - a local time that does not exist is refused, one that happens twice returns
 *   both instants (NFR-TIME-03);
 * - display is always in the site's zone with its abbreviation (NFR-TIME-01).
 *
 * Nothing here reads the machine's own time zone or clock.
 */
import { Temporal } from 'temporal-polyfill';

export { Temporal };

/** A moment in time, independent of any zone. */
export type Instant = Temporal.Instant;
/** A calendar day, with no zone. */
export type PlainDate = Temporal.PlainDate;
/** A calendar day as a `Temporal.PlainDate` or an ISO string, `2027-03-28`. */
export type DayInput = PlainDate | string;
/** An IANA time zone, such as `Europe/Dublin`. */
export type TimeZoneId = string;

export const weekStartDays = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
] as const;
/** The first day of a company's week, from its settings. */
export type WeekStartDay = (typeof weekStartDays)[number];

/** The recipient's clock setting (NOTIFICATIONS.md rule 3). */
export type HourCycle = '12h' | '24h';

export const timeErrorCodes = [
  'local_time_does_not_exist',
  'unknown_time_zone',
  'invalid_local_date_time',
] as const;
/** Stable codes a form switches on to pick its message from the resource files. */
export type TimeErrorCode = (typeof timeErrorCodes)[number];

/** A local date and time that cannot be turned into an instant. */
export class TimeError extends Error {
  override readonly name = 'TimeError';

  constructor(
    readonly code: TimeErrorCode,
    readonly date: string,
    readonly time: string,
    readonly zone: TimeZoneId,
  ) {
    super(`${code}: ${date} ${time} ${zone}`);
  }
}

/**
 * A local time that exists once (`exact`) or twice (`ambiguous`, when the clocks go
 * back). For `ambiguous` the form asks which is meant: `earlier` is the first time
 * the clock shows it, `later` the second.
 */
export type LocalTimeResolution =
  { kind: 'exact'; instant: Instant } | { kind: 'ambiguous'; earlier: Instant; later: Instant };

const localDatePattern = /^\d{4}-\d{2}-\d{2}$/;
const localTimePattern = /^\d{2}:\d{2}$/;

function checkZone(zone: TimeZoneId, date: string, time: string): void {
  try {
    Temporal.Instant.fromEpochMilliseconds(0).toZonedDateTimeISO(zone);
  } catch {
    throw new TimeError('unknown_time_zone', date, time, zone);
  }
}

function toPlainDate(day: DayInput): PlainDate {
  return typeof day === 'string' ? Temporal.PlainDate.from(day, { overflow: 'reject' }) : day;
}

/**
 * Turns a date (`2027-03-28`) and a wall-clock time (`01:30`) at a site's zone into
 * an instant. Throws a `TimeError` for a time that does not exist, an unknown zone,
 * or a malformed date or time.
 */
export function localToInstant(date: string, time: string, zone: TimeZoneId): LocalTimeResolution {
  checkZone(zone, date, time);
  if (!localDatePattern.test(date) || !localTimePattern.test(time)) {
    throw new TimeError('invalid_local_date_time', date, time, zone);
  }
  let local: Temporal.PlainDateTime;
  try {
    local = Temporal.PlainDateTime.from(`${date}T${time}`, { overflow: 'reject' });
  } catch {
    throw new TimeError('invalid_local_date_time', date, time, zone);
  }

  const earlier = local.toZonedDateTime(zone, { disambiguation: 'earlier' });
  const later = local.toZonedDateTime(zone, { disambiguation: 'later' });
  // In a spring-forward gap neither candidate shows the time that was asked for.
  if (!earlier.toPlainDateTime().equals(local)) {
    throw new TimeError('local_time_does_not_exist', date, time, zone);
  }
  if (earlier.epochNanoseconds === later.epochNanoseconds) {
    return { kind: 'exact', instant: earlier.toInstant() };
  }
  return { kind: 'ambiguous', earlier: earlier.toInstant(), later: later.toInstant() };
}

/**
 * Whole minutes from `start` to `end`, cut toward zero; negative when `end` is
 * earlier. Always an integer: never hours, never a fraction (NFR-INT-05).
 */
export function minutesBetween(start: Instant, end: Instant): number {
  const minutes = start.until(end, {
    largestUnit: 'minute',
    smallestUnit: 'minute',
    roundingMode: 'trunc',
  }).minutes;
  return minutes === 0 ? 0 : minutes;
}

/** The calendar day an instant falls on in a zone. A shift belongs to the day of its start. */
export function dayOf(instant: Instant, zone: TimeZoneId): PlainDate {
  return instant.toZonedDateTimeISO(zone).toPlainDate();
}

/** The first instant of a day in a zone (usually midnight; the first valid time if not). */
export function startOfDay(day: DayInput, zone: TimeZoneId): Instant {
  return toPlainDate(day).toZonedDateTime({ timeZone: zone }).toInstant();
}

/** The end of a day in a zone: the start of the next day, exclusive. */
export function endOfDay(day: DayInput, zone: TimeZoneId): Instant {
  return startOfDay(toPlainDate(day).add({ days: 1 }), zone);
}

/**
 * The company week containing a day, as `[start, end)` instants in the site's zone.
 * `weekStart` comes from the company's settings.
 */
export function weekContaining(
  day: DayInput,
  weekStart: WeekStartDay,
  zone: TimeZoneId,
): { start: Instant; end: Instant } {
  const date = toPlainDate(day);
  // ISO day numbers: Monday 1 to Sunday 7.
  const startDayNumber = weekStartDays.indexOf(weekStart) + 1;
  const daysIntoWeek = (date.dayOfWeek - startDayNumber + 7) % 7;
  const first = date.subtract({ days: daysIntoWeek });
  return { start: startOfDay(first, zone), end: startOfDay(first.add({ days: 7 }), zone) };
}

/**
 * True when `end` is on or before the end of `day` in the site's zone: a licence
 * expiring on `day` still covers a shift that ends that day, not one that ends later.
 */
export function endsOnOrBefore(end: Instant, day: DayInput, zone: TimeZoneId): boolean {
  return Temporal.Instant.compare(end, endOfDay(day, zone)) <= 0;
}

// Display. Day and month names come from Intl, not from typed-in words.
const displayLocale = 'en-GB';
// CLDR has a zone's short name (EST, BST, IST, CET) only in some English locales;
// the first one that names it wins, otherwise the GMT offset is shown.
const abbreviationLocales = ['en-US', 'en-GB', 'en-IE', 'en-AU', 'en-CA', 'en-NZ'] as const;
const gmtOffset = /^(GMT|UTC)[+\-−]/;
// Newer browsers write "GMT+0" for London and Dublin in winter, where the name is "GMT".
const zeroOffset = /^(GMT|UTC)[+\-−]0$/;

function zoneAbbreviation(instant: Instant, zone: TimeZoneId): string {
  let fallback = '';
  for (const locale of abbreviationLocales) {
    const name = new Intl.DateTimeFormat(locale, { timeZone: zone, timeZoneName: 'short' })
      .formatToParts(instant.epochMilliseconds)
      .find((part) => part.type === 'timeZoneName')
      ?.value.replace(zeroOffset, '$1');
    if (name === undefined) continue;
    if (!gmtOffset.test(name)) return name;
    fallback ||= name;
  }
  return fallback;
}

function clockTime(instant: Instant, zone: TimeZoneId, hourCycle: HourCycle): string {
  return new Intl.DateTimeFormat(displayLocale, {
    timeZone: zone,
    hour: hourCycle === '24h' ? '2-digit' : 'numeric',
    minute: '2-digit',
    hourCycle: hourCycle === '24h' ? 'h23' : 'h12',
  }).format(instant.epochMilliseconds);
}

function dayLabel(instant: Instant, zone: TimeZoneId): string {
  const parts = new Intl.DateTimeFormat(displayLocale, {
    timeZone: zone,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).formatToParts(instant.epochMilliseconds);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((each) => each.type === type)?.value ?? '';
  return `${part('weekday')} ${part('day')} ${part('month')}`;
}

/** `Tue 9 Feb`: a calendar day (`{date}`, `{range}`), or `9 Feb` without its weekday (`{period}`). */
export function formatDay(day: DayInput, { weekday = true } = {}): string {
  const label = dayLabel(startOfDay(day, 'UTC'), 'UTC');
  return weekday ? label : label.slice(label.indexOf(' ') + 1);
}

/** `18:00 GMT`: a time in the site's zone with its abbreviation (`{time}`). */
export function formatTime(instant: Instant, zone: TimeZoneId, hourCycle: HourCycle): string {
  return `${clockTime(instant, zone, hourCycle)} ${zoneAbbreviation(instant, zone)}`;
}

/** `Mon 8 Feb, 17:00 GMT`: a day and time in the site's zone (`{deadline}`). */
export function formatDateTime(instant: Instant, zone: TimeZoneId, hourCycle: HourCycle): string {
  return `${dayLabel(instant, zone)}, ${formatTime(instant, zone, hourCycle)}`;
}

/**
 * `Tue 9 Feb, 18:00-06:00 GMT`: a shift in the site's zone, dated by its start
 * (`{when}`). When the clocks change during it, each end shows its own abbreviation.
 */
export function formatRange(
  start: Instant,
  end: Instant,
  zone: TimeZoneId,
  hourCycle: HourCycle,
): string {
  const startZone = zoneAbbreviation(start, zone);
  const endZone = zoneAbbreviation(end, zone);
  const from = clockTime(start, zone, hourCycle);
  const to = clockTime(end, zone, hourCycle);
  const range =
    startZone === endZone ? `${from}-${to} ${endZone}` : `${from} ${startZone}-${to} ${endZone}`;
  return `${dayLabel(start, zone)}, ${range}`;
}
