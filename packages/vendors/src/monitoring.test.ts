import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { gunzipSync } from 'node:zlib';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeMonitoring, raiseAlert, trackError } from './index.js';
import { createFakeMonitoring, liveMonitoring } from './monitoring.js';

const staging = {
  RAILWAY_ENVIRONMENT_NAME: 'staging',
  RAILWAY_GIT_COMMIT_SHA: 'fa3ce4d0c9b1a2f3e4d5c6b7a8f9e0d1c2b3a4f5',
  RAILWAY_PROJECT_ID: 'project-1',
  RAILWAY_ENVIRONMENT_ID: 'environment-1',
};

interface Report {
  $exception_list: { type: string; value: string; stacktrace: { frames: unknown[] } }[];
  $issue_name: string;
}

describe('R0-25 error reports', () => {
  it('R0-25.AC1 a report says where, which version, which request and which company', async () => {
    const { trackError, flush, errors } = createFakeMonitoring(staging);
    trackError(new TypeError('x is not a function'), {
      app: 'api',
      requestId: 'req_3f9c1a7e5b2d48c6a0e1f7b94d5c2a68',
      companyCode: 'K7QX3M',
    });
    await flush();
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatchObject({
      app: 'api',
      environment: 'staging',
      release: staging.RAILWAY_GIT_COMMIT_SHA,
      requestId: 'req_3f9c1a7e5b2d48c6a0e1f7b94d5c2a68',
      companyCode: 'K7QX3M',
      $exception_list: [{ type: 'TypeError', value: 'x is not a function' }],
    });
    const [exception] = (errors[0] as unknown as Report).$exception_list;
    expect(JSON.stringify(exception?.stacktrace.frames)).toContain('monitoring.test.ts');
  });

  it('R0-25.AC2 no value of a person or a secret is left in a report', async () => {
    const { trackError, flush, errors } = createFakeMonitoring(staging);
    const secrets = {
      password: 'hunter2-hunter2',
      token: 'aaaa-bbbb-aaaa',
      email: 'sean.murphy@example.com',
      phone: '+353 87 123 4567',
      ip: '203.0.113.77',
      ipv6: '2001:db8::77',
      latitude: '53.349805',
      longitude: '-6.260310',
    };
    const inner = new Error(`Refused ${JSON.stringify(secrets)}`);
    trackError(new Error(`Could not save ${JSON.stringify(secrets)}`, { cause: inner }), {
      app: 'api',
      requestId: 'req_1',
    });
    // Drizzle's own message for a failed query: its values can be anything, such as a name.
    trackError(
      new Error('Failed query: insert into "membership" values ($1, $2)\nparams: Sean,Murphy'),
      { app: 'worker', job: 'send-message' },
    );
    await flush();
    expect(errors).toHaveLength(2);
    // The lines of source code around the error are the test's own, so they do hold them here.
    const sent = JSON.stringify(errors, (key, value: unknown) =>
      key.endsWith('context') || key === 'context_line' ? undefined : value,
    );
    for (const value of [...Object.values(secrets), 'Sean', 'Murphy']) {
      expect(sent).not.toContain(value);
    }
    expect(sent).toContain('Could not save');
    expect(sent).toContain('Failed query: insert into');
  });

  it('R0-25.AC3 a report from the web app holds the route, and no message', async () => {
    const { trackError, flush, errors } = createFakeMonitoring(staging);
    trackError(new Error('Could not save "Feeling unwell"'), {
      app: 'web',
      route: '/people/[id]',
    });
    await flush();
    expect(errors[0]).toMatchObject({ app: 'web', route: '/people/[id]' });
    expect((errors[0] as unknown as Report).$exception_list[0]?.value).toMatch(/^Message left out/);
  });

  it('R0-25.AC6 the title of a new error names the environment and the app', async () => {
    const { trackError, flush, errors } = createFakeMonitoring(staging);
    trackError(new RangeError('x'), { app: 'worker', job: 'send-message' });
    await flush();
    expect(errors[0]).toMatchObject({
      $issue_name: '[staging] worker: RangeError',
      job: 'send-message',
    });
  });

  it('R0-25.AC1 anything thrown can be reported, and reporting never throws', async () => {
    const { trackError, flush, errors } = createFakeMonitoring();
    for (const thrown of [undefined, null, 'text', 42, { code: 'X' }]) {
      expect(() => trackError(thrown, { app: 'api' })).not.toThrow();
    }
    await flush();
    expect(errors).toHaveLength(5);
  });
});

describe('R0-25 alerts', () => {
  it('R0-25.AC6 an alert names the environment and links to the logs and the runbook', async () => {
    const { raiseAlert, flush, alerts } = createFakeMonitoring(staging);
    raiseAlert({ alert: 'job-failed', what: 'Job "send-message" failed.' });
    await flush();
    expect(alerts).toEqual([
      expect.objectContaining({
        alert: 'job-failed',
        environment: 'staging',
        message: '[staging] Job "send-message" failed.',
        look: 'https://railway.com/project/project-1/logs?environmentId=environment-1',
        runbook: expect.stringMatching(/\/docs\/runbooks\/alerts\.md#job-failed$/) as string,
      }),
    ]);
  });

  it('R0-25.AC6 production is named as production', async () => {
    const production = { ...staging, RAILWAY_ENVIRONMENT_NAME: 'production' };
    const { raiseAlert, flush, alerts } = createFakeMonitoring(production);
    raiseAlert({ alert: 'job-failed', what: 'x' });
    await flush();
    expect(alerts[0]).toMatchObject({ environment: 'production', message: '[production] x' });
  });
});

describe('R0-25 sending', () => {
  const calls: { path: string; body: { batch: Record<string, unknown>[] } }[] = [];
  let status = 200;
  let server: Server;
  let host: string;

  beforeEach(async () => {
    calls.length = 0;
    status = 200;
    server = createServer((request, response) => {
      const chunks: Buffer[] = [];
      request.on('data', (chunk: Buffer) => chunks.push(chunk));
      request.on('end', () => {
        const raw = Buffer.concat(chunks);
        const text = (raw[0] === 0x1f ? gunzipSync(raw) : raw).toString('utf8');
        calls.push({
          path: request.url ?? '',
          body: JSON.parse(text) as (typeof calls)[0]['body'],
        });
        response.writeHead(status, { 'Content-Type': 'application/json' }).end('{"status":1}');
      });
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    host = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    vi.spyOn(console, 'warn').mockReturnValue(undefined);
    vi.spyOn(console, 'error').mockReturnValue(undefined);
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  });

  it('R0-25.AC1 a report and an alert reach PostHog at once, already redacted, with no person', async () => {
    const { trackError, raiseAlert, flush } = liveMonitoring({ env: staging, key: 'phc_x', host });
    trackError(new Error('No account for sean.murphy@example.com'), { app: 'api' });
    raiseAlert({ alert: 'job-failed', what: 'x' });
    await flush();
    const sent = calls.flatMap(({ body }) => body.batch);
    expect(sent.map(({ event }) => event).sort()).toEqual(['$exception', 'alert_raised']);
    for (const { distinct_id } of sent) expect(distinct_id).toBe('staging');
    expect(JSON.stringify(sent)).toContain('No account for [redacted]');
  });

  it('R0-25.AC1 when PostHog refuses, nothing is thrown', async () => {
    status = 401;
    const { trackError, flush } = liveMonitoring({ env: staging, key: 'phc_x', host });
    trackError(new Error('x'), { app: 'api' });
    await expect(flush()).resolves.toBeUndefined();
  });

  it('R0-25.AC2 with no key set, reports and alerts stay in memory', async () => {
    const fetched = vi.spyOn(globalThis, 'fetch');
    trackError(new Error('x'), { app: 'api' });
    raiseAlert({ alert: 'job-failed', what: 'x' });
    await fakeMonitoring.flush();
    expect(fakeMonitoring.errors).toHaveLength(1);
    expect(fakeMonitoring.alerts).toHaveLength(1);
    expect(fetched).not.toHaveBeenCalled();
  });
});
