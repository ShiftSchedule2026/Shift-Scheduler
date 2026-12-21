import type { INestApplication } from '@nestjs/common';
import { createApp } from './app.js';

type Env = Readonly<Record<string, string | undefined>>;

/** The port the API listens on, from the PORT environment variable. */
export function readPort(env: Env): number {
  const raw = env['PORT'];
  const port = raw === undefined || raw.trim() === '' ? Number.NaN : Number(raw);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error(
      `PORT must be a whole number from 0 to 65535, got ${raw === undefined ? 'nothing' : JSON.stringify(raw)}.`,
    );
  }
  return port;
}

/** The API runs under row-level security, so it never holds an address that could step around it. */
function refuseMigrationAddresses(env: Env): void {
  for (const name of ['DATABASE_MIGRATE_URL', 'DATABASE_ADMIN_URL']) {
    if (env[name] !== undefined) {
      throw new Error(`${name} is for migrations only and must not be set for the API.`);
    }
  }
}

/** Creates the API and starts listening on the port from `env`. */
export async function bootstrap(env: Env): Promise<INestApplication> {
  refuseMigrationAddresses(env);
  const port = readPort(env);
  const app = await createApp(env);
  await app.listen(port);
  return app;
}
