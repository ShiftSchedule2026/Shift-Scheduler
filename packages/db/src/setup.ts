import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';
import { migrateDatabase, roleAddresses } from './migrate.js';

/** The owner's address as migrations need it: Neon's direct host, not the pooled one. */
function ownerAddress(typed: string): URL {
  const owner = URL.parse(typed);
  if (!owner?.protocol.startsWith('postgres') || !owner.password) {
    throw new Error('That is not a postgres:// address with a password. Nothing was changed.');
  }
  owner.hostname = owner.hostname.replace('-pooler.', '.');
  owner.searchParams.delete('channel_binding');
  if (owner.searchParams.has('sslmode')) owner.searchParams.set('sslmode', 'verify-full');
  return owner;
}

/**
 * The address of each `app_` role on the same server as `owner`; on Neon the API's two are pooled.
 * Passwords come from `earlier` when it has them, so a second try after a failure keeps them.
 */
export function addressesFor(
  owner: string,
  earlier: Readonly<Record<string, string | undefined>> = {},
): Record<string, string> {
  const { href } = ownerAddress(owner);
  return Object.fromEntries(
    Object.entries(roleAddresses).map(([role, variable]) => {
      const address = new URL(href);
      address.username = role;
      address.password =
        URL.parse(earlier[variable] ?? '')?.password || randomBytes(32).toString('base64url');
      if (role !== 'app_owner' && address.hostname.endsWith('.neon.tech')) {
        address.hostname = address.hostname.replace('.', '-pooler.');
      }
      return [variable, address.href];
    }),
  );
}

/**
 * Prepares a new database: creates the roles, applies every migration and leaves the three
 * addresses in `file`, which only this user can read. The file is written first, so a password is
 * never lost once its role exists.
 */
export async function setUpDatabase(owner: string, file: string): Promise<void> {
  const earlier = existsSync(file) ? parseEnv(readFileSync(file, 'utf8')) : {};
  const addresses = addressesFor(owner, earlier);
  const lines = Object.entries(addresses).map(([name, value]) => `${name}=${value}\n`);
  writeFileSync(
    file,
    `# Secrets. Copy each one to its place (docs/runbooks/environments.md), then delete this file.\n${lines.join('')}`,
    { mode: 0o600 },
  );
  await migrateDatabase({ ...addresses, DATABASE_ADMIN_URL: ownerAddress(owner).href });
}

/** Asks for a line without showing what is typed or pasted. */
async function askHidden(question: string): Promise<string> {
  process.stdout.write(question);
  const hidden = new Writable({ write: (_chunk, _encoding, done) => done() });
  const prompt = createInterface({ input: process.stdin, output: hidden, terminal: true });
  try {
    return (await prompt.question('')).trim();
  } finally {
    prompt.close();
    process.stdout.write('\n');
  }
}

if (import.meta.main) {
  const name = process.argv[2] ?? '';
  if (!/^[a-z]+$/.test(name)) throw new Error('Usage: pnpm db:setup <environment>');
  const file = fileURLToPath(new URL(`../../../.env.${name}`, import.meta.url));
  try {
    await setUpDatabase(
      await askHidden(`Paste the ${name} database's owner address (it stays hidden), then Enter: `),
      file,
    );
    process.stdout.write(`The ${name} database is ready. Its three addresses are in ${file}\n`);
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  }
}
