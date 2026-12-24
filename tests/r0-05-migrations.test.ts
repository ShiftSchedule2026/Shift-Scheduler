import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readJson, readText, repoRoot } from './helpers.js';

const ci = readText('.github/workflows/ci.yml');
const folder = 'packages/db/migrations';

/** Runs the check on a repository whose main has one migration and whose branch makes `change`. */
function check(
  change: (write: (name: string, sql: string) => void, root: string) => void,
  pull?: object,
) {
  const root = mkdtempSync(join(tmpdir(), 'r0-05-'));
  const git = (...args: string[]) =>
    execFileSync(
      'git',
      [
        '-c',
        'user.name=ci',
        '-c',
        'user.email=ci@example.test',
        '-c',
        'commit.gpgsign=false',
        ...args,
      ],
      { cwd: root, encoding: 'utf8' },
    );
  const write = (name: string, sql: string) => {
    writeFileSync(join(root, folder, name), `${sql}\n`);
  };
  mkdirSync(join(root, folder), { recursive: true });
  mkdirSync(join(root, '.github'));
  writeFileSync(join(root, '.github/CODEOWNERS'), `/${folder}/ @niamh @declan\n`);
  git('init', '-q', '-b', 'main');
  write('0000_R0-05_start.sql', 'CREATE TABLE site (id uuid);');
  git('add', '.');
  git('commit', '-qm', 'main');
  git('switch', '-qc', 'branch');
  change(write, root);
  git('add', '.');
  git('commit', '-qm', 'branch', '--allow-empty');

  const args = [join(repoRoot, 'scripts/check-migrations.ts'), 'main'];
  if (pull) {
    writeFileSync(join(root, 'pull.json'), JSON.stringify(pull));
    args.push(join(root, 'pull.json'));
  }
  const result = spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8' });
  return { status: result.status, output: result.stdout + result.stderr };
}

describe('R0-05 migration rules', () => {
  it('R0-05.AC4 migration files on this branch follow <number>_<ticket id>_<what>.sql', () => {
    const files = readdirSync(join(repoRoot, folder)).filter((file) => file.endsWith('.sql'));
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) expect(file).toMatch(/^\d{4}_[A-Z][A-Z0-9]*-\d+_[a-z0-9_]+\.sql$/);
  });

  it('R0-05.AC4 one new, well-named migration passes, and so does none', () => {
    const one = check((write) => {
      write('0001_R0-06_tenancy.sql', 'CREATE TABLE company (id uuid NOT NULL);');
    });
    expect(one.status, one.output).toBe(0);
    expect(check(() => {}).status).toBe(0);
  });

  it('R0-05.AC4 more than one new migration fails', () => {
    const result = check((write) => {
      write('0001_R0-06_one.sql', 'SELECT 1;');
      write('0002_R0-06_two.sql', 'SELECT 1;');
    });
    expect(result.status).toBe(1);
    expect(result.output).toContain('0002_R0-06_two.sql');
  });

  it('R0-05.AC4 editing, deleting or renaming a migration already on main fails', () => {
    const old = '0000_R0-05_start.sql';
    const edited = check((write) => {
      write(old, 'CREATE TABLE site (id uuid, name text);');
    });
    const deleted = check((_write, root) => {
      rmSync(join(root, folder, old));
    });
    const renamed = check((write, root) => {
      rmSync(join(root, folder, old));
      write('0000_R0-05_begin.sql', 'CREATE TABLE site (id uuid);');
    });
    for (const result of [edited, deleted, renamed]) {
      expect(result.status, result.output).toBe(1);
      expect(result.output).toContain(old);
    }
  });

  it.each([
    '0001_tenancy.sql',
    '1_R0-06_tenancy.sql',
    '0001_r0-06_tenancy.sql',
    '0001_R0-06.sql',
    '0001_R0-06_Tenancy Tables.sql',
    '0000_R0-06_number_taken.sql',
    '0003_R0-06_number_skipped.sql',
  ])('R0-05.AC4 the wrong name %s fails', (name) => {
    const result = check((write) => {
      write(name, 'SELECT 1;');
    });
    expect(result.status, result.output).toBe(1);
    expect(result.output).toContain(name);
  });

  const breaking = [
    'ALTER TABLE "site" DROP COLUMN "name";',
    'alter table site\n  drop name;',
    'ALTER TABLE site ADD COLUMN a int, DROP COLUMN IF EXISTS b;',
    'DROP TABLE "site" CASCADE;',
    'DROP SCHEMA old CASCADE;',
    'ALTER TABLE "site" RENAME COLUMN "a" TO "b";',
    'ALTER TABLE site RENAME a TO b;',
    'ALTER TABLE site RENAME TO place;',
    'ALTER TABLE "site" ALTER COLUMN "name" SET NOT NULL;',
    'ALTER TABLE site ADD CONSTRAINT named NOT NULL name;',
    "SELECT '--'; DROP TABLE site;",
  ];

  it.each(breaking)('R0-05.AC5 fails without the label and approvals: %s', (sql) => {
    const result = check((write) => {
      write('0001_R1-01_change.sql', sql);
    });
    expect(result.status, result.output).toBe(1);
    expect(result.output).toContain('contract-migration');
  });

  it.each([
    'CREATE TABLE a (id uuid NOT NULL);',
    'ALTER TABLE site ADD COLUMN radius_m integer DEFAULT 150 NOT NULL;',
    'ALTER TABLE site ALTER COLUMN name DROP NOT NULL;',
    'ALTER TABLE site ALTER COLUMN name DROP DEFAULT;',
    'ALTER TABLE site DROP CONSTRAINT "site_check";',
    'DROP INDEX site_name;',
    '-- a comment about DROP TABLE\nSELECT 1; /* DROP TABLE site; */',
  ])('R0-05.AC5 lets a safe change through: %s', (sql) => {
    const result = check((write) => {
      write('0001_R1-01_change.sql', sql);
    });
    expect(result.status, result.output).toBe(0);
  });

  describe('R0-05.AC5 a breaking change with a pull request', () => {
    const head = 'abc123';
    const approval = { author: { login: 'declan' }, state: 'APPROVED', commit: { oid: head } };
    const pull = {
      author: { login: 'niamh' },
      headRefOid: head,
      labels: [{ name: 'contract-migration' }],
      reviews: [approval],
    };
    const drop = (facts: object) =>
      check((write) => {
        write('0001_R1-01_change.sql', 'DROP TABLE site;');
      }, facts);

    it('R0-05.AC5 passes when labelled, written by one founder and approved by the other', () => {
      const result = drop(pull);
      expect(result.status, result.output).toBe(0);
    });

    it.each([
      ['it has no label', { ...pull, labels: [] }],
      ['nobody approved', { ...pull, reviews: [] }],
      [
        'the approval is for an older commit',
        { ...pull, reviews: [{ ...approval, commit: { oid: 'old' } }] },
      ],
      [
        'the approval was withdrawn',
        { ...pull, reviews: [approval, { ...approval, state: 'CHANGES_REQUESTED' }] },
      ],
      ['the approval was dismissed', { ...pull, reviews: [{ ...approval, state: 'DISMISSED' }] }],
      [
        'someone else wrote it and only one founder approved',
        { ...pull, author: { login: 'grace' } },
      ],
    ])('R0-05.AC5 fails when %s', (_why, facts) => {
      expect(drop(facts).status).toBe(1);
    });

    it('R0-05.AC5 a later comment does not cancel an approval', () => {
      const result = drop({ ...pull, reviews: [approval, { ...approval, state: 'COMMENTED' }] });
      expect(result.status, result.output).toBe(0);
    });
  });

  it('R0-05.AC4 R0-05.AC5 the migration check runs in CI on every pull request', () => {
    expect(ci).toMatch(/\n {2}migration-safety:\n/);
    expect(ci).toContain(
      'run: node scripts/check-migrations.ts "origin/$BASE" "$RUNNER_TEMP/pull.json"',
    );
  });

  it('R0-05.AC2 CI migrates its empty database before the tests', () => {
    const migrate = ci.indexOf('run: pnpm db:migrate\n');
    expect(migrate).toBeGreaterThan(-1);
    expect(migrate).toBeLessThan(ci.indexOf('run: pnpm test\n'));
  });

  it('R0-05.AC8 CI and local Postgres match the Neon version recorded in packages/db/README.md', () => {
    const recorded = /Neon Postgres version: \*\*(\d+)\*\*/.exec(
      readText('packages/db/README.md'),
    )?.[1];
    expect(recorded).toBeDefined();
    expect(ci).toContain(`image: postgres:${recorded}\n`);
    expect(readText('compose.yaml')).toContain(`image: postgres:${recorded}\n`);
    expect(readText('docs/SCHEMA.md')).toMatch(
      /- \[x\] [^\n]*Neon Postgres version[^\n]*btree_gist/,
    );
  });

  it('R0-05.AC9 the app example file holds the app addresses only; migration ones are apart', () => {
    const app = readText('.env.example');
    expect(app).toMatch(/^DATABASE_URL=postgres:\/\/app_api:/m);
    expect(app).toMatch(/^DATABASE_AUTH_URL=postgres:\/\/app_auth:/m);
    expect(app).not.toMatch(/^DATABASE_(MIGRATE|ADMIN)_URL=/m);
    expect(readText('.env.migrate.example')).toMatch(
      /^DATABASE_MIGRATE_URL=postgres:\/\/app_owner:/m,
    );

    // Turborepo hands the migration addresses only to tests that create a database of their own.
    const turbo = readJson<{
      globalPassThroughEnv: string[];
      tasks: Record<string, { passThroughEnv?: string[] }>;
    }>('turbo.json');
    expect(turbo.globalPassThroughEnv).not.toContain('DATABASE_MIGRATE_URL');
    const receivers = Object.entries(turbo.tasks)
      .filter(([, task]) => task.passThroughEnv?.includes('DATABASE_MIGRATE_URL'))
      .map(([name]) => name);
    expect(receivers).toEqual(['@app/api#test', '@app/db#test', '@app/vendors#test']);
  });
});
