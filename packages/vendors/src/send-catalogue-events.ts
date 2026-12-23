import type { EventPerson } from '@app/contracts';
import { livePostHog } from './posthog.js';

type Env = Readonly<Record<string, string | undefined>>;

// Made-up ids until the seed data exists (R0-08).
const companyId = '00000000-0000-4000-8000-00000000c001';
const manager: EventPerson = { companyId, personId: '00000000-0000-4000-8000-00000000a001' };
const job: EventPerson = { companyId, personId: null };

/** Sends every catalogue event once from staging, to check that PostHog gets them (R0-28.AC2). */
export async function sendCatalogueEvents(env: Env, host?: string): Promise<void> {
  if (env['RAILWAY_ENVIRONMENT_NAME'] !== 'staging') {
    throw new Error('This script runs on staging only: railway run --environment staging …');
  }
  const key = env['POSTHOG_KEY'];
  if (!key) throw new Error('POSTHOG_KEY is not set.');

  const { track, flush } = livePostHog({ key, ...(host === undefined ? {} : { host }) });
  track('shift_covered', manager, { minutesToCover: 42 });
  track('open_shift_ended', job, { filledBeforeStart: true });
  track('schedule_published', manager, {
    siteId: '00000000-0000-4000-8000-00000000b001',
    daysAhead: 14,
  });
  track('shift_worked', job, { clockedIn: true });
  track('company_went_live', manager, { workingDaysToLive: 1, platformHelped: false });
  track('company_month_ended', job, { cancelled: false });
  await flush();
}

if (import.meta.main) {
  await sendCatalogueEvents(process.env);
  process.stdout.write('Sent. Look for the six events under Activity in PostHog.\n');
}
