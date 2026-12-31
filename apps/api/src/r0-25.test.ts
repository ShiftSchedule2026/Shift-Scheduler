import { readFileSync } from 'node:fs';
import type { JobCounts } from '@app/db';
import { fakeMonitoring } from '@app/vendors';
import { Body, Controller, Module, Post } from '@nestjs/common';
import { beforeEach, describe, expect, it } from 'vitest';
import { Public } from './access/access.js';
import { errorRateWatch } from './alerts/error-rate.js';
import { jobWatch } from './alerts/job-watch.js';
import { thresholds } from './alerts/thresholds.js';
import { createApp } from './app.js';
import { listRoutes } from './http/routes.js';
import { JsonLogger, logContext } from './logging/logger.js';
import { neverLimited } from './test-setup.js';

type Line = Record<string, unknown>;

@Controller('notes')
@Public()
class NotesController {
  @Post()
  save(@Body() body: unknown): never {
    throw new Error(`Could not save ${JSON.stringify(body)}`);
  }
}

@Module({ controllers: [NotesController] })
class NotesModule {}

const lines: Line[] = [];
const logSink = (line: string) => void lines.push(JSON.parse(line) as Line);

/** Starts the API, calls it once and stops it. */
async function call(path: string, options: RequestInit = {}, env: Record<string, string> = {}) {
  const app = await createApp(
    { WEB_ORIGINS: 'https://app.example.test', ...env },
    { imports: [NotesModule], logSink, countHit: neverLimited },
  );
  await app.listen(0);
  try {
    const response = await fetch(`${await app.getUrl()}${path}`, { method: 'POST', ...options });
    return { response, routes: listRoutes(app).map((route) => route.path) };
  } finally {
    await app.close();
    await fakeMonitoring.flush();
  }
}

beforeEach(() => {
  lines.length = 0;
  fakeMonitoring.errors.length = 0;
  fakeMonitoring.alerts.length = 0;
});

describe('R0-25 the test error', () => {
  it('R0-25.AC1 on staging it is reported with its request id and company code', async () => {
    const { response } = await call('/v1/test-error', {}, { RAILWAY_ENVIRONMENT_NAME: 'staging' });
    expect(response.status).toBe(500);
    expect(fakeMonitoring.errors).toHaveLength(1);
    expect(fakeMonitoring.errors[0]).toMatchObject({
      app: 'api',
      requestId: response.headers.get('X-Request-Id'),
      companyCode: 'K7QX3M',
      release: 'unknown',
    });
  });

  it.each(['production', 'Production', 'staging-2', 'Staging', ''])(
    'R0-25.AC1 the route does not exist when the environment is "%s"',
    async (name) => {
      const env = { RAILWAY_ENVIRONMENT_NAME: name };
      const { response, routes } = await call('/v1/test-error', {}, env);
      expect(response.status).toBe(404);
      expect(routes).not.toContain('/v1/test-error');
      expect(fakeMonitoring.errors).toEqual([]);
    },
  );

  it('R0-25.AC1 the route does not exist when the environment has no name', async () => {
    expect((await call('/v1/test-error')).response.status).toBe(404);
  });

  // By hand, once staging runs: the steps are in docs/runbooks/alerts.md.
  it.todo('R0-25.AC1 on staging it reaches PostHog within 2 minutes and alerts both founders');
});

describe('R0-25 reports and logs of a request', () => {
  const secrets = {
    password: 'hunter2-hunter2',
    token: 'aaaa-bbbb-aaaa',
    email: 'sean.murphy@example.com',
    phone: '+353 87 123 4567',
    ip: '203.0.113.77',
    latitude: 53.349805,
    longitude: -6.26031,
  };
  const request = {
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer abc.def.ghi',
      'X-Forwarded-For': '203.0.113.78',
    },
    body: JSON.stringify(secrets),
  };
  const hidden = [...Object.values(secrets).map(String), 'abc.def.ghi', '203.0.113.78'];

  it('R0-25.AC2 the report of a request full of personal data holds none of it', async () => {
    const { response } = await call('/v1/notes?email=sean.murphy@example.com', request);
    expect(response.status).toBe(500);
    expect(fakeMonitoring.errors).toHaveLength(1);
    const report = JSON.stringify(fakeMonitoring.errors);
    expect(report).toContain('Could not save');
    for (const value of hidden) expect(report).not.toContain(value);
  });

  it('R0-25.AC7 every log line has a level, time and message, and a request’s lines its id', async () => {
    const { response } = await call('/v1/notes', request);
    const requestId = response.headers.get('X-Request-Id');
    expect(lines.length).toBeGreaterThan(1);
    for (const line of lines) {
      expect(line).toMatchObject({
        level: expect.stringMatching(/^(debug|info|warn|error)$/) as string,
        time: expect.stringMatching(/^\d{4}-\d\d-\d\dT[\d:.]+Z$/) as string,
        msg: expect.any(String) as string,
      });
    }
    const ofRequest = lines.filter((line) => line['requestId'] !== undefined);
    expect(ofRequest.map((line) => line['msg'])).toEqual(['unexpected error', 'request']);
    for (const line of ofRequest) expect(line['requestId']).toBe(requestId);
    // No raw body, and nothing personal from it.
    expect(JSON.stringify(lines)).not.toContain(request.body);
    for (const line of lines) expect(line).not.toHaveProperty('body');
    for (const value of hidden) expect(JSON.stringify(lines)).not.toContain(value);
  });

  it('R0-25.AC7 a line has the company code once it is known, in the API and the worker', () => {
    for (const app of ['api', 'worker'] as const) {
      const logger = new JsonLogger(logSink, app);
      logContext.run({ requestId: 'req_1', companyCode: 'K7QX3M' }, () => logger.info('Saved'));
      logger.info('Started');
    }
    const saved = { level: 'info', msg: 'Saved', requestId: 'req_1', companyCode: 'K7QX3M' };
    expect(lines).toEqual([
      { ...saved, time: expect.any(String) as string },
      { level: 'info', msg: 'Started', time: expect.any(String) as string },
      { ...saved, time: expect.any(String) as string },
      { level: 'info', msg: 'Started', time: expect.any(String) as string },
    ]);
  });

  // By hand, with AC1's: the steps are in docs/runbooks/alerts.md.
  it.todo('R0-25.AC7 the lines show in Railway’s log view with their level and message');
});

const minute = 60_000;

describe('R0-25 job alerts', () => {
  const counts = (queue: string, waiting: number, lastFailedAt: number | null = null) =>
    ({ queue, waiting, active: 0, failed: 0, lastFailedAt }) satisfies JobCounts;
  let time = 0;
  const now = () => time;
  const told = async () => {
    await fakeMonitoring.flush();
    return fakeMonitoring.alerts.map(
      ({ alert, message }) => `${String(alert)}: ${String(message)}`,
    );
  };

  beforeEach(() => {
    time = 0;
  });

  it('R0-25.AC5 more than 100 waiting jobs for 10 minutes alerts once, naming the job', async () => {
    const watch = jobWatch(now);
    for (; time < 10 * minute; time += minute) watch([counts('send', 101), counts('tidy', 100)]);
    expect(await told()).toEqual([]);
    for (; time < 30 * minute; time += minute) watch([counts('send', 140), counts('tidy', 100)]);
    expect(await told()).toEqual([
      'jobs-waiting: [local] Job "send" has 140 jobs waiting. The threshold is more than 100 for 10 minutes.',
    ]);
  });

  it('R0-25.AC5 the 10 minutes start again after the queue was short', async () => {
    const watch = jobWatch(now);
    for (; time < 25 * minute; time += minute) {
      watch([counts('send', time % (9 * minute) === 0 ? 100 : 101)]);
    }
    expect(await told()).toEqual([]);
    for (; time < 40 * minute; time += minute) watch([counts('send', 101)]);
    expect(await told()).toHaveLength(1);
    watch([counts('send', 0)]);
    for (; time < 60 * minute; time += minute) watch([counts('send', 101)]);
    expect(await told()).toHaveLength(2);
  });

  it('R0-25.AC5 every newly failed job alerts, naming the job', async () => {
    const watch = jobWatch(now);
    watch([counts('backup', 0, 1000), counts('send', 0)]);
    expect(await told(), 'a failure from before the worker started').toEqual([]);
    watch([counts('backup', 0, 1000), counts('send', 0, 2000)]);
    watch([counts('backup', 0, 1000), counts('send', 0, 2000)]);
    expect(await told()).toEqual([
      'job-failed: [local] Job "send" failed: it ran out of tries. The threshold is 1 failed job.',
    ]);
    // The old failure was deleted in the same minute, so the number of failed jobs is the same.
    watch([counts('backup', 0, 3000), counts('send', 0, null)]);
    expect(await told()).toHaveLength(2);
    expect((await told())[1]).toContain('"backup"');
  });
});

describe('R0-25 error rate', () => {
  const alerts = async () => {
    await fakeMonitoring.flush();
    return fakeMonitoring.alerts;
  };

  it('R0-25.AC6 too many errors alert once, with the rate and the threshold', async () => {
    let time = 0;
    const watch = errorRateWatch(() => time);
    const answer = (status: number, times: number) => {
      for (let i = 0; i < times; i++) watch(status);
    };
    answer(500, 9);
    expect(await alerts(), 'few errors on a quiet API').toEqual([]);
    answer(200, 191);
    answer(404, 100);
    answer(500, 6);
    expect(await alerts(), 'under 5%').toEqual([]);
    answer(500, 20);
    expect(await alerts()).toEqual([
      expect.objectContaining({
        alert: 'error-rate',
        message:
          "[local] API error rate: 5.2% of one instance's answers in the last 5 minutes were errors (16 of 307). The threshold is 5%, with at least 10 errors.",
      }),
    ]);
    // Old errors stop counting, so it can alert again.
    time = 6 * minute;
    answer(200, 1);
    answer(500, 10);
    expect(await alerts()).toHaveLength(2);
  });

  it('R0-25.AC6 the API counts its own answers', async () => {
    const app = await createApp(
      { WEB_ORIGINS: 'https://app.example.test' },
      { imports: [NotesModule], logSink, countHit: neverLimited },
    );
    await app.listen(0);
    try {
      const url = `${await app.getUrl()}/v1/notes`;
      for (let i = 0; i < 10; i++) await fetch(url, { method: 'POST', body: '{}' });
      expect((await alerts()).map(({ alert }) => alert)).toEqual(['error-rate']);
    } finally {
      await app.close();
    }
  });
});

describe('R0-25 failed sign-ins', () => {
  // The security events come with R0-09, which now has this criterion as R0-09.AC12.
  it.todo('R0-25.AC4 too many failed sign-ins raise an alert');
});

describe('R0-25 the runbook', () => {
  const runbook = readFileSync(
    new URL('../../../docs/runbooks/alerts.md', import.meta.url),
    'utf8',
  );
  const sections = new Map(
    runbook
      .split(/^### /m)
      .slice(1)
      .map((section) => [section.split('\n')[0] ?? '', section]),
  );

  it('R0-25.AC8 lists every alert with its threshold, what it means and what to check first', () => {
    expect([...sections.keys()]).toEqual(expect.arrayContaining(['new-error']));
    for (const name of Object.keys(thresholds)) expect(sections.keys()).toContain(name);
    for (const [name, section] of sections) {
      for (const part of ['**Threshold:**', '**Usually means:**', '**Check first:**']) {
        expect(section, `${name} ${part}`).toContain(part);
      }
    }
  });

  it('R0-25.AC8 gives the thresholds the code uses', () => {
    const { 'error-rate': rate, 'jobs-waiting': waiting } = thresholds;
    expect(sections.get('error-rate')).toContain(
      `more than ${rate.overPercent}% of one API instance's answers in ${rate.minutes} minutes, and at least ${rate.atLeast} errors`,
    );
    expect(sections.get('jobs-waiting')).toContain(
      `more than ${waiting.over} jobs waiting for ${waiting.minutes} minutes`,
    );
  });
});
