import { type HealthResponse, healthResponseSchema } from '@app/contracts';
import { describe, expect, expectTypeOf, it } from 'vitest';
import { bootstrap, readPort } from './bootstrap.js';

describe('R0-01 API skeleton', () => {
  it('R0-01.AC6 answers GET /health with 200 and {"status":"ok"}', async () => {
    const app = await bootstrap({ PORT: '0', WEB_ORIGINS: 'http://localhost:3000' });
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
    expect(readPort({ PORT: '4123' })).toBe(4123);
    expect(() => readPort({})).toThrow(/PORT/);
    expect(() => readPort({ PORT: 'eighty' })).toThrow(/PORT/);
    expect(() => readPort({ PORT: '70000' })).toThrow(/PORT/);

    const app = await bootstrap({ PORT: '0', WEB_ORIGINS: 'http://localhost:3000' });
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
