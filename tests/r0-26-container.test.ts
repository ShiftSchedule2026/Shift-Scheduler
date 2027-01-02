import { spawnSync } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { readText, repoRoot } from './helpers.js';

// A backup made and restored by the API's own image, on the Postgres version that Neon runs. Only
// the bucket is a fake. CI's `container` job builds the image; on a laptop:
// docker build -t api -f apps/api/Dockerfile . && API_IMAGE=api pnpm vitest run tests/r0-26-container.test.ts
const image = process.env.API_IMAGE ?? '';
const postgres = `r0-26-${randomUUID().slice(0, 8)}`;

function run(command: string, args: string[], env: Record<string, string> = {}, input = '') {
  const { status, stdout, stderr } = spawnSync(command, args, {
    cwd: repoRoot,
    encoding: 'utf8',
    env: { ...process.env, ...env },
    input,
  });
  expect(status, `${command} ${args[0] ?? ''}: ${stderr}${stdout}`).toBe(0);
  return stdout.trim();
}

const sql = (user: string, database: string, text: string) =>
  run(
    'docker',
    ['exec', '-i', postgres, 'psql', '-XqAt', '-v', 'ON_ERROR_STOP=1', '-U', user, database],
    {},
    text,
  );

/** The statements the runbook has the founder run, so that what it says is what is tested. */
const backupRole = /```sql\n(create role app_backup[\s\S]*?)```/.exec(
  readText('docs/runbooks/restore.md'),
)?.[1];

describe.skipIf(!image)('R0-26 the image', () => {
  it('R0-26.AC1 has pg_dump for Neon’s Postgres 18, and the certificates to know Neon by', () => {
    const inside = (...args: string[]) => run('docker', ['run', '--rm', image, ...args]);
    expect(inside('pg_dump', '--version')).toMatch(/^pg_dump \(PostgreSQL\) 18\./);
    expect(inside('grep', '-c', 'BEGIN CERTIFICATE', '/etc/ssl/cert.pem')).toMatch(/^[1-9]\d+$/);
  });
});

describe.skipIf(!image)('R0-26 a backup restored by the image', { timeout: 240_000 }, () => {
  beforeAll(() => {
    run('docker', [
      ...['run', '--detach', '--name', postgres, '--publish', '127.0.0.1::5432'],
      ...['--env', 'POSTGRES_PASSWORD=postgres', 'postgres:18'],
    ]);
    // Over TCP: while it sets itself up, Postgres answers on its socket only.
    run('docker', [
      ...['exec', postgres, 'sh', '-c'],
      'for i in $(seq 60); do pg_isready -qh 127.0.0.1 && exit 0; sleep 1; done; exit 1',
    ]);
    // The same rights as Neon's own administrator, which is no superuser.
    sql(
      'postgres',
      'postgres',
      `create role neondb_owner login createdb createrole bypassrls password 'postgres';
       grant pg_read_all_data to neondb_owner with admin option;
       create database neondb owner neondb_owner;`,
    );
    // Neon puts these in every database. Only its own administrator may make them again.
    sql(
      'postgres',
      'neondb',
      `create role cloud_admin superuser;
       create role neon_superuser;
       alter default privileges for role cloud_admin in schema public
         grant all on tables to neon_superuser with grant option;
       alter default privileges for role cloud_admin in schema public
         grant all on sequences to neon_superuser with grant option;`,
    );
    const port = run('docker', ['port', postgres, '5432']).split(':').at(-1) ?? '';
    const address = (role: string, password = role) =>
      `postgres://${role}:${password}@127.0.0.1:${port}/neondb`;
    const databases = {
      DATABASE_ADMIN_URL: address('neondb_owner', 'postgres'),
      DATABASE_MIGRATE_URL: address('app_owner'),
      DATABASE_URL: address('app_api'),
      DATABASE_AUTH_URL: address('app_auth'),
    };
    run('pnpm', ['db:migrate'], databases);
    run('pnpm', ['db:seed'], databases);
    expect(backupRole).toBeDefined();
    sql('neondb_owner', 'neondb', backupRole ?? '');
    sql('neondb_owner', 'neondb', `alter role app_backup password 'app_backup'`);
  }, 240_000);

  afterAll(() => void spawnSync('docker', ['rm', '--force', '--volumes', postgres]));

  it('R0-26.AC6 has every row of every table, the same owners and the same policies', () => {
    const settings = {
      VENDOR_MODE: 'fake',
      RAILWAY_ENVIRONMENT_NAME: 'test',
      BACKUP_DATABASE_URL: 'postgres://app_backup:app_backup@localhost:5432/neondb',
      RESTORE_DATABASE_URL: 'postgres://neondb_owner:postgres@127.0.0.1:5432/neondb',
      BACKUP_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
      R2_ENDPOINT: `https://${'0a'.repeat(16)}.eu.r2.cloudflarestorage.com`,
      R2_BUCKET: 'backups',
      R2_ACCESS_KEY_ID: 'none',
      R2_SECRET_ACCESS_KEY: 'none',
    };
    // One process, because the fake bucket is in its memory.
    const script = `
      const { nightlyBackup } = await import('/app/dist/backups/nightly-backup.job.js');
      const { restoreBackup } = await import('/app/dist/backups/restore-backup.js');
      await nightlyBackup.run({});
      console.log((await restoreBackup(process.env)).join('\\n'));`;
    const said = run('docker', [
      ...['run', '--rm', '--network', `container:${postgres}`],
      ...Object.entries(settings).flatMap(([name, value]) => ['--env', `${name}=${value}`]),
      ...[image, 'node', '--input-type=module', '--eval', script],
    ]);
    expect(said).toContain('"msg":"Backup stored"');
    expect(said).toMatch(/public\.membership: ([1-9]\d*) on the branch, \1 restored/);
    expect(said).toMatch(/Restored test\/backup-.* [1-9]\d* tables, 0 different\.$/);

    // What keeps one company's rows from another has to come back too.
    const rights = (database: string) =>
      sql(
        'postgres',
        database,
        `select relname, relowner::regrole, relrowsecurity, relforcerowsecurity, relacl
           from pg_class where relkind in ('r', 'p') and relnamespace = 'public'::regnamespace
           order by 1;
         select tablename, policyname, roles, cmd, qual, with_check from pg_policies order by 1, 2;
         select tgrelid::regclass, tgname from pg_trigger where not tgisinternal order by 1, 2;`,
      );
    expect(rights('neondb')).toContain('membership|app_owner|t|t');
    expect(rights('restored')).toBe(rights('neondb'));
  });
});
