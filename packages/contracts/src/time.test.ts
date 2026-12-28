import { describe, expect, it, vi } from 'vitest';
import { frozenNow } from './test-setup.js';
import {
  dayOf,
  endOfDay,
  endsOnOrBefore,
  formatDateTime,
  formatRange,
  formatTime,
  localToInstant,
  minutesBetween,
  startOfDay,
  Temporal,
  TimeError,
  weekContaining,
  type Instant,
  type LocalTimeResolution,
} from './time.js';

// Seed zones (TESTING.md): Harbour Guard Security is in Dublin, Meadowbrook Care in London.
const dublin = 'Europe/Dublin';
const london = 'Europe/London';
const newYork = 'America/New_York';

/** A local time that is known to exist exactly once; fails the test otherwise. */
function exact(date: string, time: string, zone: string): Instant {
  const result = localToInstant(date, time, zone);
  if (result.kind !== 'exact') throw new Error(`${date} ${time} ${zone} is ${result.kind}`);
  return result.instant;
}

function shiftMinutes(zone: string, start: [string, string], end: [string, string]): number {
  return minutesBetween(exact(...start, zone), exact(...end, zone));
}

function refusal(date: string, time: string, zone: string): unknown {
  try {
    localToInstant(date, time, zone);
  } catch (error) {
    return error;
  }
  return undefined;
}

describe('R0-24 time zone and duration utilities', () => {
  it('R0-24.AC1 Dublin spring-forward night 22:00 to 06:00 is 420 minutes', () => {
    expect(shiftMinutes(dublin, ['2027-03-27', '22:00'], ['2027-03-28', '06:00'])).toBe(420);
  });

  it('R0-24.AC2 Dublin fall-back night 22:00 to 06:00 is 540 minutes', () => {
    expect(shiftMinutes(dublin, ['2027-10-30', '22:00'], ['2027-10-31', '06:00'])).toBe(540);
  });

  it.each([dublin, london])(
    'R0-24.AC3 refuses 01:30 on 28 March 2027 in %s with a typed error',
    (zone) => {
      const error = refusal('2027-03-28', '01:30', zone);
      expect(error).toBeInstanceOf(TimeError);
      expect(error).toMatchObject({
        code: 'local_time_does_not_exist',
        date: '2027-03-28',
        time: '01:30',
        zone,
      });
    },
  );

  it.each([dublin, london])(
    'R0-24.AC4 returns both instants for 01:30 on 31 October 2027 in %s, earlier and later',
    (zone) => {
      const result: LocalTimeResolution = localToInstant('2027-10-31', '01:30', zone);
      expect(result.kind).toBe('ambiguous');
      if (result.kind !== 'ambiguous') return;
      // 01:30 summer time (UTC+1), then 01:30 winter time (UTC+0) an hour later.
      expect(result.earlier.toString()).toBe('2027-10-31T00:30:00Z');
      expect(result.later.toString()).toBe('2027-10-31T01:30:00Z');
      expect(minutesBetween(result.earlier, result.later)).toBe(60);
    },
  );

  it('R0-24.AC4 resolves an ordinary local time to exactly one instant', () => {
    const result = localToInstant('2027-01-12', '18:00', dublin);
    expect(result).toEqual({ kind: 'exact', instant: Temporal.Instant.from('2027-01-12T18:00Z') });
  });

  it('R0-24.AC3 refuses an unknown zone and a malformed date or time with typed errors', () => {
    expect(refusal('2027-01-12', '18:00', 'Europe/Atlantis')).toMatchObject({
      code: 'unknown_time_zone',
    });
    expect(refusal('2027-02-30', '18:00', dublin)).toMatchObject({
      code: 'invalid_local_date_time',
    });
    expect(refusal('2027-01-12', '25:00', dublin)).toMatchObject({
      code: 'invalid_local_date_time',
    });
  });

  it('R0-24.AC5 New York nights across 14 March and 7 November 2027 are 7 and 9 hours', () => {
    expect(shiftMinutes(newYork, ['2027-03-13', '22:00'], ['2027-03-14', '06:00'])).toBe(7 * 60);
    expect(shiftMinutes(newYork, ['2027-11-06', '22:00'], ['2027-11-07', '06:00'])).toBe(9 * 60);
  });

  it('R0-24.AC6 a 22:00 to 06:00 shift on an ordinary night belongs to its start date', () => {
    for (const zone of [dublin, london, newYork, 'Pacific/Chatham']) {
      const start = exact('2027-01-12', '22:00', zone);
      const end = exact('2027-01-13', '06:00', zone);
      expect(dayOf(start, zone).toString(), zone).toBe('2027-01-12');
      expect(dayOf(end, zone).toString(), zone).toBe('2027-01-13');
      expect(minutesBetween(start, end), zone).toBe(480);
    }
    // 22:00 in New York is already the next day in UTC; the site's day still wins.
    expect(exact('2027-01-12', '22:00', newYork).toString()).toBe('2027-01-13T03:00:00Z');
  });

  it('R0-24.AC6 start and end of a day are midnights in the site zone', () => {
    expect(startOfDay('2027-03-28', dublin).toString()).toBe('2027-03-28T00:00:00Z');
    expect(endOfDay('2027-03-28', dublin).toString()).toBe('2027-03-28T23:00:00Z');
    expect(minutesBetween(startOfDay('2027-03-28', dublin), endOfDay('2027-03-28', dublin))).toBe(
      23 * 60,
    );
  });

  it('R0-24.AC7 formats a New York instant in New York time with EST or EDT, never the viewer zone', () => {
    const viewerZone = process.env.TZ;
    // A Dublin manager's machine: the result must not move.
    process.env.TZ = dublin;
    try {
      const winter = exact('2027-02-09', '18:00', newYork);
      const winterEnd = exact('2027-02-10', '06:00', newYork);
      const summer = exact('2027-07-13', '18:00', newYork);

      expect(formatTime(winter, newYork, '24h')).toBe('18:00 EST');
      expect(formatDateTime(winter, newYork, '24h')).toBe('Tue 9 Feb, 18:00 EST');
      expect(formatDateTime(summer, newYork, '24h')).toBe('Tue 13 Jul, 18:00 EDT');
      expect(formatRange(winter, winterEnd, newYork, '24h')).toBe('Tue 9 Feb, 18:00-06:00 EST');
      expect(formatDateTime(winter, newYork, '12h')).toBe('Tue 9 Feb, 6:00 pm EST');
      expect(formatRange(winter, winterEnd, newYork, '12h')).toBe('Tue 9 Feb, 6:00 pm-6:00 am EST');
    } finally {
      process.env.TZ = viewerZone;
    }
  });

  it('R0-24.AC7 uses the local abbreviation for the seed zones and shows a change mid-shift', () => {
    const dublinNight = exact('2027-02-09', '18:00', dublin);
    expect(formatRange(dublinNight, exact('2027-02-10', '06:00', dublin), dublin, '24h')).toBe(
      'Tue 9 Feb, 18:00-06:00 GMT',
    );
    expect(formatDateTime(exact('2027-07-13', '18:00', dublin), dublin, '24h')).toBe(
      'Tue 13 Jul, 18:00 IST',
    );
    expect(formatDateTime(exact('2027-07-13', '18:00', london), london, '24h')).toBe(
      'Tue 13 Jul, 18:00 BST',
    );
    expect(
      formatRange(
        exact('2027-03-27', '22:00', dublin),
        exact('2027-03-28', '06:00', dublin),
        dublin,
        '24h',
      ),
    ).toBe('Sat 27 Mar, 22:00 GMT-06:00 IST');
  });

  it('R0-24.AC7 says GMT in winter in a browser that writes it as "GMT+0"', () => {
    // Chromium 161 does. This Node doesn't, so the browser's answer is put in its place.
    class BrowserFormat extends Intl.DateTimeFormat {
      override formatToParts(date?: Date | number): Intl.DateTimeFormatPart[] {
        return super
          .formatToParts(date)
          .map((part) =>
            part.type === 'timeZoneName' && part.value === 'GMT'
              ? { ...part, value: 'GMT+0' }
              : part,
          );
      }
    }
    vi.stubGlobal('Intl', Object.create(Intl, { DateTimeFormat: { value: BrowserFormat } }));
    try {
      expect(formatTime(exact('2027-02-09', '18:00', london), london, '24h')).toBe('18:00 GMT');
      // Across the change: winter's name at the start, summer's at the end.
      expect(
        formatRange(
          exact('2027-03-27', '22:00', dublin),
          exact('2027-03-28', '06:00', dublin),
          dublin,
          '24h',
        ),
      ).toBe('Sat 27 Mar, 22:00 GMT-06:00 IST');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('R0-24.AC8 a Sunday company week containing Wednesday 17 March 2027 runs 14 to 21 March', () => {
    const week = weekContaining('2027-03-17', 'sunday', dublin);
    expect(week.start.toString()).toBe(startOfDay('2027-03-14', dublin).toString());
    expect(week.end.toString()).toBe(startOfDay('2027-03-21', dublin).toString());
    expect(week.start.toString()).toBe('2027-03-14T00:00:00Z');
    expect(week.end.toString()).toBe('2027-03-21T00:00:00Z');
  });

  it('R0-24.AC8 a Monday company week containing Wednesday 17 March 2027 runs 15 to 22 March', () => {
    const week = weekContaining('2027-03-17', 'monday', dublin);
    expect(week.start.toString()).toBe('2027-03-15T00:00:00Z');
    expect(week.end.toString()).toBe('2027-03-22T00:00:00Z');
  });

  it('R0-24.AC8 week bounds are midnights in the site zone, also across a clock change', () => {
    const week = weekContaining('2027-03-17', 'sunday', newYork);
    expect(week.start.toString()).toBe('2027-03-14T05:00:00Z');
    expect(week.end.toString()).toBe('2027-03-21T04:00:00Z');
    expect(minutesBetween(week.start, week.end)).toBe(7 * 24 * 60 - 60);
    // The start day itself, and the last day of the week, both belong to that week.
    expect(weekContaining('2027-03-14', 'sunday', newYork)).toEqual(week);
    expect(weekContaining('2027-03-20', 'sunday', newYork)).toEqual(week);
  });

  it('R0-24.AC9 a licence expiring 31 March 2027 covers the Dublin night ending that morning only', () => {
    const coveredEnd = exact('2027-03-31', '06:00', dublin);
    const nightLaterEnd = exact('2027-04-01', '06:00', dublin);
    expect(endsOnOrBefore(coveredEnd, '2027-03-31', dublin)).toBe(true);
    expect(endsOnOrBefore(nightLaterEnd, '2027-03-31', dublin)).toBe(false);
    // Ending exactly at midnight is still on the expiry date.
    expect(endsOnOrBefore(exact('2027-04-01', '00:00', dublin), '2027-03-31', dublin)).toBe(true);
    expect(endsOnOrBefore(exact('2027-04-01', '00:01', dublin), '2027-03-31', dublin)).toBe(false);
  });

  it('R0-24.AC10 runs in the machine zone its project names, with a frozen clock', () => {
    expect(['UTC', 'Pacific/Chatham']).toContain(process.env.TZ);
    // eslint-disable-next-line no-restricted-syntax -- this check is about the machine zone itself
    expect(new Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(process.env.TZ);
    expect(Date.now()).toBe(frozenNow.getTime());
  });

  it('R0-24.AC11 durations are whole minutes, also for instants that are not on a minute', () => {
    const start = Temporal.Instant.from('2027-01-12T18:00:00Z');
    const cases: [string, number][] = [
      ['2027-01-12T18:00:59.999Z', 0],
      ['2027-01-12T18:01:30Z', 1],
      ['2027-01-13T02:15:45.5Z', 495],
      ['2027-01-12T17:58:30Z', -1],
    ];
    for (const [end, minutes] of cases) {
      const result = minutesBetween(start, Temporal.Instant.from(end));
      expect(Number.isInteger(result), end).toBe(true);
      expect(Object.is(result, -0), end).toBe(false);
      expect(result, end).toBe(minutes);
    }
  });
});
