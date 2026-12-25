import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { afterEach, describe, expect, it } from 'vitest';

// Runs on images that are already built. CI's `container` job builds them; on a laptop:
// docker build -t api -f apps/api/Dockerfile . && API_IMAGE=api pnpm vitest run tests/r0-03-container.test.ts
const api = process.env.API_IMAGE ?? '';
const web = process.env.WEB_IMAGE ?? '';

const apiEnv = {
  PORT: '8080',
  WEB_ORIGINS: 'https://web.example.test',
  DATABASE_URL: 'postgres://app_api:hunter2@db.example.test/app',
  DATABASE_AUTH_URL: 'postgres://app_auth:hunter2@db.example.test/app',
  BETTER_AUTH_SECRET: 'local-local-local-local-local-local',
};

const started: string[] = [];

function docker(...args: string[]) {
  const { status, stdout, stderr } = spawnSync('docker', args, { encoding: 'utf8' });
  return { status, stdout: stdout.trim(), stderr: stderr.trim() };
}

const flags = (env: Record<string, string>) =>
  Object.entries(env).flatMap(([name, value]) => ['--env', `${name}=${value}`]);

/** Runs one command in a new container of the image. */
const inside = (image: string, command: string, ...args: string[]) =>
  docker('run', '--rm', '--entrypoint', command, image, ...args);

/** Starts a container and waits until `path` answers. */
async function start(image: string, env: Record<string, string>, path: string) {
  const name = `r0-03-${randomUUID().slice(0, 8)}`;
  started.push(name);
  const run = docker('run', '--detach', '--name', name, '--publish', '8080', ...flags(env), image);
  expect(run.status, run.stderr).toBe(0);
  const port = docker('port', name, '8080').stdout.split('\n')[0]?.split(':').at(-1) ?? '';
  for (let tries = 0; tries < 60; tries++) {
    const response = await fetch(`http://localhost:${port}${path}`).catch(() => undefined);
    if (response) return { name, response };
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`No answer from ${image}: ${JSON.stringify(docker('logs', name))}`);
}

afterEach(() => {
  for (const name of started.splice(0)) docker('rm', '--force', name);
});

describe.skipIf(!api)('R0-03 the API container', () => {
  it('R0-03.AC3 answers /health as a user that is not root, with NODE_ENV=production', async () => {
    const { name, response } = await start(api, apiEnv, '/health');
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: 'ok' });
    // The process that answers, not a new one: its user and its environment.
    expect(docker('exec', name, 'stat', '-c', '%u', '/proc/1').stdout).toMatch(/^[1-9]\d*$/);
    const env = docker('exec', name, 'cat', '/proc/1/environ').stdout.split('\0');
    expect(env).toContain('NODE_ENV=production');
  });

  it('R0-03.AC3 is under 400 MB unpacked', () => {
    const size = docker('run', '--rm', '--user', 'root', '--entrypoint', 'du', api, '-skx', '/');
    const megabytes = (Number.parseInt(size.stdout) * 1024) / 1_000_000;
    expect(megabytes).toBeGreaterThan(50);
    expect(megabytes).toBeLessThan(400);
  });

  it('R0-03.AC3 has pg_dump of the same major version as the database', () => {
    expect(inside(api, 'pg_dump', '--version').stdout).toMatch(/^pg_dump \(PostgreSQL\) 18\./);
  });

  it('R0-03.AC4 exits at once without DATABASE_URL, naming it and nothing else', () => {
    const rest = Object.fromEntries(
      Object.entries(apiEnv).filter(([name]) => name !== 'DATABASE_URL'),
    );
    expect(docker('run', '--rm', ...flags(rest), api)).toEqual({
      status: 1,
      stdout: '',
      stderr: 'DATABASE_URL is missing.',
    });
  });

  it('R0-20.AC8 the same image runs the worker, which needs DATABASE_URL alone', () => {
    expect(docker('run', '--rm', api, 'node', 'dist/worker.js')).toEqual({
      status: 1,
      stdout: '',
      stderr: 'DATABASE_URL is missing.',
    });
  });

  it('R0-03.AC4 exits on a wrong value or a migration address without printing it', () => {
    const bad = { ...apiEnv, PORT: 'hunter2', DATABASE_MIGRATE_URL: apiEnv.DATABASE_URL };
    const run = docker('run', '--rm', ...flags(bad), api);
    expect(run.status).toBe(1);
    expect(run.stdout).toBe('');
    expect(run.stderr.split('\n').map((line) => line.split(' ')[0])).toEqual([
      'PORT',
      'DATABASE_MIGRATE_URL',
    ]);
    expect(run.stderr).not.toContain('hunter2');
  });

  it('R0-03.AC5 an instance that is stopped closes by itself, before it is killed', async () => {
    const { name } = await start(api, apiEnv, '/health');
    docker('stop', '--time', '10', name);
    expect(docker('inspect', '--format', '{{.State.ExitCode}}', name).stdout).toBe('0');
  });
});

describe.skipIf(!web)('R0-03 the web container', () => {
  const webEnv = { PORT: '8080', NEXT_PUBLIC_API_URL: 'https://api.example.test' };

  it('R0-03.AC1 serves the home page, not as root', async () => {
    const { name, response } = await start(web, webEnv, '/');
    expect(response.status).toBe(200);
    expect(docker('exec', name, 'stat', '-c', '%u', '/proc/1').stdout).toMatch(/^[1-9]\d*$/);
    // The address given when the image was built: pages may call that API, PostHog and no other host.
    expect(response.headers.get('content-security-policy')).toContain(
      "connect-src 'self' https://api.example.test https://eu.i.posthog.com https://eu-assets.i.posthog.com;",
    );
  });

  it('R0-03.AC4 exits on a wrong variable, naming it without its value', () => {
    const bad = { ...webEnv, NEXT_PUBLIC_API_URL: 'https://hunter2/path' };
    const run = docker('run', '--rm', ...flags(bad), web);
    expect(run.status).toBe(1);
    expect(run.stderr).toContain('NEXT_PUBLIC_API_URL must be');
    expect(run.stdout + run.stderr).not.toContain('hunter2');
  });
});
