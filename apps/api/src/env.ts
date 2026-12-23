import { z } from 'zod';

type Env = Readonly<Record<string, string | undefined>>;

const text = z.string('is missing').trim();

// The API runs under row-level security, so it never holds an address that could step around it.
const migrationsOnly = z
  .undefined('is for migrations only and must not be set for the API')
  .optional();

/** Every environment variable the API reads (.env.example). Messages never repeat a value. */
export const envSchema = z.object({
  PORT: text
    .regex(/^\d+$/, 'must be a whole number from 0 to 65535')
    .transform(Number)
    .refine((port) => port <= 65535, 'must be a whole number from 0 to 65535'),
  WEB_ORIGINS: text
    .transform((list) => list.split(',').flatMap((item) => item.trim() || []))
    .refine(
      (origins) => origins.length > 0 && origins.every(isOrigin),
      'must list bare web app origins like https://app.example.com, comma-separated',
    ),
  CLIENT_IP_HEADER: text.regex(/^[a-z0-9-]+$/i, 'must be the name of one header').optional(),
  DATABASE_URL: text.refine(isPostgres, 'must be a postgres:// address'),
  DATABASE_MIGRATE_URL: migrationsOnly,
  DATABASE_ADMIN_URL: migrationsOnly,
});

/** What the worker process reads: it answers no calls, so it needs the database alone. */
export const workerEnvSchema = envSchema.pick({
  DATABASE_URL: true,
  DATABASE_MIGRATE_URL: true,
  DATABASE_ADMIN_URL: true,
});

/** The environment does not fit its schema. The message names each variable, never its value. */
export class InvalidEnv extends Error {}

/** Checks `env` against the schema, or a part of it. An empty variable counts as missing. */
export function readEnv<T extends z.ZodType>(schema: T, env: Env): z.output<T> {
  const result = schema.safeParse(
    Object.fromEntries(Object.entries(env).filter(([, value]) => value?.trim())),
  );
  if (result.success) return result.data;
  throw new InvalidEnv(
    result.error.issues.map(({ path, message }) => `${String(path[0])} ${message}.`).join('\n'),
  );
}

function isOrigin(value: string): boolean {
  return URL.parse(value)?.origin === value;
}

function isPostgres(value: string): boolean {
  return ['postgres:', 'postgresql:'].includes(URL.parse(value)?.protocol ?? '');
}
