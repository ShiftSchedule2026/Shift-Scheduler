import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRailwayContext, project } from 'railway/iac';
import { describe, expect, it } from 'vitest';
import railway from '../.railway/railway.js';
import { type PackageJson, readJson, readText, repoRoot } from './helpers.js';

const ci = readText('.github/workflows/ci.yml');
const runbook = readText('docs/runbooks/environments.md');

/** Each job of the workflow by name, with its text. */
const jobs = Object.fromEntries(
  (ci.split('\njobs:\n')[1] ?? '')
    .split(/\n(?= {2}[a-z-]+:\n)/)
    .map((block) => [/^ {2}([a-z-]+):\n/m.exec(block)?.[1] ?? '', block]),
);
const migrate = jobs['migrate-staging'] ?? '';

/** One service's settings, as `railway config apply` reads them. */
async function service(name: string) {
  const { resources } = await railway(createRailwayContext({ environment: 'staging' }), project);
  const found = JSON.parse(JSON.stringify(resources)) as Record<string, unknown>[];
  return found.find((resource) => resource['name'] === name) ?? {};
}

describe('R0-03 deploys', () => {
  it('R0-03.AC2 one workflow runs on a push to main, so Railway has no other success to go by', () => {
    const run = spawnSync('git', ['ls-files', '.github/workflows'], {
      cwd: repoRoot,
      encoding: 'utf8',
    });
    expect(run.stdout.trim().split('\n')).toEqual(['.github/workflows/ci.yml']);
  });

  it('R0-03.AC7 staging is migrated on main only, once every other job has passed', () => {
    expect(migrate).toContain(
      "if: github.event_name == 'push' && github.ref == 'refs/heads/main'\n",
    );
    const needs = [...migrate.matchAll(/^ {6}- ([a-z-]+)$/gm)].map((match) => match[1]);
    const others = Object.keys(jobs).filter(
      (name) => !['migrate-staging', 'migration-safety'].includes(name),
    );
    expect(others.length).toBeGreaterThan(5);
    expect(needs.toSorted()).toEqual(others.toSorted());
    // Skipped on main, and a needed job that is skipped would skip the migration too.
    expect(jobs['migration-safety']).toContain("if: github.event_name == 'pull_request'\n");
    expect(migrate).toContain('- run: pnpm db:migrate\n');
    expect(ci).not.toContain('continue-on-error');
  });

  it('R0-03.AC7 a newer push to main waits for the run that may be migrating', () => {
    expect(ci).toContain("  cancel-in-progress: ${{ github.event_name == 'pull_request' }}\n");
    expect(ci.match(/cancel-in-progress/g)).toHaveLength(1);
  });

  it('R0-03.AC8 only the migrate step reads a secret, the address of the staging owner', () => {
    expect(ci.match(/\$\{\{[^}]*\bsecrets\b[^}]*\}\}/g)).toEqual([
      '${{ secrets.DATABASE_MIGRATE_URL }}',
    ]);
    expect(migrate).toMatch(
      /- run: pnpm db:migrate\n {8}env:\n {10}DATABASE_MIGRATE_URL: \$\{\{ secrets\.DATABASE_MIGRATE_URL \}\}\n$/,
    );
    // The GitHub environment gives the secret to main alone.
    expect(migrate).toContain('    environment: staging\n');
  });

  it('R0-03.AC8 the Railway file holds no secret and never sets the migration address', async () => {
    const file = readText('.railway/railway.ts');
    expect(file).not.toMatch(/postgres|DATABASE_(MIGRATE|ADMIN)_URL/);
    // Otherwise the next `railway config apply` could remove what was set by hand.
    const { variables } = await railway(createRailwayContext({ environment: 'staging' }), project);
    expect(variables?.ignore).toEqual([
      'api/DATABASE_URL',
      'api/DATABASE_AUTH_URL',
      'api/BETTER_AUTH_SECRET',
      'api/POSTHOG_KEY',
      'api/RESEND_API_KEY',
      'api/EMAIL_FROM_ADDRESS',
      'api/RESEND_WEBHOOK_SECRET',
      'api/BREVO_WEBHOOK_TOKEN',
      'web/POSTHOG_KEY',
      'worker/DATABASE_URL',
      'worker/POSTHOG_KEY',
      'worker/RESEND_API_KEY',
      'worker/EMAIL_FROM_ADDRESS',
      'worker/BREVO_API_KEY',
      'worker/SMS_SENDER_NAME',
      'worker/BACKUP_DATABASE_URL',
      'worker/BACKUP_ENCRYPTION_KEY',
      'worker/R2_ENDPOINT',
      'worker/R2_BUCKET',
      'worker/R2_ACCESS_KEY_ID',
      'worker/R2_SECRET_ACCESS_KEY',
    ]);
    for (const name of ['api', 'web', 'worker']) {
      expect(JSON.stringify(await service(name))).not.toMatch(
        /DATABASE|SECRET|POSTHOG|RESEND|BREVO|BACKUP|R2_/,
      );
    }
  });

  it.skipIf(spawnSync('gitleaks', ['version']).status !== 0)(
    'R0-03.AC8 secret scanning finds a Neon address with its password',
    () => {
      const dir = mkdtempSync(join(tmpdir(), 'r0-03-'));
      const scan = (text: string) => {
        writeFileSync(join(dir, 'notes.txt'), text);
        return spawnSync('gitleaks', [
          'dir',
          '--no-banner',
          '--config',
          join(repoRoot, '.gitleaks.toml'),
          dir,
        ]).status;
      };
      const host = 'ep-quiet-sea.eu-central-1.aws.neon.tech/neondb';
      expect(scan(`postgres://app_owner:${'k3J'.repeat(9)}@${host}`)).toBe(1);
      expect(scan(`postgres://app_owner@${host}`)).toBe(0);
    },
  );
});

describe('R0-03 Railway settings', () => {
  it('R0-03.AC5 the API runs two instances, and everything runs in Amsterdam', async () => {
    const amsterdam = 'europe-west4-drams3a';
    expect(await service('api')).toMatchObject({
      deploy: { multiRegionConfig: { [amsterdam]: { numReplicas: 2 } } },
    });
    expect(await service('web')).toMatchObject({
      deploy: { multiRegionConfig: { [amsterdam]: { numReplicas: 1 } } },
    });
  });

  it('R0-03.AC6 a deploy goes live only once its health check passes', async () => {
    expect(await service('api')).toMatchObject({ deploy: { healthcheckPath: '/health' } });
    expect(await service('web')).toMatchObject({ deploy: { healthcheckPath: '/' } });
  });

  it('R0-20.AC8 the worker is the API image with its own command, and has time to finish its jobs', async () => {
    const [api, worker] = [await service('api'), await service('worker')];
    expect(worker['build']).toEqual(api['build']);
    // Its automatic deploys are off, so it has no CI to wait for.
    expect({ ...(worker['source'] as object), checkSuites: true }).toEqual(api['source']);
    expect(worker['deploy']).toMatchObject({
      startCommand: 'node dist/worker.js',
      drainingSeconds: 30,
      multiRegionConfig: { 'europe-west4-drams3a': { numReplicas: 1 } },
    });
    // The links in its messages open the web app (R0-22).
    expect(worker).toMatchObject({
      variables: { WEB_ORIGINS: { value: 'https://${{web.RAILWAY_PUBLIC_DOMAIN}}' } },
    });
    // It serves nothing, so a health check would fail every deploy.
    expect(worker['deploy']).not.toHaveProperty('healthcheckPath');
  });

  it('R0-03.AC2 the API and the web app wait for CI, also after `railway config apply`', async () => {
    // Left out of the file, it is turned off by the next apply.
    for (const name of ['api', 'web']) {
      expect(await service(name)).toMatchObject({ source: { checkSuites: true } });
    }
  });

  it('R0-03.AC10 the API reads the caller from the header Railway sets', async () => {
    expect(await service('api')).toMatchObject({
      variables: { CLIENT_IP_HEADER: { value: 'x-real-ip' } },
    });
  });

  it('R0-03.AC1 both services deploy from main, each from its own Dockerfile', async () => {
    for (const name of ['api', 'web']) {
      expect(await service(name)).toMatchObject({
        source: { repo: 'ShiftSchedule2026/Shift-Scheduler', branch: 'main' },
        build: { builder: 'DOCKERFILE', dockerfilePath: `apps/${name}/Dockerfile` },
      });
    }
  });
});

describe('R0-03 images', () => {
  it('R0-03.AC3 a laptop and CI build the same image: pinned base, no options', () => {
    const [api, web] = [readText('apps/api/Dockerfile'), readText('apps/web/Dockerfile')];
    const base = (file: string) => file.match(/^FROM \S+:.*$/gm);
    expect(base(api)).toEqual([
      expect.stringMatching(
        new RegExp(
          `^FROM node:${readText('.nvmrc').trim()}-alpine[\\d.]+@sha256:[0-9a-f]{64} AS node$`,
        ),
      ),
    ]);
    expect(base(web)).toEqual(base(api));
    expect(api).toContain('pnpm install --frozen-lockfile');
    expect(api).not.toMatch(/^ARG /m);
    expect(jobs['container']).toContain('run: docker build -t api -f apps/api/Dockerfile .\n');
    expect(api).toContain('docker build -t api -f apps/api/Dockerfile .\n');
  });

  it('R0-03.AC3 the container tests run on the images CI has just built', () => {
    expect(jobs['container']).toContain(
      '- run: pnpm vitest run tests/r0-03-container.test.ts\n        env:\n          API_IMAGE: api\n          WEB_IMAGE: web\n',
    );
  });

  it('R0-03.AC8 no environment file can enter an image', () => {
    const rules = readText('.dockerignore').split('\n');
    expect(rules).toContain('**/.env*');
    // The examples hold no secrets, and the web app's build reads them to scan its bundle.
    expect(rules.filter((rule) => rule.startsWith('!'))).toEqual([
      '!.env.example',
      '!.env.migrate.example',
    ]);
  });
});

describe('R0-03 runbook', () => {
  it('R0-03.AC9 lists each environment with its addresses, database, vendor mode and who can change it', () => {
    const rows = runbook
      .split('\n')
      .filter((line) => line.startsWith('|'))
      .map((line) =>
        line
          .split('|')
          .slice(1, -1)
          .map((cell) => cell.trim()),
      );
    const table = rows.slice(rows.findIndex(([first]) => first === 'Environment'));
    expect(table[0]).toEqual([
      'Environment',
      'Web address',
      'API address',
      'Database',
      'Vendors',
      'Who can change it',
    ]);
    const environments = table.slice(2, 5);
    expect(environments.map(([name, , , , vendors]) => [name, vendors])).toEqual([
      ['Local', 'Fake'],
      ['Staging', 'Test'],
      ['Production', 'Real'],
    ]);
    for (const row of environments) expect(row.every((cell) => cell !== '')).toBe(true);
  });

  it('R0-03.AC9 every variable of the Railway file and .env.example is in the runbook', async () => {
    const names = [...readText('.env.example').matchAll(/^([A-Z_]+)=/gm)].map((match) => match[1]);
    for (const name of ['api', 'web']) {
      names.push(...Object.keys((await service(name))['variables'] ?? {}));
    }
    for (const name of names) expect(runbook).toContain(`\`${name}\``);
    expect(readJson<PackageJson>('package.json').scripts).toHaveProperty('db:setup');
  });
});

describe('R0-03 the staging watch', () => {
  it('R0-03.AC5 counts the answers and every miss', async () => {
    let failing = false;
    const server = createServer((_request, response) => {
      response.writeHead(failing ? 502 : 200).end();
    }).listen(0);
    await once(server, 'listening');
    const url = `http://localhost:${(server.address() as AddressInfo).port}/health`;
    const watch = async () => {
      const child = spawn(process.execPath, ['scripts/watch-staging.ts', url, '1'], {
        cwd: repoRoot,
      });
      let output = '';
      child.stdout.on('data', (chunk) => (output += String(chunk)));
      const [status] = (await once(child, 'close')) as [number];
      return { status, summary: output.trim().split('\n').at(-1) };
    };
    try {
      const good = await watch();
      expect(good.status).toBe(0);
      expect(good.summary).toMatch(/^[1-9]\d* answered, 0 missed$/);
      failing = true;
      const bad = await watch();
      expect(bad.status).toBe(1);
      expect(bad.summary).toMatch(/^0 answered, [1-9]\d* missed$/);
    } finally {
      server.close();
    }
  });
});

// Only live staging can prove these, and it runs only after a merge to main. The steps and the
// results are in docs/runbooks/environments.md (Live checks). They stay "todo", never "passed".
describe('R0-03 live checks, done by hand on staging', () => {
  it.todo('R0-03.AC1 a merge to main reaches staging by itself within 10 minutes');
  it.todo('R0-03.AC2 a failed or cancelled CI run on main deploys nothing');
  it.todo('R0-03.AC5 /health keeps answering while one of the two instances stops');
  it.todo('R0-03.AC6 a deploy that fails its health check leaves the old version serving');
  it.todo('R0-03.AC7 a failed migration stops the deploy');
  it.todo('R0-03.AC10 a forged address does not change the caller Railway reports');
});
