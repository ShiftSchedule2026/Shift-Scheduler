import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeBrowserEvents, onlyCatalogueProperties, startAnalytics, track } from './browser.js';

const who = {
  companyId: '7b0c1a52-6a4e-4a0e-9b53-0d6f2a4c8e11',
  personId: 'c4e8a1f0-3d2b-4f6a-b7c9-8e5d1a0f2b34',
};

afterEach(() => {
  fakeBrowserEvents.length = 0;
});

describe('R0-28 analytics in the browser', () => {
  it('R0-28.AC7 with no key, events stay in memory and no network call is made', async () => {
    const fetched = vi.spyOn(globalThis, 'fetch');
    const stop = startAnalytics({ key: undefined, who });
    track('shift_worked', { clockedIn: true });
    await vi.waitFor(() => {
      expect(fakeBrowserEvents).toEqual([
        { event: 'shift_worked', ...who, properties: { clockedIn: true } },
      ]);
    });
    expect(fetched).not.toHaveBeenCalled();
    stop();
  });

  it('R0-28.AC6 sends nothing before analytics starts or after it stops', async () => {
    track('shift_worked', { clockedIn: true });
    startAnalytics({ key: undefined, who })();
    track('shift_worked', { clockedIn: true });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(fakeBrowserEvents).toEqual([]);
  });

  it('R0-28.AC6 only catalogue events leave the browser, with nothing PostHog adds about the page', () => {
    const uuid = 'e1';
    expect(onlyCatalogueProperties({ uuid, event: '$autocapture', properties: {} })).toBeNull();
    expect(onlyCatalogueProperties({ uuid, event: '$snapshot', properties: {} })).toBeNull();
    expect(
      onlyCatalogueProperties({
        uuid,
        event: 'shift_worked',
        properties: {
          ...who,
          clockedIn: true,
          token: 'phc_example',
          distinct_id: who.personId,
          $current_url: 'https://app.example.com/people?search=Niamh',
          $referrer: 'https://app.example.com/',
          title: 'Niamh Kelly',
        },
        $set_once: { $initial_current_url: 'https://app.example.com/people?search=Niamh' },
      }),
    ).toEqual({
      uuid,
      event: 'shift_worked',
      properties: { ...who, clockedIn: true, token: 'phc_example', distinct_id: who.personId },
    });
  });
});
