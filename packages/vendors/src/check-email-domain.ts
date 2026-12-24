import { resendApi } from './resend.js';

type Env = Readonly<Record<string, string | undefined>>;

interface Domain {
  name: string;
  status?: string;
  open_tracking?: boolean;
  click_tracking?: boolean;
}

/**
 * Fails unless the domain we send from has open and click tracking off (R0-21.AC9). Resend sets both
 * for a whole domain, and only a key with full access can read them. It is run by hand:
 * docs/runbooks/environments.md, Email and SMS.
 */
export async function checkEmailDomain(env: Env, host = resendApi): Promise<void> {
  const key = env['RESEND_FULL_ACCESS_KEY'];
  if (!key) throw new Error('RESEND_FULL_ACCESS_KEY is not set.');
  const name = env['EMAIL_FROM_ADDRESS']?.split('@')[1];
  if (!name) throw new Error('EMAIL_FROM_ADDRESS is not set.');

  const response = await fetch(`${host}/domains?limit=100`, {
    headers: { Authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Resend answered ${response.status}.`);
  const { data } = (await response.json()) as { data: Domain[] };
  const domain = data.find((each) => each.name === name);
  if (!domain) throw new Error(`${name} is not in this Resend account.`);
  // Off means `false`: a setting that is missing was not checked.
  const on = (['open_tracking', 'click_tracking'] as const).filter((it) => domain[it] !== false);
  if (on.length > 0) throw new Error(`Turn these off for ${name} in Resend: ${on.join(', ')}.`);
}

if (import.meta.main) {
  await checkEmailDomain(process.env);
  process.stdout.write('Open and click tracking are off.\n');
}
