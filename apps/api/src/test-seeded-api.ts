import { seed, seedDatabase } from '@app/db/seed';
import { createTestDatabase } from '@app/db/test/test-database';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { vi } from 'vitest';
import { type CreateAppOptions, createApp } from './app.js';
import { neverLimited } from './test-setup.js';
import { signInAs, webOrigin } from './test-visitor.js';

/** The API on a database of its own that holds the seed companies. `stop()` ends both. */
export async function seededApi(prefix: string, options: CreateAppOptions = {}) {
  const database = await createTestDatabase(prefix);
  // `@app/db` reads it on first use, which is after this.
  vi.stubEnv('DATABASE_URL', database.env['DATABASE_URL']);
  await seedDatabase(database.env);
  const admin = await database.connect(database.env['DATABASE_ADMIN_URL']);
  const running: NestExpressApplication[] = [];

  /** Starts another instance of the API on the same database. */
  async function start(own: CreateAppOptions = {}) {
    const app = await createApp(
      {
        WEB_ORIGINS: webOrigin,
        CLIENT_IP_HEADER: 'x-real-ip',
        DATABASE_AUTH_URL: database.env['DATABASE_AUTH_URL'],
        BETTER_AUTH_SECRET: 'local-local-local-local-local-local',
      },
      { logSink: () => undefined, countHit: neverLimited, ...options, ...own },
    );
    running.push(app);
    await app.listen(0);
    return { app, url: await app.getUrl() };
  }
  const { app, url } = await start();

  return {
    admin,
    app,
    url,
    start,
    /** A browser in which this person is signed in. */
    signIn: (...who: Parameters<typeof seed.as>) => signInAs(seed.as(...who), seed.password, url),
    async stop() {
      for (const one of running) await one.close();
      vi.unstubAllEnvs();
      await database.drop();
    },
  };
}
