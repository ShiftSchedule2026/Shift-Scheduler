/**
 * Error reports from the browser (R0-25). Loaded only when a page has failed, and used in the
 * browser, so nothing here may read the environment.
 *
 * It builds the report itself, in PostHog's documented form, instead of using PostHog's library:
 * the library adds the page's address, and this can only send what is listed here.
 */

export interface PageErrorContext {
  /** PostHog's public project key. Without one, reports stay in memory. */
  key: string | undefined;
  environment: string;
  release: string;
  /** Such as `/people/[id]`: never the address, which can hold a search or an invite. */
  route: string;
}

/** Reports made while there is no key: local runs and tests. */
export const fakePageErrors: unknown[] = [];

/** Sent in place of a page's error message, which can quote a form (R0-25.AC3). */
export const noMessage = 'Message left out: it can quote what someone typed.';

/** Reports a page's error. Never throws, and nothing waits for it. */
export async function reportPageError(error: unknown, context: PageErrorContext): Promise<void> {
  const { key, environment, release, route } = context;
  const type = error instanceof Error ? error.name : typeof error;
  const report = {
    event: '$exception',
    properties: {
      distinct_id: environment,
      app: 'web',
      environment,
      release,
      route,
      $issue_name: `[${environment}] web: ${type}`,
      $exception_list: [
        {
          type,
          value: noMessage,
          mechanism: { handled: true, synthetic: false },
          stacktrace: { type: 'raw', frames: framesOf(error) },
        },
      ],
      // PostHog keeps no profile, and looks up no place.
      $process_person_profile: false,
      $geoip_disable: true,
    },
  };
  if (!key) {
    fakePageErrors.push(report);
    return;
  }
  await fetch('https://eu.i.posthog.com/i/v0/e/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ api_key: key, ...report }),
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    keepalive: true,
  }).catch(() => undefined);
}

/**
 * Where it happened, outermost call first. Only our own scripts are named: a frame of the page
 * itself holds the page's address.
 */
function framesOf(error: unknown) {
  const stack = error instanceof Error ? (error.stack ?? '') : '';
  return stack
    .split('\n')
    .slice(0, 50)
    .flatMap((line) => {
      // Chrome: "at name (https://…/_next/static/a.js:1:2)". Safari and Firefox: "name@https://…".
      const place = /\/_next\/static\/([\w./~-]+):(\d+):(\d+)\)?$/.exec(
        line.replace(/\?[^:]*/, ''),
      );
      if (!place) return [];
      const name = /^\s*at (?:async )?([\w$.<>]+) \(/.exec(line) ?? /^([\w$.<>/]+)@/.exec(line);
      return {
        platform: 'custom',
        lang: 'javascript',
        function: name?.[1] ?? '?',
        filename: place[1],
        lineno: Number(place[2]),
        colno: Number(place[3]),
        resolved: true,
        in_app: true,
      };
    })
    .reverse();
}
