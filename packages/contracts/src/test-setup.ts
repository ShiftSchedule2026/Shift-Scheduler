import { afterEach, beforeEach, vi } from 'vitest';

/** The frozen "now" for every contracts test, so no result depends on the day it runs. */
export const frozenNow = new Date('2027-01-11T09:00:00Z');

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(frozenNow);
});

afterEach(() => {
  vi.useRealTimers();
});
