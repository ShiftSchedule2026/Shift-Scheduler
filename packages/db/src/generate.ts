// Usage: pnpm db:generate <ticket id>_<what> [--custom]
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { addForceRls } from './force-rls.js';

const folder = 'migrations';
const [name = '', ...flags] = process.argv.slice(2);
if (!/^[A-Z][A-Z0-9]*-\d+_[a-z0-9_]+$/.test(name)) {
  console.error('Usage: pnpm db:generate <ticket id>_<what>, such as R0-06_tenancy_tables');
  process.exit(1);
}

const before = new Set(readdirSync(folder));
execFileSync('drizzle-kit', ['generate', '--name', name, ...flags], { stdio: 'inherit' });

for (const file of readdirSync(folder)) {
  if (before.has(file) || !file.endsWith('.sql')) continue;
  const path = `${folder}/${file}`;
  writeFileSync(path, addForceRls(readFileSync(path, 'utf8')));
}
