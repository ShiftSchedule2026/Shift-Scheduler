import { createFakePostHog, livePostHog } from './posthog.js';

export type { FakePostHog, Flags, Track } from './posthog.js';

/** What `track` and `flags` use while POSTHOG_KEY is not set, or VENDOR_MODE is `fake`. */
export const fakePostHog = createFakePostHog();

const { POSTHOG_KEY: key, VENDOR_MODE: mode } = process.env;

export const { track, flags } = key && mode !== 'fake' ? livePostHog({ key }) : fakePostHog;
