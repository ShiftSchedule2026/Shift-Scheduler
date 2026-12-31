import { execFileSync, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { copyFileSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRailwayContext, project } from 'railway/iac';
import { describe, expect, it } from 'vitest';
import railway from '../.railway/railway.js';
import { readText, repoRoot } from './helpers.js';

const ci = readText('.github/workflows/ci.yml');

/** The rows of every table in the text, without the lines under the headings. */
const rowsOf = (text: string) =>
  text
    .split('\n')
    .filter((line) => line.startsWith('|') && !/^[|\s-]+$/.test(line))
    .map((line) =>
      line
        .split('|')
        .slice(1, -1)
        .map((cell) => cell.trim()),
    );

/** The part of a document under one `## ` heading. */
function section(text: string, heading: string): string {
  const found = text.split(/^## /m).find((part) => part.startsWith(`${heading}\n`));
  expect(found, heading).toBeDefined();
  return found ?? '';
}

const variables = (text: string) =>
  [...text.matchAll(/`([A-Z][A-Z0-9_]+)`/g)].map(([, name]) => name);

describe('R0-27 secret scanning', () => {
  it.skipIf(spawnSync('gitleaks', ['version']).status !== 0)(
    'R0-27.AC4 the command CI runs fails on a committed key, and its log does not show the key',
    () => {
      // Made at run time, so that this file never holds anything shaped like a key.
      const key = ['re', randomBytes(4).toString('hex'), randomBytes(12).toString('hex')].join('_');
      const dir = mkdtempSync(join(tmpdir(), 'r0-27-'));
      const git = (...args: string[]) =>
        execFileSync('git', ['-c', 'user.name=ci', '-c', 'user.email=ci@example.test', ...args], {
          cwd: dir,
          encoding: 'utf8',
        }).trim();
      const commit = (name: string, text: string) => {
        writeFileSync(join(dir, name), text);
        git('add', '.');
        git('-c', 'commit.gpgsign=false', 'commit', '-qm', name);
        return git('rev-parse', 'HEAD');
      };
      git('init', '-q');
      copyFileSync(join(repoRoot, '.gitleaks.toml'), join(dir, '.gitleaks.toml'));
      const base = commit('README.md', 'base\n');
      const clean = commit('notes.txt', 'nothing to hide\n');
      const leak = commit('config.txt', `key = "${key}"\n`);

      const command = /^ +(gitleaks git .*)$/m.exec(ci)?.[1] ?? '';
      const scan = (range: string) => {
        const run = spawnSync('bash', ['-e', '-c', command], {
          cwd: dir,
          encoding: 'utf8',
          env: { ...process.env, RANGE: range },
        });
        return { status: run.status, log: run.stdout + run.stderr };
      };
      expect(scan(`${base}..${clean}`).status).toBe(0);
      const { status, log } = scan(`${base}..${leak}`);
      expect(status, log).toBe(1);
      expect(log).toContain('leaks found: 1');
      expect(log).not.toContain(key);
    },
  );
});

describe('R0-27 docs/runbooks/key-rotation.md', () => {
  const runbook = readText('docs/runbooks/key-rotation.md');
  const [headings, ...secrets] = rowsOf(section(runbook, 'Every secret'));

  it('R0-27.AC5 says where each secret lives, who rotates it, how, and what to restart', () => {
    expect(headings).toEqual(['Secret', 'Where it lives', 'Who can rotate it', 'How', 'Restart']);
    expect(secrets.length).toBeGreaterThan(5);
    for (const row of secrets) {
      expect(row, row[0]).toHaveLength(5);
      expect(
        row.every((cell) => cell !== ''),
        row[0],
      ).toBe(true);
    }
  });

  it('R0-27.AC5 leaves out no secret that Railway, GitHub or the environments runbook has', async () => {
    const { variables: kept } = await railway(
      createRailwayContext({ environment: 'staging' }),
      project,
    );
    const known = [
      ...(kept?.ignore ?? []).map((name) => name.split('/')[1]),
      ...[...ci.matchAll(/secrets\.([A-Z_]+)/g)].map(([, name]) => name),
      ...rowsOf(section(readText('docs/runbooks/environments.md'), 'Settings'))
        .filter((row) => /secret/i.test(row[2] ?? ''))
        .flatMap((row) => variables(row[0] ?? '')),
    ];
    const listed = secrets.flatMap((row) => variables(row[0] ?? ''));
    const harmless = variables(section(runbook, 'Not secrets'));
    expect(new Set(known).size).toBeGreaterThan(8);
    for (const name of known) expect([...listed, ...harmless]).toContain(name);
    expect(listed.filter((name) => harmless.includes(name))).toEqual([]);
  });

  it('R0-27.AC5 says to rotate every year, and when someone with access leaves', () => {
    const when = section(runbook, 'When');
    expect(when).toContain('Once a year');
    expect(when).toContain('someone with access leaves');
  });
});

describe('R0-27 docs/runbooks/provider-outage.md', () => {
  const runbook = readText('docs/runbooks/provider-outage.md');

  it.each(['Resend', 'Brevo', 'Neon', 'Railway', 'Cloudflare R2'])(
    'R0-27.AC6 says what users see and what to do when %s is down',
    (provider) => {
      const text = section(runbook, provider);
      expect(text).toContain('**What users see:**');
      expect(text).toContain('**What to do:**');
      expect(text).toMatch(/\*\*Its status page:\*\* <https:\/\/\S+>/);
    },
  );

  it('R0-27.AC6 says where to post, and to post within 1 hour', () => {
    const post = section(runbook, 'Post on our status page');
    expect(post).toContain('within 1 hour');
    expect(post).toContain('alerts.md');
  });
});

// These need the HetrixTools account and live staging. The steps and the results are in
// docs/runbooks/alerts.md (Uptime monitor and status page). They stay "todo", never "passed".
describe('R0-27 live checks, done by hand', () => {
  it.todo('R0-27.AC1 the status page is live and shows the API and the web app as up');
  it.todo(
    'R0-27.AC2 a stopped API alerts both founders within 3 minutes, and a started one clears',
  );
});
