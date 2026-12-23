import { execFileSync, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readJson, readText, repoRoot } from './helpers.js';

const ci = readText('.github/workflows/ci.yml');
const setup = readText('.github/actions/setup/action.yml');

/** The YAML block of one job: from `  <name>:` to the next top-level job. */
function job(name: string): string {
  const start = ci.indexOf(`\n  ${name}:\n`);
  expect(start, `job ${name}`).toBeGreaterThan(-1);
  const rest = ci.slice(start + 1);
  const next = rest.slice(1).search(/\n {2}[a-z-]+:\n/);
  return next === -1 ? rest : rest.slice(0, next + 1);
}

function onPath(tool: string): boolean {
  return spawnSync(tool, ['--version']).status === 0;
}

describe('R0-02 CI gates on every pull request', () => {
  it('R0-02.AC1 runs on every pull request and push to main with checks named typecheck, lint and test', () => {
    expect(ci).toMatch(/\non:\n {2}pull_request:\n {2}push:\n {4}branches: \[main\]\n/);
    expect(job('typecheck')).toMatch(/name: typecheck\n[\s\S]*run: pnpm typecheck\n/);
    expect(job('lint')).toMatch(
      /name: lint\n[\s\S]*run: pnpm lint\n[\s\S]*run: pnpm format:check\n/,
    );
    expect(job('test')).toMatch(/name: test \(\$\{\{ matrix\.tz \}\}\)\n[\s\S]*run: pnpm test\n/);
  });

  it('R0-02.AC2 the test job runs the whole suite in UTC and again in Pacific/Chatham', () => {
    const test = job('test');
    expect(test).toContain("tz: ['UTC', 'Pacific/Chatham']");
    expect(test).toContain('TZ: ${{ matrix.tz }}');
    // Turborepo drops unlisted variables: TZ must reach the tests and split the cache.
    expect(readJson<{ globalEnv?: string[] }>('turbo.json').globalEnv).toContain('TZ');
  });

  it('R0-02.AC2 the same getHours() test passes in one zone and fails in the other', () => {
    const fixedInstant = `
      const hour = new Date(Date.UTC(2027, 0, 15, 0, 0)).getHours();
      if (hour !== 0) { console.error('expected 0, got ' + hour); process.exit(1); }`;
    const run = (zone: string) =>
      spawnSync(process.execPath, ['-e', fixedInstant], { env: { ...process.env, TZ: zone } })
        .status;
    expect(run('UTC')).toBe(0);
    expect(run('Pacific/Chatham')).toBe(1);
  });

  it('R0-02.AC2 this run uses the machine zone that TZ names', () => {
    const zone = process.env.TZ;
    if (!zone) return; // a laptop run without TZ has nothing to prove
    const instant = new Date(Date.UTC(2027, 0, 15, 0, 0));
    const hourInZone = Number(
      new Intl.DateTimeFormat('en-GB', {
        hour: 'numeric',
        hourCycle: 'h23',
        timeZone: zone,
      }).format(instant),
    );
    // eslint-disable-next-line no-restricted-properties -- this test exists to read the machine zone
    expect(instant.getHours()).toBe(hourInZone);
  });

  it('R0-02.AC3 tests get the Neon version of Postgres through DATABASE_URL', () => {
    const test = job('test');
    expect(test).toMatch(/services:\n {6}postgres:\n {8}image: postgres:18\n/);
    expect(test).toContain('DATABASE_URL: postgres://');
    expect(
      readJson<{ globalPassThroughEnv?: string[] }>('turbo.json').globalPassThroughEnv,
    ).toContain('DATABASE_URL');
  });

  it.skipIf(!process.env.DATABASE_URL)('R0-02.AC3 the database has btree_gist available', () => {
    const out = execFileSync(
      'psql',
      [
        process.env.DATABASE_URL ?? '',
        '-tAc',
        'CREATE EXTENSION IF NOT EXISTS btree_gist; SELECT extname FROM pg_extension',
      ],
      { encoding: 'utf8' },
    );
    expect(out.split('\n')).toContain('btree_gist');
  });

  it('R0-02.AC4 secret scanning covers every commit of the pull request', () => {
    const scan = job('secret-scan');
    expect(scan).toContain('fetch-depth: 0');
    expect(scan).toContain(
      'RANGE: ${{ github.event.pull_request.base.sha }}..${{ github.event.pull_request.head.sha }}',
    );
    expect(scan).toContain(
      'gitleaks git --redact --no-banner --config .gitleaks.toml --log-opts="$RANGE" .',
    );
  });

  it.skipIf(!onPath('gitleaks'))(
    'R0-02.AC4 the scan fails on an AWS key, a Stripe live key, a Resend key and a private key added before the last commit',
    () => {
      const random = (alphabet: string, length: number) =>
        Array.from(randomBytes(length), (byte) => alphabet[byte % alphabet.length]).join('');
      const alnum = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
      // Built at run time so this file never holds a secret-shaped string itself.
      const leaks = [
        `aws_key = "${'AK' + 'IA' + random('ABCDEFGHIJKLMNOPQRSTUVWXYZ234567', 16)}"`,
        `stripe = "${'sk_' + 'live_' + random(alnum, 32)}"`,
        `resend = "${'re' + '_' + random(alnum, 8) + '_' + random(alnum, 24)}"`,
        [
          '-----BEGIN ' + 'PRIVATE KEY-----',
          randomBytes(96).toString('base64'),
          '-----END ' + 'PRIVATE KEY-----',
        ].join('\n'),
      ];

      const dir = mkdtempSync(join(tmpdir(), 'r0-02-leaks-'));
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
          { cwd: dir, encoding: 'utf8' },
        ).trim();
      git('init', '-q');
      writeFileSync(join(dir, 'README.md'), 'base\n');
      git('add', '.');
      git('commit', '-qm', 'base');
      const base = git('rev-parse', 'HEAD');
      writeFileSync(join(dir, 'config.txt'), leaks.join('\n') + '\n');
      git('add', '.');
      git('commit', '-qm', 'adds keys');
      writeFileSync(join(dir, 'README.md'), 'clean last commit\n');
      git('commit', '-qam', 'clean');

      const report = join(dir, 'report.json');
      const result = spawnSync(
        'gitleaks',
        [
          'git',
          '--redact',
          '--no-banner',
          '--config',
          join(repoRoot, '.gitleaks.toml'),
          `--log-opts=${base}..HEAD`,
          '--report-format',
          'json',
          '--report-path',
          report,
          '.',
        ],
        { cwd: dir, encoding: 'utf8' },
      );
      expect(result.status, result.stderr).toBe(1);
      const rules = (JSON.parse(readFileSync(report, 'utf8')) as { RuleID: string }[]).map(
        (finding) => finding.RuleID,
      );
      expect(new Set(rules)).toEqual(
        new Set(['aws-access-token', 'stripe-access-token', 'resend-api-key', 'private-key']),
      );
    },
  );

  it('R0-02.AC5 dependency scanning fails on a high or critical advisory in production dependencies', () => {
    expect(job('dependency-scan')).toContain('run: pnpm audit --prod --audit-level high');
  });

  it('R0-02.AC5 Dependabot opens grouped weekly updates and nothing auto-merges them', () => {
    const dependabot = readText('.github/dependabot.yml');
    const blocks = dependabot.split('  - package-ecosystem: ').slice(1);
    expect(blocks.map((block) => block.split('\n')[0])).toEqual(['npm', 'github-actions']);
    for (const block of blocks) {
      expect(block).toContain('    schedule:\n      interval: weekly\n');
      expect(block).toContain('    groups:\n');
    }
    expect(ci).not.toMatch(/auto-?merge|--auto\b/);
  });

  describe('R0-02.AC6 acceptance-criteria check', () => {
    const script = join(repoRoot, 'scripts/check-acceptance-criteria.ts');
    const check = (root: string, branch: string) =>
      spawnSync(process.execPath, [script, branch, root], { encoding: 'utf8' });

    function fixture(testNames: string[]): string {
      const root = mkdtempSync(join(tmpdir(), 'r0-02-ac-'));
      mkdirSync(join(root, 'docs/tickets'), { recursive: true });
      writeFileSync(
        join(root, 'docs/tickets/R9-99.md'),
        '# R9-99 x\n\n## Acceptance criteria\n- R9-99.AC1 one\n- R9-99.AC2 two\n',
      );
      mkdirSync(join(root, 'apps/x/src'), { recursive: true });
      writeFileSync(
        join(root, 'apps/x/src/x.test.ts'),
        testNames.map((name) => `it('${name}', () => {});`).join('\n'),
      );
      return root;
    }

    it('R0-02.AC6 fails and names each criterion that has no test', () => {
      // R9-99.AC20 must not count as a test for R9-99.AC2.
      const result = check(
        fixture(['R9-99.AC1 does one thing', 'R9-99.AC20 another']),
        'R9-99-thing',
      );
      expect(result.status).toBe(1);
      expect(result.stdout + result.stderr).toContain('R9-99.AC2');
      expect(result.stdout + result.stderr).not.toMatch(/missing[^\n]*R9-99\.AC1\b/i);
    });

    it('R0-02.AC6 passes when every criterion has a test named with its ID', () => {
      const result = check(fixture(['R9-99.AC1 one', 'R9-99.AC2 two']), 'R9-99-thing');
      expect(result.status, result.stdout + result.stderr).toBe(0);
    });

    it('R0-02.AC6 skips a branch with no ticket ID and says so', () => {
      const result = check(fixture([]), 'docs-readme');
      expect(result.status).toBe(0);
      expect(result.stdout).toMatch(/no ticket ID/i);
    });

    it('R0-02.AC6 runs in CI on the pull request branch', () => {
      const ac = job('acceptance-criteria');
      expect(ac).toContain('BRANCH: ${{ github.head_ref || github.ref_name }}');
      expect(ac).toContain('run: node scripts/check-acceptance-criteria.ts "$BRANCH"');
    });
  });

  it('R0-02.AC7 every job installs from the lockfile only', () => {
    expect(setup).toContain('run: pnpm install --frozen-lockfile\n');
    expect(ci).not.toMatch(/pnpm install(?! --frozen-lockfile)|pnpm i\b|pnpm add\b/);
  });

  it('R0-02.AC8 pnpm downloads and Turborepo results are cached between runs', () => {
    expect(setup).toContain('cache: pnpm');
    expect(setup).toMatch(/uses: actions\/cache@v\d+\n\s+with:\n\s+path: \.turbo\/cache\n/);
    expect(ci).toMatch(/cancel-in-progress: \$\{\{ github\.event_name == 'pull_request' \}\}/);
  });

  it('R0-02.AC9 pull requests read no secrets and the workflow only reads the repository', () => {
    // R0-03 added the one job with a secret. It runs on main only (R0-03.AC7, R0-03.AC8).
    const pullRequestJobs = ci.replace(job('migrate-staging'), '');
    for (const file of [pullRequestJobs, setup, readText('.github/actions/gitleaks/action.yml')]) {
      expect(file).not.toMatch(/secrets\./);
    }
    expect(ci).toMatch(/\npermissions:\n {2}contents: read\n/);
  });
});
