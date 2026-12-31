import { once } from 'node:events';
import { createServer, type Server, type Socket } from 'node:net';
import type { AddressInfo } from 'node:net';
import { type Problem, problemSchema } from '@app/contracts';
import { createTestDatabase, inDatabase, noDatabase } from '@app/db/test/test-database';
import type { INestApplication } from '@nestjs/common';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app.js';

let app: INestApplication;
let url: string;

beforeAll(async () => {
  app = await createApp(
    { WEB_ORIGINS: 'https://app.example.test' },
    {
      logSink: () => undefined,
      // The rate limits count in the database, so a check that used them could not answer.
      countHit: () => Promise.reject(new Error('The database is down.')),
    },
  );
  await app.listen(0);
  url = await app.getUrl();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

afterAll(async () => {
  await app.close();
});

async function ready() {
  const started = performance.now();
  const response = await fetch(`${url}/health/ready`);
  const text = await response.text();
  return { response, text, milliseconds: performance.now() - started };
}

/** The whole answer when it is not ready: nothing in it says what failed, or where. */
async function expectNotReady() {
  const { response, text, milliseconds } = await ready();
  expect(response.status).toBe(503);
  expect(milliseconds).toBeLessThan(1000);
  expect(response.headers.get('content-type')).toBe('application/problem+json; charset=utf-8');
  const problem: Problem = problemSchema.parse(JSON.parse(text));
  expect(JSON.parse(text)).toEqual({
    type: 'urn:shift-scheduler:problem:service_unavailable',
    title: 'The service is not available right now',
    status: 503,
    code: 'service_unavailable',
    requestId: problem.requestId,
  });
  expect([...response.headers.keys()]).not.toContain('server');
  expect(response.headers.get('x-powered-by')).toBeNull();
}

/** A server that takes connections and never says anything, as a database that hangs does. */
async function silentServer(): Promise<{ server: Server; sockets: Socket[]; address: string }> {
  const sockets: Socket[] = [];
  const server = createServer((socket) => {
    socket.on('error', () => undefined);
    sockets.push(socket);
  }).listen(0, 'localhost');
  await once(server, 'listening');
  const { port } = server.address() as AddressInfo;
  return { server, sockets, address: `postgres://app_api:hunter2@localhost:${port}/app` };
}

describe('R0-27 the deep health check', () => {
  it('R0-27.AC3 answers 503 with Problem Details when nothing listens at the database address', async () => {
    const { server, address } = await silentServer();
    await new Promise((resolve) => server.close(resolve));
    vi.stubEnv('DATABASE_URL', address);
    await expectNotReady();
  });

  it('R0-27.AC3 answers 503 within 1 second when the database hangs, on one connection for all callers', async () => {
    const { server, sockets, address } = await silentServer();
    vi.stubEnv('DATABASE_URL', address);
    try {
      await Promise.all(Array.from({ length: 20 }, expectNotReady));
      expect(sockets).toHaveLength(1);
      // Asked again later, it looks again.
      await expectNotReady();
      expect(sockets).toHaveLength(2);
    } finally {
      for (const socket of sockets) socket.destroy();
      server.close();
    }
  });

  it('R0-27.AC3 plain /health still answers 200 while the database is down', async () => {
    vi.stubEnv('DATABASE_URL', 'postgres://app_api:hunter2@localhost:1/app');
    const response = await fetch(`${url}/health`);
    expect(response.status).toBe(200);
  });

  describe.skipIf(noDatabase)('with a database', () => {
    let database: Awaited<ReturnType<typeof createTestDatabase>>;

    beforeAll(async () => {
      database = await createTestDatabase('r0_27');
    }, 60_000);

    afterAll(async () => {
      await database.drop();
    });

    it('R0-27.AC3 answers 200 within 1 second, and says nothing but ok', async () => {
      vi.stubEnv('DATABASE_URL', database.env['DATABASE_URL']);
      const { response, text, milliseconds } = await ready();
      expect(response.status).toBe(200);
      expect(milliseconds).toBeLessThan(1000);
      expect(text).toBe('{"status":"ok"}');
    });

    it('R0-27.AC3 answers 503 when the database answers but has no job queue', async () => {
      vi.stubEnv('DATABASE_URL', inDatabase(database.env['DATABASE_URL'], 'template1'));
      await expectNotReady();
    });
  });
});
