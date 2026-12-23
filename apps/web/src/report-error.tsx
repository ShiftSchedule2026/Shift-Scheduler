'use client';
import { useParams, usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { ApiError } from './api';
import { routeOf } from './route-of';

interface Settings {
  /** PostHog's public key. Without one, reports stay in memory. */
  reportKey: string | undefined;
  environment: string;
  release: string;
}

let settings: Settings = { reportKey: undefined, environment: 'unknown', release: 'unknown' };

export function ErrorReportSettings({ reportKey, environment, release }: Settings) {
  useEffect(() => {
    settings = { reportKey, environment, release };
  }, [reportKey, environment, release]);
  return null;
}

/** Someone has to look at it, and nobody has reported it yet. */
function isUnreported(error: unknown): boolean {
  // The API's own answers, and a lost connection. The API reports its faults itself.
  if (error instanceof ApiError) return false;
  // Thrown while the server made the page: instrumentation.ts reports it.
  return !(error instanceof Error && 'digest' in error);
}

/** Reports a page's error, with the page's route and nothing that was typed or searched for. */
export function useErrorReport(error: unknown): void {
  const route = routeOf(usePathname(), useParams());
  useEffect(() => {
    if (!isUnreported(error)) return;
    // Loaded only now, so a page that works never pays for it.
    import('@app/vendors/browser-errors')
      .then(({ reportPageError }) => {
        const { reportKey: key, environment, release } = settings;
        return reportPageError(error, { key, environment, release, route });
      })
      .catch(() => undefined);
    // Once for each error, even if the page's address changes.
  }, [error]);
}
