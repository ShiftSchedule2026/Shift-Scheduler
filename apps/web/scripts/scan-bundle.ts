// Fails when the code sent to browsers holds a secret or a server-only variable (NFR-SEC-02).
// Usage: node scripts/scan-bundle.ts <directory>. Every `pnpm build` of the web app ends with it.
import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const [directory = '.next/static'] = process.argv.slice(2);

const secrets: [name: string, pattern: RegExp][] = [
  ['private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['AWS key', /\b(AKIA|ASIA)[A-Z0-9]{16}\b/],
  ['Stripe key', /\b[sr]k_(live|test)_\w{16,}/],
  ['Stripe webhook secret', /\bwhsec_\w{16,}/],
  ['Resend key', /\bre_\w{8}_\w{16,}/],
  ['database address', /\bpostgres(ql)?:\/\/[^\s"'`:]+:[^\s"'`@]+@/],
  ['Neon password', /\bnpg_\w{12,}/],
  ['PostHog personal key', /\bph[xs]_\w{32,}/],
  ['GitHub token', /\b(gh[pousr]_\w{36,}|github_pat_\w{36,})/],
  ['signed token', /\beyJ[\w-]{10,}\.eyJ[\w-]{10,}\.[\w-]{10,}/],
];

/** Next.js's own names, and the variables it writes in on purpose. */
const isPublic = (name: string) => /^(NEXT_|__NEXT_|NODE_ENV$)/.test(name);
const variable = /\benv(?:\.([A-Z]\w*)|\[["'`]([A-Z]\w*)["'`]\])/g;

// A value may end up in the bundle without its name, through a config file.
const examples = ['.env.example', '.env.migrate.example'].map((file) =>
  readFileSync(join(import.meta.dirname, '../../..', file), 'utf8'),
);
const serverOnly = Object.entries(process.env).filter(
  ([name, value = '']) =>
    !isPublic(name) &&
    value.length >= 8 &&
    (/KEY|SECRET|TOKEN|PASSWORD/.test(name) ||
      examples.some((text) => text.split('\n').some((line) => line.startsWith(`${name}=`)))),
);

const files = globSync('**/*.{js,css,json,map,html,txt}', { cwd: directory });
const found: string[] = [];
for (const file of files) {
  const source = readFileSync(join(directory, file), 'utf8');
  for (const [name, pattern] of secrets) if (pattern.test(source)) found.push(`${file}: ${name}`);
  for (const [, dotted, quoted] of source.matchAll(variable)) {
    const name = dotted ?? quoted ?? '';
    if (!isPublic(name)) found.push(`${file}: reads the server-only variable ${name}`);
  }
  for (const [name, value = ''] of serverOnly) {
    if (source.includes(value)) found.push(`${file}: holds the value of ${name}`);
  }
}

// Never prints what it found, only what kind and where: CI logs are kept.
if (!files.some((file) => file.endsWith('.js'))) found.push(`No scripts to scan in ${directory}`);
if (found.length > 0) {
  console.error(found.join('\n'));
  process.exit(1);
}
process.stdout.write(`Bundle scan: ${files.length} files, nothing that should stay private.\n`);
