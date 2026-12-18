import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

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

/** Creates the API and starts listening on the port from `env`. */
export async function bootstrap(env: Env): Promise<INestApplication> {
  const port = readPort(env);
  const app = await NestFactory.create(AppModule);
  await app.listen(port);
  return app;
}
