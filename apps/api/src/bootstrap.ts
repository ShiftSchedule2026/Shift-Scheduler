import type { INestApplication } from '@nestjs/common';
import { createApp } from './app.js';
import { apiEnvSchema, readEnv } from './env.js';
import { serveOutbox } from './messages/outbox-page.js';

type Env = Readonly<Record<string, string | undefined>>;

/** Checks the environment, then creates the API and starts listening on its port. */
export async function bootstrap(env: Env): Promise<INestApplication> {
  const { PORT, OUTBOX_PORT } = readEnv(apiEnvSchema, env);
  const app = await createApp(env);
  await app.listen(PORT);
  if (OUTBOX_PORT !== undefined) serveOutbox(OUTBOX_PORT);
  return app;
}
