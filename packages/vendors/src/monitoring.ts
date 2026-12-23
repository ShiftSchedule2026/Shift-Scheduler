import { redact } from '@app/contracts';
import { type BeforeSendFn, PostHog } from 'posthog-node';
import { noMessage } from './browser-errors.js';

// Error tracking and alerts (R0-25). Errors become PostHog issues. An alert becomes one
// `alert_raised` event, which PostHog passes on to both founders: docs/runbooks/alerts.md.

export interface ErrorContext {
  app: 'api' | 'worker' | 'web';
  requestId?: string | undefined;
  companyCode?: string | undefined;
  /** The page's route, such as `/people/[id]`: never its address. */
  route?: string | undefined;
  /** The background job that failed. */
  job?: string | undefined;
}

/** Reports an unexpected error. Returns at once, and never throws. */
export type TrackError = (error: unknown, context: ErrorContext) => void;

export interface Alert {
  /** Its heading in docs/runbooks/alerts.md. */
  alert: string;
  /** What crossed which threshold. No personal data: it goes to a chat and to email. */
  what: string;
}

/** Tells both founders. Returns at once, and never throws. */
export type RaiseAlert = (alert: Alert) => void;

export interface Monitoring {
  trackError: TrackError;
  raiseAlert: RaiseAlert;
  /** Waits until everything so far is sent. Call it before the process exits. */
  flush: () => Promise<void>;
}

type Env = Readonly<Record<string, string | undefined>>;
type Properties = Record<string, unknown>;

const runbook =
  'https://github.com/ShiftSchedule2026/Shift-Scheduler/blob/main/docs/runbooks/alerts.md';

/** Where this process runs, and which version it is. */
export function deployment(env: Env) {
  return {
    environment: env['RAILWAY_ENVIRONMENT_NAME'] || 'local',
    release: env['RAILWAY_GIT_COMMIT_SHA'] || 'unknown',
  };
}

/** Railway's logs for this environment, or the runbook when this is not Railway. */
function whereToLook(env: Env): string {
  const project = env['RAILWAY_PROJECT_ID'];
  const environment = env['RAILWAY_ENVIRONMENT_ID'];
  if (!project || !environment) return runbook;
  return `https://railway.com/project/${project}/logs?environmentId=${environment}`;
}

/**
 * The last step before an error report leaves: the same redaction as the logs, and two things it
 * can't recognise. A failed query's message lists its values, and a page's error can quote a form.
 */
const redactReport: BeforeSendFn = (event) => {
  if (event?.event !== '$exception') return event;
  const properties = (event.properties ?? {}) as Properties;
  const { app, environment } = properties;
  const exceptions = (properties['$exception_list'] ?? []) as { type?: string; value?: string }[];
  const list = exceptions.map((exception) => ({
    ...exception,
    value:
      app === 'web'
        ? noMessage
        : String(exception.value).replace(/\bparams: [\s\S]*/, 'params: left out'),
  }));
  return {
    ...event,
    properties: redact({
      ...properties,
      $exception_list: list,
      // The title of PostHog's own alert for a new error, so that says the environment too.
      $issue_name: `[${String(environment)}] ${String(app)}: ${String(list[0]?.type)}`,
    }) as Properties,
  };
};

interface Options {
  env: Env;
  key: string;
  /** Only tests use another one. */
  host?: string;
}

/** `keep` takes each event in PostHog's place, exactly as it would have been sent. */
function monitoring(
  { env, key, host = 'https://eu.i.posthog.com' }: Options,
  keep?: (event: string, properties: Properties) => void,
): Monitoring {
  const { environment, release } = deployment(env);
  const client = new PostHog(key, {
    host,
    // Few of them, so each goes at once.
    flushAt: 1,
    beforeSend: [
      redactReport,
      (event) => {
        if (!keep || !event) return event;
        keep(event.event, event.properties ?? {});
        return null;
      },
    ],
  });
  client.on('error', () => console.warn('PostHog did not take an error report or an alert.'));
  // PostHog needs an id. This one names the environment, not a person.
  const from = { distinctId: environment, options: { process_person_profile: false } };

  return {
    trackError: (error, context) => {
      client.captureException(error, {
        ...from,
        properties: { ...context, environment, release },
      });
    },
    raiseAlert: ({ alert, what }) => {
      client.capture({
        ...from,
        event: 'alert_raised',
        properties: {
          alert,
          environment,
          release,
          message: `[${environment}] ${what}`,
          look: whereToLook(env),
          runbook: `${runbook}#${alert}`,
        },
      });
    },
    flush: () => client.flush().catch(() => undefined),
  };
}

/** PostHog's EU cloud. */
export const liveMonitoring = (options: Options): Monitoring => monitoring(options);

export interface FakeMonitoring extends Monitoring {
  /** The last thousand error reports, as PostHog would have got them, oldest first. */
  readonly errors: Properties[];
  /** The last thousand alerts, the same way. */
  readonly alerts: Properties[];
}

/** Keeps reports and alerts in memory, for tests and local runs. Never calls the network. */
export function createFakeMonitoring(env: Env = {}): FakeMonitoring {
  const errors: Properties[] = [];
  const alerts: Properties[] = [];
  const keep = (event: string, properties: Properties) => {
    const list = event === 'alert_raised' ? alerts : errors;
    list.push(properties);
    if (list.length > 1000) list.shift();
  };
  return { ...monitoring({ env, key: 'phc_fake' }, keep), errors, alerts };
}

/** What `trackError` and `raiseAlert` use while POSTHOG_KEY is not set, or VENDOR_MODE is `fake`. */
export const fakeMonitoring = createFakeMonitoring(process.env);

const { POSTHOG_KEY: key, VENDOR_MODE: mode } = process.env;

export const {
  trackError,
  raiseAlert,
  flush: flushMonitoring,
} = key && mode !== 'fake' ? liveMonitoring({ env: process.env, key }) : fakeMonitoring;
