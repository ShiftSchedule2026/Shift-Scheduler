import { type EventName, type EventPerson, type EventProperties, events } from '@app/contracts';
import type { CaptureResult } from 'posthog-js';
import { checked } from './checked.js';

/** Used in the browser, so nothing here may read the environment. */

type Send = <Name extends EventName>(event: Name, properties: EventProperties<Name>) => void;

/** Events sent while there is no key: local runs and tests. */
export const fakeBrowserEvents: unknown[] = [];

let sender: Promise<Send> | undefined;

/**
 * Sends a product event from the web app. Does nothing for someone who is not signed in: only the
 * signed-in pages start analytics.
 */
export function track<Name extends EventName>(event: Name, properties: EventProperties<Name>) {
  void sender?.then((send) => send(event, properties));
}

export interface AnalyticsOptions {
  /** PostHog's public project key. Without one, events stay in memory. */
  key: string | undefined;
  who: EventPerson;
}

/** Starts analytics for the signed-in person. Returns what stops it. */
export function startAnalytics({ key, who }: AnalyticsOptions): () => void {
  const mine = key ? connect(key, who) : Promise.resolve(fakeSend(who));
  // Analytics that didn't load, or that a blocker stopped, is no concern of the page.
  mine.catch(() => undefined);
  sender = mine;
  return () => {
    if (sender === mine) sender = undefined;
  };
}

function fakeSend(who: EventPerson): Send {
  return (event, properties) => {
    fakeBrowserEvents.push({ event, ...checked(event, who, properties) });
  };
}

async function connect(key: string, who: EventPerson): Promise<Send> {
  // The slim build holds no session replay, autocapture, heatmaps or surveys, and can't fetch
  // them. It is loaded here, so a signed-out page never gets it.
  const { posthog } = await import('posthog-js/dist/module.slim.no-external.js');
  const distinctId = who.personId ?? who.companyId;
  const client = posthog.init(
    key,
    {
      api_host: 'https://eu.i.posthog.com',
      bootstrap: { distinctID: distinctId, isIdentifiedID: true },
      // PostHog keeps no profile of the person, and the browser no cookie or stored id.
      person_profiles: 'never',
      persistence: 'memory',
      autocapture: false,
      capture_pageview: false,
      capture_pageleave: false,
      disable_session_recording: true,
      // Flags come from our API.
      advanced_disable_flags: true,
      before_send: (event) => event && onlyCatalogueProperties(event),
    },
    distinctId,
  );
  return (event, properties) => {
    const { companyId, personId, properties: sent } = checked(event, who, properties);
    client.capture(event, { ...sent, companyId, ...(personId === null ? {} : { personId }) });
  };
}

/** What PostHog needs on every event. */
const kept = ['token', 'distinct_id', '$lib', '$lib_version', '$process_person_profile'];

/**
 * The last check before an event leaves the browser. PostHog adds the page's address and title,
 * which can hold a person's name, so only catalogue events go, with only their own properties.
 */
export function onlyCatalogueProperties({
  uuid,
  event,
  properties,
  timestamp,
}: CaptureResult): CaptureResult | null {
  if (!Object.hasOwn(events, event)) return null;
  const allowed = new Set([
    ...kept,
    'companyId',
    'personId',
    ...Object.keys(events[event as EventName].shape),
  ]);
  return {
    uuid,
    event,
    properties: Object.fromEntries(
      Object.entries(properties).filter(([name]) => allowed.has(name)),
    ),
    ...(timestamp === undefined ? {} : { timestamp }),
  };
}
