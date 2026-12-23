import { z } from 'zod';

/** Every environment variable the web app reads (.env.example). Messages never repeat a value. */
const envSchema = z.object({
  CATALOGUE_ENABLED: z.literal('true', 'must be "true" or empty').optional(),
  NEXT_PUBLIC_API_URL: z
    .string()
    .refine(
      (value) => URL.parse(value)?.origin === value,
      "must be the API's bare origin like https://api.example.com",
    )
    .optional(),
});

/** What is wrong with `env`, one line for each variable, or nothing. */
export function envProblems(env: Readonly<Record<string, string | undefined>>): string[] {
  const set = Object.fromEntries(Object.entries(env).filter(([, value]) => value?.trim()));
  const { error } = envSchema.safeParse(set);
  return (error?.issues ?? []).map(({ path, message }) => `${String(path[0])} ${message}.`);
}

/** Stops the server when a variable is wrong, naming it. */
export function stopOnBadEnv(): void {
  const problems = envProblems(process.env);
  if (problems.length === 0) return;
  process.stderr.write(`${problems.join('\n')}\n`);
  process.exit(1);
}
