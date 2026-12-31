import { once } from 'node:events';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { gunzipSync } from 'node:zlib';
import { type EventName, events } from '@app/contracts';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flags, fakePostHog, track } from './index.js';
import { createFakePostHog, type LiveOptions, livePostHog } from './posthog.js';
import { sendCatalogueEvents } from './send-catalogue-events.js';

const harbourGuard = '7b0c1a52-6a4e-4a0e-9b53-0d6f2a4c8e11';
const meadowbrook = '2f9d4c36-1b7e-4d58-8a21-5c3e9f7b6d42';
const niamh = 'c4e8a1f0-3d2b-4f6a-b7c9-8e5d1a0f2b34';

type Body = Record<string, unknown>;

/** Stands in for PostHog's EU servers, on this machine. */
class PostHogStub {
  /** What each path was sent. */
  readonly calls: { path: string; body: Body }[] = [];
  /** The companies `example-flag` is on for. */
  readonly on = new Set<string>();
  mode: 'answer' | 'hang' | 'stall' | 'fail' = 'answer';
  private held = Promise.resolve();
  readonly server: Server = createServer((request, response) => {
    const chunks: Buffer[] = [];
    request.on('data', (chunk: Buffer) => chunks.push(chunk));
    request.on('end', () => {
      const raw = Buffer.concat(chunks);
      const text = raw[0] === 0x1f ? gunzipSync(raw) : raw;
      const body = JSON.parse(text.toString('utf8')) as Body;
      const path = request.url?.split('?')[0] ?? '';
      this.calls.push({ path, body });
      if (this.mode === 'hang') return;
      response.setHeader('Content-Type', 'application/json');
      if (this.mode === 'stall') return void response.write('{"flags":');
      if (this.mode === 'fail') return void response.writeHead(503).end('{}');
      const enabled = this.on.has(String(body['distinct_id']));
      const answer =
        path === '/flags/'
          ? JSON.stringify({
              flags: {
                'example-flag': { key: 'example-flag', enabled, metadata: { id: 1, version: 1 } },
              },
              errorsWhileComputingFlags: false,
            })
          : // PostHog says for each event whether it took it.
            JSON.stringify({
              results: Object.fromEntries(
                (body['batch'] as Body[]).map(({ uuid }) => [String(uuid), { result: 'ok' }]),
              ),
            });
      void this.held.then(() => response.end(answer));
    });
  });

  /** Keeps back every answer from now on, until the test calls what this returns. */
  hold(): () => void {
    let answer = () => {};
    this.held = new Promise((resolve) => (answer = resolve));
    return answer;
  }

  async start(): Promise<string> {
    await new Promise<void>((resolve) => this.server.listen(0, '127.0.0.1', resolve));
    return `http://127.0.0.1:${(this.server.address() as AddressInfo).port}`;
  }

  async stop(): Promise<void> {
    this.server.closeAllConnections();
    await new Promise((resolve) => this.server.close(resolve));
  }

  get flagCalls() {
    return this.calls.filter(({ path }) => path === '/flags/');
  }

  get events() {
    return this.calls
      .filter(({ path }) => path !== '/flags/')
      .flatMap(({ body }) => body['batch'] as Body[]);
  }
}

let stub: PostHogStub;
let host: string;

beforeEach(async () => {
  stub = new PostHogStub();
  host = await stub.start();
  vi.spyOn(console, 'error').mockReturnValue(undefined);
  vi.spyOn(console, 'warn').mockReturnValue(undefined);
});

afterEach(async () => {
  vi.useRealTimers();
  await stub.stop();
  vi.restoreAllMocks();
});

const live = (options?: Pick<LiveOptions, 'flagsWaitMs'>) =>
  livePostHog({ key: 'phc_example', host, ...options });

/** For tests of what PostHog answers: only its own 3-second limit can end the wait first. */
const patient = { flagsWaitMs: 60_000 };
/** For tests of a late answer: the wait is over long before the stub is told to answer. */
const impatient = { flagsWaitMs: 1 };

/** Time then passes only when the test says so, however busy the computer is. */
const stopTheClock = () => vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });

describe('R0-28 feature flags', () => {
  it('R0-28.AC4 a flag is off, then on for one company and no other', async () => {
    const posthog = createFakePostHog();
    const isOn = (companyId: string) => posthog.flags.isOn('example-flag', { companyId });
    expect(await isOn(harbourGuard)).toBe(false);
    posthog.turnOn('example-flag', { companyId: harbourGuard });
    expect(await isOn(harbourGuard)).toBe(true);
    expect(await isOn(meadowbrook)).toBe(false);
    expect(await posthog.flags.isOn('other-flag', { companyId: harbourGuard })).toBe(false);
  });

  it('R0-28.AC4 PostHog is asked about the company by id, and its answer decides', async () => {
    stub.on.add(harbourGuard);
    const { flags } = live(patient);
    expect(await flags.isOn('example-flag', { companyId: harbourGuard })).toBe(true);
    expect(await flags.isOn('example-flag', { companyId: meadowbrook })).toBe(false);
    expect(await flags.isOn('no-such-flag', { companyId: harbourGuard })).toBe(false);
    expect(stub.flagCalls[0]?.body).toMatchObject({
      distinct_id: harbourGuard,
      person_properties: { distinct_id: harbourGuard },
    });
  });

  it('R0-28.AC4 reading a flag asks once per company and sends no event', async () => {
    const posthog = live(patient);
    for (let read = 0; read < 3; read++) {
      await posthog.flags.isOn('example-flag', { companyId: harbourGuard });
    }
    await posthog.flush();
    expect(stub.calls).toHaveLength(1);
  });

  it('R0-28.AC4 an answer that comes too late for one read is kept for the next', async () => {
    stub.on.add(harbourGuard);
    const answer = stub.hold();
    const { flags } = live(impatient);
    const isOn = () => flags.isOn('example-flag', { companyId: harbourGuard });
    expect(await isOn()).toBe(false);
    answer();
    await vi.waitFor(async () => expect(await isOn()).toBe(true), 2_000);
    expect(stub.flagCalls).toHaveLength(1);
  });

  it('R0-28.AC4 a flag that is on stays on while the next answer is late', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    stub.on.add(harbourGuard);
    const { flags } = live(impatient);
    const isOn = () => flags.isOn('example-flag', { companyId: harbourGuard });
    await vi.waitFor(async () => expect(await isOn()).toBe(true), 2_000);
    vi.setSystemTime(Date.now() + 61_000);
    stub.on.clear();
    const answer = stub.hold();
    expect(await isOn()).toBe(true);
    answer();
    await vi.waitFor(async () => expect(await isOn()).toBe(false), 2_000);
    expect(stub.flagCalls).toHaveLength(2);
  });

  it.each(['hang', 'stall', 'fail'] as const)(
    'R0-28.AC5 a flag that was on goes off when PostHog does %s',
    async (mode) => {
      stopTheClock();
      stub.on.add(harbourGuard);
      const { flags } = live();
      const isOn = () => flags.isOn('example-flag', { companyId: harbourGuard });
      expect(await isOn()).toBe(true);
      vi.setSystemTime(Date.now() + 61_000);
      stub.mode = mode;
      const asked = once(stub.server, 'request');
      const read = isOn();
      await asked;
      await vi.advanceTimersByTimeAsync(3_000);
      await read;
      expect(await isOn()).toBe(false);
    },
  );

  it('R0-28.AC5 in fake mode set to fail, every flag is off after 400 milliseconds', async () => {
    stopTheClock();
    const posthog = createFakePostHog();
    posthog.turnOn('example-flag', { companyId: harbourGuard });
    posthog.unreachable = true;
    const read = vi.fn<(on: boolean) => void>();
    void posthog.flags.isOn('example-flag', { companyId: harbourGuard }).then(read);
    await vi.advanceTimersByTimeAsync(399);
    expect(read).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(read).toHaveBeenCalledExactlyOnceWith(false);
  });

  it.each(['hang', 'stall', 'fail'] as const)(
    'R0-28.AC5 a request that reads many flags waits 500 milliseconds at most when PostHog does %s',
    async (mode) => {
      stopTheClock();
      stub.on.add(harbourGuard);
      stub.mode = mode;
      const { flags } = live();
      const asked = once(stub.server, 'request');
      const read: boolean[] = [];
      void (async () => {
        for (const flag of ['example-flag', 'second-flag', 'third-flag']) {
          read.push(await flags.isOn(flag, { companyId: harbourGuard }));
        }
      })();
      await asked;
      await vi.advanceTimersByTimeAsync(500);
      expect(read).toEqual([false, false, false]);
    },
  );

  it('R0-28.AC5 asks again soon after a failure', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    stub.on.add(harbourGuard);
    stub.mode = 'fail';
    const { flags } = live(patient);
    const isOn = () => flags.isOn('example-flag', { companyId: harbourGuard });
    expect(await isOn()).toBe(false);
    stub.mode = 'answer';
    vi.setSystemTime(Date.now() + 11_000);
    expect(await isOn()).toBe(true);
  });
});

describe('R0-28 events', () => {
  const who = { companyId: harbourGuard, personId: niamh };

  it('R0-28.AC7 with no key set, events stay in memory and no network call is made', () => {
    const fetched = vi.spyOn(globalThis, 'fetch');
    track('shift_covered', who, { minutesToCover: 42 });
    expect(fakePostHog.events).toEqual([
      { event: 'shift_covered', ...who, properties: { minutesToCover: 42 } },
    ]);
    expect(fetched).not.toHaveBeenCalled();
  });

  it('R0-28.AC7 with no key set, flags come from memory', async () => {
    fakePostHog.turnOn('example-flag', { companyId: harbourGuard });
    expect(await flags.isOn('example-flag', { companyId: harbourGuard })).toBe(true);
  });

  it('R0-28.AC3 a refused event throws in fake mode, so a test finds it', () => {
    const { track: send } = createFakePostHog();
    expect(() => send('shift_covered', who, { minutesToCover: -1 })).toThrow('minutesToCover');
  });

  it('R0-28.AC3 a refused event is dropped in live mode, and never breaks what sent it', async () => {
    const posthog = live();
    const properties = { minutesToCover: 5, name: 'Niamh Kelly' };
    posthog.track('shift_covered', who, properties);
    await posthog.flush();
    expect(stub.events).toEqual([]);
    expect(console.error).toHaveBeenCalledOnce();
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain('Niamh');
  });
});

describe('R0-28 staging script', () => {
  const env = { RAILWAY_ENVIRONMENT_NAME: 'staging', POSTHOG_KEY: 'phc_example' };

  it('R0-28.AC2 sends each catalogue event once, with ids and no personal data', async () => {
    await sendCatalogueEvents(env, host);
    const names = stub.events.map((event) => String(event['event']));
    expect(names.sort()).toEqual(Object.keys(events).sort());
    for (const { event, distinct_id, properties, options } of stub.events) {
      const { companyId, personId, ...sent } = properties as Body;
      expect(companyId).toEqual(expect.stringMatching(/^[0-9a-f-]{36}$/));
      expect(distinct_id).toBe(personId ?? companyId);
      const own = Object.entries(sent).filter(([key]) => !key.startsWith('$'));
      expect(events[event as EventName].safeParse(Object.fromEntries(own)).success).toBe(true);
      // PostHog makes no profile of the person.
      expect(options).toMatchObject({ process_person_profile: false });
    }
  });

  it.each([
    [{ ...env, RAILWAY_ENVIRONMENT_NAME: 'production' }, 'staging'],
    [{ POSTHOG_KEY: 'phc_example' }, 'staging'],
    [{ ...env, POSTHOG_KEY: '' }, 'POSTHOG_KEY'],
  ])('R0-28.AC2 runs on staging only, and only with a key', async (wrong, message) => {
    await expect(sendCatalogueEvents(wrong, host)).rejects.toThrow(message);
    expect(stub.calls).toEqual([]);
  });

  it('R0-28.AC2 says so when PostHog did not take the events', async () => {
    stub.mode = 'fail';
    await expect(sendCatalogueEvents(env, host)).rejects.toThrow('PostHog');
  });
});
