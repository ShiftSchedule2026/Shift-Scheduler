import type { INestApplication } from '@nestjs/common';
import { createApp } from './app.js';
import { envSchema, readEnv } from './env.js';

type Env = Readonly<Record<string, string | undefined>>;

/** Checks the environment, then creates the API and starts listening on its port. */
export async function bootstrap(env: Env): Promise<INestApplication> {
  const { PORT } = readEnv(envSchema, env);
  const app = await createApp(env);
  await app.listen(PORT);
  return app;
}
