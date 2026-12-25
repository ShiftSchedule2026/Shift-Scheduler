import { createFakePasswordCheck, livePasswordCheck } from './breached-passwords.js';
import { createFakePostHog, livePostHog } from './posthog.js';

export type { IsBreachedPassword } from './breached-passwords.js';
export type { FakePostHog, Flags, Track } from './posthog.js';
export {
  type Alert,
  type ErrorContext,
  type RaiseAlert,
  type TrackError,
  deployment,
  fakeMonitoring,
  flushMonitoring,
  raiseAlert,
  trackError,
} from './monitoring.js';

/** What `track` and `flags` use while POSTHOG_KEY is not set, or VENDOR_MODE is `fake`. */
export const fakePostHog = createFakePostHog();

const { POSTHOG_KEY: key, VENDOR_MODE: mode } = process.env;

export const { track, flags } = key && mode !== 'fake' ? livePostHog({ key }) : fakePostHog;

/** Live unless VENDOR_MODE is `fake`: the service is free and has no key. */
export const isBreachedPassword = mode === 'fake' ? createFakePasswordCheck() : livePasswordCheck();
