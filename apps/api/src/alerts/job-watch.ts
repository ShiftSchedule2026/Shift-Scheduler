import type { JobCounts } from '@app/db';
import { raiseAlert } from '@app/vendors';
import { thresholds } from './thresholds.js';

const waitingLimit = thresholds['jobs-waiting'];

/**
 * Looks at each of the worker's job counts, and alerts when a job name has had too many jobs
 * waiting for too long, or has a job that ran out of tries. The first counts only say where it
 * starts: a restarted worker does not repeat old alerts.
 */
export function jobWatch(now: () => number = Date.now) {
  let lastFailures: Map<string, number> | undefined;
  /** Since when each job name has been over the limit, and whether that was told. */
  const over = new Map<string, { since: number; alerted: boolean }>();

  return (jobs: JobCounts[]): void => {
    for (const { queue, waiting, lastFailedAt } of jobs) {
      // The time, not the count: pg-boss deletes old failures, so a new one may not raise it.
      if (lastFailures && lastFailedAt !== null && lastFailedAt > (lastFailures.get(queue) ?? 0)) {
        raiseAlert({
          alert: 'job-failed',
          what: `Job "${queue}" failed: it ran out of tries. The threshold is 1 failed job.`,
        });
      }

      if (waiting <= waitingLimit.over) {
        over.delete(queue);
        continue;
      }
      const state = over.get(queue) ?? { since: now(), alerted: false };
      over.set(queue, state);
      if (!state.alerted && now() - state.since >= waitingLimit.minutes * 60_000) {
        state.alerted = true;
        raiseAlert({
          alert: 'jobs-waiting',
          what: `Job "${queue}" has ${waiting} jobs waiting. The threshold is more than ${waitingLimit.over} for ${waitingLimit.minutes} minutes.`,
        });
      }
    }
    lastFailures = new Map(jobs.map(({ queue, lastFailedAt }) => [queue, lastFailedAt ?? 0]));
  };
}
