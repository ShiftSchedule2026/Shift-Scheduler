import { describe, expect, it } from 'vitest';
import { formatter } from './format';

// The night the clocks go forward in Dublin: 01:00 becomes 02:00 on 28 March 2027.
const before = Date.UTC(2027, 2, 28, 0, 30);
const after = Date.UTC(2027, 2, 28, 1, 30);
const evening = Date.UTC(2027, 2, 27, 18, 5);
const zone = 'Europe/Dublin';
const plain = (text: string) => text.replace(/[\u00a0\u202f]/g, ' ');

describe('R0-18 formats', () => {
  it('R0-18.AC8 the same moment and number read as each person’s region writes them', () => {
    const british = formatter('en-GB', zone);
    const american = formatter('en-US', zone);
    expect(british.time(evening)).toBe('18:05');
    expect(plain(american.time(evening))).toBe('6:05 PM');
    expect(plain(british.date(evening))).toBe('Sat 27 Mar');
    expect(plain(american.date(evening))).toBe('Sat, Mar 27');
    expect(british.number(1204.5)).toBe('1,204.5');
    expect(formatter('de-DE', zone).number(1204.5)).toBe('1.204,5');
  });

  it('R0-18.AC8 keeps English words, the only language there is, in another region’s format', () => {
    expect(formatter('de-DE', zone).locale).toBe('en-DE');
    expect(formatter('de', zone).locale).toBe('en-DE');
    expect(plain(formatter('de-DE', zone).date(evening))).toMatch(/Sat.*27.*Mar/);
    // A language setting that isn't one, or a region no browser knows in English.
    expect(formatter('C.UTF-8', zone).locale).toBe('en-GB');
    expect(formatter('', zone).locale).toBe('en-GB');
  });

  it('R0-18.AC8 shows the real clock on both sides of a daylight saving change', () => {
    const { time } = formatter('en-GB', zone);
    expect([time(before), time(after)]).toEqual(['00:30', '02:30']);
  });

  it('R0-18.AC8 gives the 12 or 24-hour clock that the time module takes', () => {
    expect(formatter('en-US').hourCycle).toBe('12h');
    expect(formatter('en-IE').hourCycle).toBe('24h');
  });

  it('R0-18.AC8 a wait is in whole minutes, rounded up, then whole hours', () => {
    const { wait } = formatter('en-GB', zone);
    expect(
      [1, 60, 61, 720, 3540, 3600, 5000].map((seconds) => plain(wait(seconds * 1000))),
    ).toEqual([
      'in 1 minute',
      'in 1 minute',
      'in 2 minutes',
      'in 12 minutes',
      'in 59 minutes',
      'in 1 hour',
      'in 2 hours',
    ]);
  });

  it('R0-18.AC8 a number stays with its unit, and a date on one line', () => {
    const { date, wait } = formatter('en-GB', zone);
    expect(date(evening)).not.toContain(' ');
    expect(wait(720_000)).toBe('in 12\u00a0minutes');
  });
});
