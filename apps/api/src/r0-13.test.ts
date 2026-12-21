import { type Problem, problemSchema } from '@app/contracts';
import { Body, Controller, Get, type INestApplication, Module, Post } from '@nestjs/common';
import { afterEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { createApp } from './app.js';
import { ApiProblem } from './http/problem.js';
import { ZodValidationPipe } from './http/zod-validation.pipe.js';

const WEB_ORIGIN = 'https://app.example.test';

const createThingSchema = z.object({
  name: z.string().min(1),
  count: z.number().int(),
  address: z.object({ postcode: z.string() }).optional(),
});

let savedThings = 0;

/** Endpoints that exist only in this test, to exercise the conventions. */
@Controller('things')
class ThingsController {
  @Post()
  create(@Body(new ZodValidationPipe(createThingSchema)) body: z.infer<typeof createThingSchema>) {
    savedThings += 1;
    return body;
  }

  @Get('boom')
  boom(): never {
    throw new Error(
      'relation "secret_table" failed: SELECT * FROM secret_table at /srv/app/dist/db/client.js:42',
    );
  }

  @Get('forbidden')
  forbidden(): never {
    throw new ApiProblem('forbidden');
  }

  @Post('echo-error')
  echoError(@Body() body: unknown): never {
    throw new Error(`could not save ${JSON.stringify(body)}`);
  }
}

@Module({ controllers: [ThingsController] })
class ThingsModule {}

interface Running {
  app: INestApplication;
  url: string;
  logs: string[];
}

let running: Running | undefined;

async function start(env: Record<string, string> = {}): Promise<Running> {
  const logs: string[] = [];
  const app = await createApp(
    { WEB_ORIGINS: WEB_ORIGIN, ...env },
    { imports: [ThingsModule], logSink: (line) => logs.push(line) },
  );
  await app.listen(0);
  running = { app, url: await app.getUrl(), logs };
  return running;
}

afterEach(async () => {
  await running?.app.close();
  running = undefined;
  savedThings = 0;
});

async function problemOf(response: Response): Promise<Problem> {
  expect(response.headers.get('content-type')).toMatch(/^application\/problem\+json/);
  const body: unknown = await response.json();
  return problemSchema.parse(body);
}

function postJson(url: string, body: string, headers: Record<string, string> = {}) {
  return fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body,
  });
}

describe('R0-13 API skeleton', () => {
  it('R0-13.AC1 sends a thrown problem as application/problem+json with type, title, status, code and requestId', async () => {
    const { url } = await start();
    const response = await fetch(`${url}/v1/things/forbidden`);

    expect(response.status).toBe(403);
    const problem = await problemOf(response);
    expect(problem).toMatchObject({ status: 403, code: 'forbidden' });
    expect(problem.type).not.toBe('');
    expect(problem.title).not.toBe('');
    expect(problem.requestId).toBe(response.headers.get('x-request-id'));
  });

  it('R0-13.AC1 sends an unexpected error as 500 internal with no stack, SQL or file path', async () => {
    const { url } = await start();
    const response = await fetch(`${url}/v1/things/boom`);

    expect(response.status).toBe(500);
    const text = await response.clone().text();
    const problem = await problemOf(response);
    expect(problem.code).toBe('internal');
    expect(problem.detail).toBeUndefined();
    for (const leak of ['SELECT', 'secret_table', '/srv/app', 'client.js', 'at ', 'Error']) {
      expect(text).not.toContain(leak);
    }
  });

  it('R0-13.AC1 sends an unknown route as 404 not_found, and serves endpoints only under /v1', async () => {
    const { url } = await start();

    const missing = await fetch(`${url}/v1/nothing-here`);
    expect(missing.status).toBe(404);
    expect((await problemOf(missing)).code).toBe('not_found');

    const unversioned = await postJson(`${url}/things`, '{"name":"a","count":1}');
    expect(unversioned.status).toBe(404);
    expect(savedThings).toBe(0);
  });

  it('R0-13.AC2 answers a body that is not valid JSON with 400 bad_request', async () => {
    const { url } = await start();
    const response = await postJson(`${url}/v1/things`, '{"name": "a",');

    expect(response.status).toBe(400);
    const problem = await problemOf(response);
    expect(problem.code).toBe('bad_request');
    expect(JSON.stringify(problem)).not.toMatch(/position|token|JSON\.parse/i);
  });

  it('R0-13.AC2 answers a body failing its schema with 422 validation_failed and one issue per field', async () => {
    const { url } = await start();
    const response = await postJson(
      `${url}/v1/things`,
      JSON.stringify({ name: '', count: 1.5, address: { postcode: 7 } }),
    );

    expect(response.status).toBe(422);
    const problem = await problemOf(response);
    expect(problem.code).toBe('validation_failed');
    const fields = (problem.issues ?? []).map((issue) => issue.field).sort();
    expect(fields).toEqual(['address.postcode', 'count', 'name']);
    for (const issue of problem.issues ?? []) {
      expect(issue.message).not.toBe('');
    }
    expect(savedThings).toBe(0);
  });

  it('R0-13.AC3 rejects unknown fields in a body, including nested ones, and saves nothing', async () => {
    const { url } = await start();
    const response = await postJson(
      `${url}/v1/things`,
      JSON.stringify({ name: 'a', count: 1, isAdmin: true, address: { postcode: 'N1', extra: 1 } }),
    );

    expect(response.status).toBe(422);
    const problem = await problemOf(response);
    expect(problem.code).toBe('validation_failed');
    expect((problem.issues ?? []).map((issue) => issue.field).sort()).toEqual([
      'address.extra',
      'isAdmin',
    ]);
    expect(savedThings).toBe(0);

    const ok = await postJson(`${url}/v1/things`, JSON.stringify({ name: 'a', count: 1 }));
    expect(ok.status).toBe(201);
    expect(await ok.json()).toEqual({ name: 'a', count: 1 });
    expect(savedThings).toBe(1);
  });

  it('R0-13.AC4 puts X-Request-Id on every response, in the log line for the request and in error bodies', async () => {
    const { url, logs } = await start();

    const health = await fetch(`${url}/health`);
    const healthId = health.headers.get('x-request-id');
    expect(healthId).toMatch(/^req_[0-9a-f]{32}$/);

    const failed = await fetch(`${url}/v1/things/forbidden`);
    const failedId = failed.headers.get('x-request-id');
    expect(failedId).toMatch(/^req_[0-9a-f]{32}$/);
    expect(failedId).not.toBe(healthId);
    expect((await problemOf(failed)).requestId).toBe(failedId);

    const badJson = await postJson(`${url}/v1/things`, '{');
    expect((await problemOf(badJson)).requestId).toBe(badJson.headers.get('x-request-id'));

    // The id is made by the API, never taken from the caller.
    const spoofed = await fetch(`${url}/health`, { headers: { 'x-request-id': 'req_spoofed' } });
    expect(spoofed.headers.get('x-request-id')).not.toBe('req_spoofed');

    await waitForLogs();
    const requestLines = logs
      .map((line) => JSON.parse(line) as Record<string, unknown>)
      .filter((entry) => entry['msg'] === 'request');
    expect(requestLines).toContainEqual(
      expect.objectContaining({ requestId: healthId, path: '/health', status: 200 }),
    );
    expect(requestLines).toContainEqual(
      expect.objectContaining({ requestId: failedId, path: '/v1/things/forbidden', status: 403 }),
    );

    const unknown = await fetch(`${url}/v1/nothing-here?email=x`);
    await waitForLogs();
    expect(
      logs
        .map((line) => JSON.parse(line) as Record<string, unknown>)
        .find((entry) => entry['requestId'] === unknown.headers.get('x-request-id')),
    ).toMatchObject({ msg: 'request', path: '/v1/nothing-here', status: 404 });
  });

  it('R0-13.AC5 keeps IP addresses out of the logs, whichever header a proxy puts them in', async () => {
    const { url, logs } = await start();
    const addresses = ['10.1.2.3', '203.0.113.7', '2001:db8::7', '2001:db8:0:1:2:3:4:7', '::1'];

    for (const address of addresses) {
      const headers = {
        'x-real-ip': address,
        'x-forwarded-for': `${address}, 198.51.100.9`,
        forwarded: `for="[${address}]:4711";proto=https`,
        'x-header-nobody-listed': address,
        'user-agent': `probe/1.2 (${address})`,
      };
      expect((await fetch(`${url}/health`, { headers })).status).toBe(200);
      const body = JSON.stringify({ headers, text: `connect ECONNREFUSED ${address}:5432` });
      expect((await postJson(`${url}/v1/things/echo-error`, body, headers)).status).toBe(500);
    }

    await waitForLogs();
    const captured = logs.join('\n');
    expect(captured).toContain('could not save');
    expect(captured).toContain('connect ECONNREFUSED');
    for (const address of [...addresses, '198.51.100.9']) {
      expect(captured).not.toContain(address);
    }
  });

  it('R0-13.AC5 logs only the headers on the allow-list', async () => {
    const { url, logs } = await start();
    const kept = {
      'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) Chrome/126.0.0.0 Safari/537.36',
      origin: WEB_ORIGIN,
      'content-type': 'application/json',
    };
    await postJson(`${url}/v1/things`, '{"name":"a","count":1}', {
      ...kept,
      referer: `${WEB_ORIGIN}/people/pat`,
      'x-header-nobody-listed': 'anything',
    });

    await waitForLogs();
    const line = logs
      .map((entry) => JSON.parse(entry) as Record<string, unknown>)
      .find((entry) => entry['msg'] === 'request');
    expect(line?.['headers']).toEqual({ ...kept, 'content-length': '22' });
  });

  it('R0-13.AC5 keeps passwords, tokens, emails, phone numbers and coordinates out of the logs', async () => {
    const { url, logs } = await start();
    const secrets = {
      password: 'Hunter2-Correct-Horse',
      token: 'tok_9f8e7d6c5b4a39281706',
      email: 'pat.example@example.com',
      phone: '+447700900123',
      latitude: 51.5013642,
    };

    const response = await postJson(`${url}/v1/things/echo-error`, JSON.stringify(secrets), {
      authorization: `Bearer ${secrets.token}`,
      cookie: `session=${secrets.token}`,
      'x-contact-email': secrets.email,
      'x-contact-phone': secrets.phone,
    });
    expect(response.status).toBe(500);

    await waitForLogs();
    const captured = logs.join('\n');
    expect(captured).toContain((await problemOf(response)).requestId);
    for (const value of [
      secrets.password,
      secrets.token,
      secrets.email,
      secrets.phone,
      '7700900123',
      String(secrets.latitude),
    ]) {
      expect(captured).not.toContain(value);
    }
  });

  it.todo(
    'R0-13.AC6 answers 429 rate_limited with Retry-After once a class is exceeded, counted per person or IP across instances (blocked on R0-05: no database connection yet)',
  );

  it('R0-13.AC7 sends the security headers on /health', async () => {
    const { url } = await start();
    const response = await fetch(`${url}/health`);

    expect(response.status).toBe(200);
    expect(response.headers.get('strict-transport-security')).toMatch(
      /max-age=\d{8,}; includeSubDomains/,
    );
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(response.headers.get('referrer-policy')).toBe('no-referrer');
    const csp = response.headers.get('content-security-policy') ?? '';
    expect(csp).toContain("default-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(response.headers.get('x-powered-by')).toBeNull();
  });

  it('R0-13.AC8 allows CORS, with credentials, only for origins in WEB_ORIGINS', async () => {
    const { url } = await start({ WEB_ORIGINS: `${WEB_ORIGIN}, https://admin.example.test` });

    const preflight = await fetch(`${url}/v1/things`, {
      method: 'OPTIONS',
      headers: {
        origin: WEB_ORIGIN,
        'access-control-request-method': 'POST',
        'access-control-request-headers': 'content-type',
      },
    });
    expect(preflight.headers.get('access-control-allow-origin')).toBe(WEB_ORIGIN);
    expect(preflight.headers.get('access-control-allow-credentials')).toBe('true');

    const listed = await fetch(`${url}/health`, {
      headers: { origin: 'https://admin.example.test' },
    });
    expect(listed.headers.get('access-control-allow-origin')).toBe('https://admin.example.test');

    for (const method of ['GET', 'OPTIONS']) {
      const other = await fetch(`${url}/health`, {
        method,
        headers: {
          origin: 'https://evil.example',
          'access-control-request-method': 'GET',
        },
      });
      const corsHeaders = [...other.headers.keys()].filter((name) =>
        name.startsWith('access-control-'),
      );
      expect(corsHeaders).toEqual([]);
    }
  });

  it('R0-13.AC8 refuses to start without WEB_ORIGINS or with an origin that is not a bare origin', async () => {
    await expect(createApp({}, { logSink: () => undefined })).rejects.toThrow(/WEB_ORIGINS/);
    await expect(
      createApp({ WEB_ORIGINS: 'https://app.example.test/path' }, { logSink: () => undefined }),
    ).rejects.toThrow(/WEB_ORIGINS/);
  });

  it('R0-13.AC9 answers a body over 1 MB with 413 in Problem Details form', async () => {
    const { url } = await start();
    const big = JSON.stringify({ name: 'x'.repeat(1024 * 1024), count: 1 });
    const response = await postJson(`${url}/v1/things`, big);

    expect(response.status).toBe(413);
    const problem = await problemOf(response);
    expect(problem.code).toBe('payload_too_large');
    expect(savedThings).toBe(0);

    const justUnder = JSON.stringify({ name: 'x'.repeat(1000 * 1000), count: 1 });
    expect((await postJson(`${url}/v1/things`, justUnder)).status).toBe(201);
  });

  it.todo(
    'R0-13.AC10 round-trips a record camelCase at the edge and snake_case in the database (blocked on R0-05: no database connection yet)',
  );
});

/** The request log line is written when the response finishes; give it a tick. */
async function waitForLogs(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 20));
}
