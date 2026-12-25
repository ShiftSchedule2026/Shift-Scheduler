import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { type HealthResponse, healthResponseSchema } from '@app/contracts';
import { describe, expect, expectTypeOf, it } from 'vitest';
import { bootstrap } from './bootstrap.js';
import { envSchema, readEnv } from './env.js';

const env = {
  PORT: '0',
  WEB_ORIGINS: 'http://localhost:3000',
  DATABASE_URL: 'postgres://app_api:app_api@localhost:5433/shift_scheduler',
  DATABASE_AUTH_URL: 'postgres://app_auth:app_auth@localhost:5433/shift_scheduler',
  BETTER_AUTH_SECRET: 'local-local-local-local-local-local',
};

describe('R0-01 API skeleton', () => {
  it('R0-01.AC6 answers GET /health with 200 and {"status":"ok"}', async () => {
    const app = await bootstrap(env);
    try {
      const response = await fetch(`${await app.getUrl()}/health`);

      expect(response.status).toBe(200);
      const body: unknown = await response.json();
      expect(body).toEqual({ status: 'ok' });
      expect(healthResponseSchema.safeParse(body).success).toBe(true);
    } finally {
      await app.close();
    }
  });

  it('R0-01.AC6 reads its port from the PORT environment variable', async () => {
    const readPort = (PORT?: string) => readEnv(envSchema, { ...env, PORT }).PORT;
    expect(readPort('4123')).toBe(4123);
    for (const bad of [undefined, 'eighty', '70000']) {
      expect(() => readPort(bad)).toThrow(/^PORT /);
    }

    const app = await bootstrap(env);
    try {
      const port = Number(new URL(await app.getUrl()).port);
      expect(port).toBeGreaterThan(0);
    } finally {
      await app.close();
    }
  });

  it('R0-01.AC5 sees the HealthResponse type exported by @app/contracts', () => {
    expectTypeOf<HealthResponse>().toEqualTypeOf<{ status: 'ok' }>();
  });
});

describe('R0-05 database addresses', () => {
  it.each(['DATABASE_MIGRATE_URL', 'DATABASE_ADMIN_URL'])(
    'R0-05.AC9 the API refuses to start when it is given %s, without printing its value',
    async (name) => {
      const failure = await bootstrap({ ...env, [name]: 'postgres://x:secret@y' }).then(
        () => 'started',
        (error: unknown) => String(error),
      );
      expect(failure).toContain(name);
      expect(failure).not.toContain('secret');
    },
  );
});

describe('R0-03 startup checks', () => {
  const problem = (changes: Record<string, string | undefined>) => {
    try {
      readEnv(envSchema, { ...env, ...changes });
      return 'accepted';
    } catch (error) {
      return error instanceof Error ? error.message : String(error);
    }
  };

  it.each(['PORT', 'WEB_ORIGINS', 'DATABASE_URL', 'DATABASE_AUTH_URL', 'BETTER_AUTH_SECRET'])(
    'R0-03.AC4 a missing or empty %s is named, and nothing else is said',
    async (name) => {
      expect(problem({ [name]: undefined })).toBe(`${name} is missing.`);
      expect(problem({ [name]: ' ' })).toBe(`${name} is missing.`);
      await expect(bootstrap({ ...env, [name]: undefined })).rejects.toThrow(name);
    },
  );

  it('R0-03.AC4 names every variable that is wrong and never prints a value', () => {
    const bad = {
      PORT: 'hunter2',
      WEB_ORIGINS: 'https://hunter2.example.test/path',
      CLIENT_IP_HEADER: 'x real hunter2',
      DATABASE_URL: 'mysql://app_api:hunter2@db.example.test/app',
      DATABASE_AUTH_URL: 'postgres://app_owner:hunter2@db.example.test/app',
      BETTER_AUTH_SECRET: 'hunter2',
      DATABASE_MIGRATE_URL: 'postgres://app_owner:hunter2@db.example.test/app',
      DATABASE_ADMIN_URL: 'postgres://admin:hunter2@db.example.test/app',
    };
    const message = problem(bad);
    expect(message.split('\n').map((line) => line.split(' ')[0])).toEqual(Object.keys(bad));
    expect(message).not.toContain('hunter2');
  });

  it('R0-03.AC4 accepts what .env.example sets', () => {
    const example = parseEnv(
      readFileSync(new URL('../../../.env.example', import.meta.url), 'utf8'),
    );
    expect(problem(example)).toBe('accepted');
  });
});
