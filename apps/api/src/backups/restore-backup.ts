import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { text } from 'node:stream/consumers';
import { readBackup } from '@app/vendors/backups';
import { InvalidEnv, readEnv, restoreEnvSchema } from '../env.js';
import { postgresTool } from './postgres-tool.js';

/** The rows of every table, one `schema.table|rows` a line. */
const countRows = `
  select format('%I.%I', table_schema, table_name),
         (regexp_match(query_to_xml(format('select count(*) as n from %I.%I', table_schema, table_name),
                                    false, true, '')::text, '<n>(\\d+)</n>'))[1]
  from information_schema.tables
  where table_type = 'BASE TABLE' and table_schema not in ('pg_catalog', 'information_schema')
  order by 1`;

async function psql(address: string, ...commands: string[]): Promise<string> {
  const run = postgresTool('psql', address, [
    '--no-psqlrc',
    '--quiet',
    '--tuples-only',
    '--no-align',
    '--set=ON_ERROR_STOP=1',
    ...commands.map((command) => `--command=${command}`),
  ]);
  run.stdin.end();
  return text(run.output());
}

/** Neon's own administrator sets these in every database, and nobody else may. They touch no table of ours. */
const isNeons = (entry: string) => / DEFAULT ACL .* cloud_admin$/.test(entry);

/** Restores the dump that `open` reads into the database at `address`, without what is Neon's own. */
async function restoreDump(open: () => AsyncIterable<Uint8Array>, address: string) {
  const list = postgresTool('pg_restore', null, ['--list']);
  const [entries] = await Promise.all([
    text(list.output()),
    // It stops reading after the list, at the start of the dump.
    pipeline(open(), list.stdin).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== 'EPIPE') throw error;
    }),
  ]);
  const ours = entries.split('\n').filter((entry) => !isNeons(entry));

  const folder = await mkdtemp(join(tmpdir(), 'restore-'));
  try {
    const file = join(folder, 'list');
    await writeFile(file, ours.join('\n'));
    const args = ['--exit-on-error', `--use-list=${file}`];
    const restore = postgresTool('pg_restore', address, args, 120);
    await Promise.all([pipeline(open(), restore.stdin), text(restore.output())]);
  } finally {
    await rm(folder, { recursive: true });
  }
}

/**
 * Restores a backup into a new database, `restored`, on a separate branch, beside the database the
 * branch came with, and compares the rows of every table in the two. Returns what it found as lines.
 * How and when: docs/runbooks/restore.md.
 */
export async function restoreBackup(env: NodeJS.ProcessEnv, date?: string): Promise<string[]> {
  const { RESTORE_DATABASE_URL: source, BACKUP_DATABASE_URL: live } = readEnv(
    restoreEnvSchema,
    env,
  );
  if (new URL(source).host === new URL(live).host) {
    throw new Error(
      'RESTORE_DATABASE_URL is the live database. Give the address of another branch.',
    );
  }
  const target = new URL(source);
  target.pathname = '/restored';
  const start = Date.now();

  // The tables belong to app_owner, so the one who restores them must be able to hand them over.
  await psql(source, 'create database restored', 'grant app_owner to current_user');
  await psql(
    target.href,
    'grant create on database restored to app_owner',
    'grant usage, create on schema public to app_owner',
  );
  const name = await readBackup((open) => restoreDump(open, target.href), date);
  const seconds = Math.round((Date.now() - start) / 1000);

  const counts = async (address: string) =>
    new Map(
      (await psql(address, countRows))
        .trim()
        .split('\n')
        .map((line) => line.split('|') as [string, string]),
    );
  const [before, after] = [await counts(source), await counts(target.href)];
  const tables = [...new Set([...before.keys(), ...after.keys()])].sort();
  const different = tables.filter((table) => before.get(table) !== after.get(table));
  return [
    ...tables.map(
      (table) =>
        `${different.includes(table) ? 'DIFFERENT' : 'same     '} ${table}: ${before.get(table) ?? 'no table'} on the branch, ${after.get(table) ?? 'no table'} restored`,
    ),
    `Restored ${name} in ${seconds} seconds. ${tables.length} tables, ${different.length} different.`,
  ];
}

if (import.meta.main) {
  try {
    const lines = await restoreBackup(process.env, process.argv[2]);
    process.stdout.write(`${lines.join('\n')}\n`);
  } catch (error) {
    if (!(error instanceof InvalidEnv)) throw error;
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  }
}
