import { expect, it } from 'vitest';
import { formatDay } from './time.js';

it('writes a calendar day, whatever zone the machine is in', () => {
  expect(formatDay('2027-02-09')).toBe('Tue 9 Feb');
  // The days Dublin's clocks change.
  expect(formatDay('2027-03-28')).toBe('Sun 28 Mar');
  expect(formatDay('2027-10-31')).toBe('Sun 31 Oct');
  expect(formatDay('2027-02-08', { weekday: false })).toBe('8 Feb');
});
