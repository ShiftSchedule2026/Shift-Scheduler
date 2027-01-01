import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { readText, repoRoot } from './helpers.js';

const runbook = readText('docs/runbooks/restore.md');
const section = (heading: string) =>
  runbook.split(/^## /m).find((part) => part.startsWith(`${heading}\n`)) ?? '';

describe('R0-26 docs/runbooks/restore.md', () => {
  it.each(["From Neon's history", 'From the nightly backup'])(
    'R0-26.AC5 gives numbered steps for a restore, %s, into a separate branch',
    (heading) => {
      const text = section(heading);
      expect(text.match(/^\d+\. /gm)?.length).toBeGreaterThan(4);
      expect(text).toContain('New branch');
    },
  );

  it('R0-26.AC5 names only commands that are in the image', () => {
    const files = [...runbook.matchAll(/node dist\/(\S+)\.js/g)].map(([, name]) => name ?? '');
    expect(new Set(files)).toEqual(
      new Set(['backups/restore-backup', 'backups/nightly-backup.job']),
    );
    for (const name of files) expect(readText(`apps/api/src/${name}.ts`)).toContain('import.meta');
  });

  it('R0-26.AC8 states the restore window of each plan, beside the 15 minutes it has to cover', () => {
    const window = section('Which copy');
    for (const text of ['| Free | 6 hours', '| Launch | 1 day', '| Scale | 1 day', '15 minutes']) {
      expect(window).toContain(text);
    }
  });
});

describe('R0-26 the secrets of the backup', () => {
  it('R0-26.AC7 have no value in any file of the repository, and CI never gets one', () => {
    const names =
      '(BACKUP_DATABASE_URL|BACKUP_ENCRYPTION_KEY|R2_ACCESS_KEY_ID|R2_SECRET_ACCESS_KEY)';
    // A value right after the name, in the form of an environment file or a workflow.
    const given = spawnSync(
      'git',
      [
        'grep',
        '-nE',
        `^[^#]*${names}(=|: )[^ ]`,
        '--',
        '.env*',
        '.github',
        '.railway',
        '*.yaml',
        '*Dockerfile',
      ],
      { cwd: repoRoot, encoding: 'utf8' },
    );
    expect(given.stdout).toBe('');
    expect(readText('.env.example')).toMatch(/^BACKUP_ENCRYPTION_KEY=$/m);
  });
});

// These need the R2 bucket, staging's worker and Neon. The steps and the results are in
// docs/runbooks/restore.md (Live checks and Rehearsals). They stay "todo", never "passed".
describe('R0-26 live checks, done by hand', () => {
  it.todo(
    'R0-26.AC1 a backup reaches R2 every night, in a bucket that answers nobody without keys',
  );
  it.todo(
    'R0-26.AC6 a backup and a past moment are restored into a separate Neon branch, and timed',
  );
  it.todo('R0-26.AC8 production’s plan keeps the history that the runbook states');
});
