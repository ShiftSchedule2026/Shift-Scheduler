import { z } from 'zod';

type Env = Readonly<Record<string, string | undefined>>;

const text = z.string('is missing').trim();

// The API runs under row-level security, so it never holds an address that could step around it.
const migrationsOnly = z
  .undefined('is for migrations only and must not be set for the API')
  .optional();

const port = text
  .regex(/^\d+$/, 'must be a whole number from 0 to 65535')
  .transform(Number)
  .refine((number) => number <= 65535, 'must be a whole number from 0 to 65535');

/** Every environment variable the API reads (.env.example). Messages never repeat a value. */
export const envSchema = z.object({
  PORT: port,
  WEB_ORIGINS: text
    .transform((list) => list.split(',').flatMap((item) => item.trim() || []))
    .refine(
      (origins) => origins.length > 0 && origins.every(isOrigin),
      'must list bare web app origins like https://app.example.com, comma-separated',
    ),
  CLIENT_IP_HEADER: text.regex(/^[a-z0-9-]+$/i, 'must be the name of one header').optional(),
  DATABASE_URL: text.refine(isPostgres, 'must be a postgres:// address'),
  DATABASE_AUTH_URL: text.refine(
    (value) => isPostgres(value) && new URL(value).username === 'app_auth',
    'must be a postgres:// address that signs in as app_auth',
  ),
  // Signs session cookies and hashes emailed codes. A new one signs everyone out.
  BETTER_AUTH_SECRET: text.min(32, 'must be at least 32 characters'),
  DATABASE_MIGRATE_URL: migrationsOnly,
  DATABASE_ADMIN_URL: migrationsOnly,
  // Without a provider's key, its messages stay in memory (packages/vendors).
  RESEND_API_KEY: text.optional(),
  EMAIL_FROM_ADDRESS: z.email('must be an email address').optional(),
  BREVO_API_KEY: text.optional(),
  SMS_SENDER_NAME: text.regex(/^[a-z0-9]{1,11}$/i, 'must be 1 to 11 letters and digits').optional(),
  OUTBOX_PORT: port.optional(),
});

/** A provider with a key also needs to know who its messages are from. */
function needSenders(
  env: {
    [name in 'RESEND_API_KEY' | 'EMAIL_FROM_ADDRESS' | 'BREVO_API_KEY' | 'SMS_SENDER_NAME']?:
      string | undefined;
  },
  context: z.RefinementCtx,
): void {
  const missing = (name: string, key: string) =>
    context.addIssue({ code: 'custom', path: [name], message: `is missing: ${key} needs it` });
  if (env.RESEND_API_KEY && !env.EMAIL_FROM_ADDRESS)
    missing('EMAIL_FROM_ADDRESS', 'RESEND_API_KEY');
  if (env.BREVO_API_KEY && !env.SMS_SENDER_NAME) missing('SMS_SENDER_NAME', 'BREVO_API_KEY');
}

/** A message links to the web app, whose address the worker otherwise does without. */
function needWebAddress(
  env: { RESEND_API_KEY?: string | undefined; WEB_ORIGINS?: string[] | undefined },
  context: z.RefinementCtx,
): void {
  if (env.RESEND_API_KEY && !env.WEB_ORIGINS) {
    const message = 'is missing: RESEND_API_KEY needs it';
    context.addIssue({ code: 'custom', path: ['WEB_ORIGINS'], message });
  }
}

/** What the API process checks before it starts. */
export const apiEnvSchema = envSchema.superRefine(needSenders);

/** What the worker process reads: it answers no calls, but it sends messages. */
export const workerEnvSchema = envSchema
  .pick({
    DATABASE_URL: true,
    DATABASE_MIGRATE_URL: true,
    DATABASE_ADMIN_URL: true,
    RESEND_API_KEY: true,
    EMAIL_FROM_ADDRESS: true,
    BREVO_API_KEY: true,
    SMS_SENDER_NAME: true,
    OUTBOX_PORT: true,
  })
  .extend({ WEB_ORIGINS: envSchema.shape.WEB_ORIGINS.optional() })
  .superRefine(needSenders)
  .superRefine(needWebAddress);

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
