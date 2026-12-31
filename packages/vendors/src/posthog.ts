import type { EventName, EventPerson, EventProperties } from '@app/contracts';
import { PostHog } from 'posthog-node';
import { checked } from './checked.js';

/** Sends a product event. Returns at once: a feature never waits for analytics or fails with it. */
export type Track = <Name extends EventName>(
  event: Name,
  who: EventPerson,
  properties: EventProperties<Name>,
) => void;

export interface Flags {
  /**
   * Whether a feature is on for a company. Waits half a second at most: until PostHog's answer
   * comes, the last one counts, or off if there is none.
   */
  isOn: (flag: string, company: { companyId: string }) => Promise<boolean>;
}

export interface PostHogWrapper {
  track: Track;
  flags: Flags;
  /** Resolves once every event so far is sent, and rejects if one was not. */
  flush: () => Promise<void>;
}

/** A request may wait 500 ms for flags at most (R0-28.AC5). This leaves some for our own work. */
const flagsWaitMs = 400;
/** PostHog may take longer to answer: a new connection alone can use up the wait. */
const flagsTimeoutMs = 3_000;
/** PostHog's free plan counts flag requests, so each company's answer is kept for a minute. */
const keepMs = 60_000;
/** After a failure every flag is off, so ask again sooner. */
const keepFailureMs = 10_000;

const seconds = (ms: number) => `${ms / 1000} seconds`;

/** Asks once for all of a company's flags, so a request that reads several waits only once. */
function keptFlags(
  load: (companyId: string) => Promise<ReadonlySet<string>>,
  waitMs = flagsWaitMs,
): Flags {
  const kept = new Map<string, { until: number; on: Promise<ReadonlySet<string>> }>();

  const ask = (companyId: string) => {
    // While an answer is late, the last one still counts.
    const last = kept.get(companyId)?.on ?? new Set<string>();
    const answer = withinTime(load(companyId), flagsTimeoutMs).then(
      (on) => {
        entry.until = Date.now() + keepMs;
        return on;
      },
      () => {
        entry.until = Date.now() + keepFailureMs;
        console.warn(`PostHog gave no flags: all are off for ${seconds(keepFailureMs)}.`);
        return new Set<string>();
      },
    );
    const entry = {
      until: Date.now() + keepMs,
      on: withinTime(answer, waitMs).catch(() => last),
    };
    void answer.then(() => (entry.on = answer));
    kept.set(companyId, entry);
    return entry;
  };

  return {
    isOn: async (flag, { companyId }) => {
      let entry = kept.get(companyId);
      if (!entry || entry.until <= Date.now()) entry = ask(companyId);
      return (await entry.on).has(flag);
    },
  };
}

function withinTime<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('PostHog took too long.')), ms);
  });
  return Promise.race([work, late]).finally(() => clearTimeout(timer));
}

export interface LiveOptions {
  /** The project key. PostHog makes it public: it can send events, not read them. */
  key: string;
  /** Only tests use another one. */
  host?: string;
  /** How long a read waits for PostHog's answer. Only tests use another one. */
  flagsWaitMs?: number;
}

/** PostHog's EU cloud. */
export function livePostHog({
  key,
  host = 'https://eu.i.posthog.com',
  flagsWaitMs: waitMs,
}: LiveOptions): PostHogWrapper {
  const client = new PostHog(key, {
    host,
    // Few events, so each goes at once: a stopped instance loses none that waited.
    flushAt: 1,
    featureFlagsRequestTimeoutMs: flagsTimeoutMs,
    featureFlagsRequestMaxRetries: 0,
  });
  let failure: unknown;
  client.on('error', (error: unknown) => (failure = error));

  return {
    track: (event, who, properties) => {
      try {
        const { companyId, personId, properties: sent } = checked(event, who, properties);
        client.capture({
          event,
          distinctId: personId ?? companyId,
          properties: { ...sent, companyId, ...(personId === null ? {} : { personId }) },
          // PostHog keeps no profile of the person.
          options: { process_person_profile: false },
        });
      } catch (error) {
        console.error(error instanceof Error ? error.message : `Event ${event} was not sent.`);
      }
    },
    flags: keptFlags(async (companyId) => {
      const answer = await client.evaluateFlags(companyId, {
        personProperties: { distinct_id: companyId },
      });
      // The client doesn't say when a request failed. A project with no flags looks the same.
      if (answer.keys.length === 0) throw new Error('PostHog gave no flags.');
      return new Set(
        answer.keys.filter((flag) => answer.isEnabled(flag, { sendFeatureFlagEvents: false })),
      );
    }, waitMs),
    flush: async () => {
      failure = undefined;
      await client.flush();
      if (failure !== undefined) throw new Error('PostHog did not take every event.');
    },
  };
}

export interface FakePostHog extends PostHogWrapper {
  /** The last thousand events, oldest first. */
  readonly events: ({ event: EventName; properties: unknown } & EventPerson)[];
  turnOn: (flag: string, company: { companyId: string }) => void;
  turnOff: (flag: string, company: { companyId: string }) => void;
  /** Set it to act as if PostHog never answers. */
  unreachable: boolean;
}

/** Keeps events and flags in memory, for tests and local runs. Never calls the network. */
export function createFakePostHog(): FakePostHog {
  const on = new Map<string, Set<string>>();
  const fake: FakePostHog = {
    events: [],
    unreachable: false,
    turnOn: (flag, { companyId }) => {
      on.set(companyId, new Set(on.get(companyId)).add(flag));
    },
    turnOff: (flag, { companyId }) => {
      on.get(companyId)?.delete(flag);
    },
    track: (event, who, properties) => {
      fake.events.push({ event, ...checked(event, who, properties) });
      if (fake.events.length > 1000) fake.events.shift();
    },
    flags: {
      // Nothing is kept between calls, so a test sees each change at once.
      isOn: (flag, company) =>
        keptFlags((companyId) =>
          fake.unreachable
            ? new Promise(() => undefined)
            : Promise.resolve(on.get(companyId) ?? new Set()),
        ).isOn(flag, company),
    },
    flush: () => Promise.resolve(),
  };
  return fake;
}
