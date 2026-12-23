import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const script = join(import.meta.dirname, 'scan-bundle.ts');
let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'r0-18-bundle-'));
});
afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

function scan(source: string, env: Record<string, string> = {}) {
  mkdirSync(join(dir, 'chunks'), { recursive: true });
  writeFileSync(join(dir, 'chunks/app.js'), source);
  const { status, stderr } = spawnSync(process.execPath, [script, dir], {
    encoding: 'utf8',
    env: { NODE_ENV: 'test', PATH: process.env.PATH, ...env },
  });
  return { status, stderr };
}

describe('R0-18 bundle scan', () => {
  // Built at run time, so this file never holds a secret-shaped string itself.
  const body = 'Ab3dEf6hIj9kLm2nOp5qRs8t';
  it.each([
    ['private key', '-----BEGIN ' + 'PRIVATE KEY-----'],
    ['AWS key', 'AK' + 'IA' + 'ABCDEFGH234567AB'],
    ['Stripe key', 'sk_' + 'live_' + body],
    ['Stripe key', 'rk_' + 'test_' + body],
    ['Stripe webhook secret', 'whs' + 'ec_' + body],
    ['Resend key', 're' + '_' + 'Ab3dEf6h_' + body],
    ['database address', 'postgres' + '://app_api:hunter2@db.example.test/main'],
    ['Neon password', 'np' + 'g_' + body],
    ['PostHog personal key', 'ph' + 'x_' + body + body],
    ['GitHub token', 'gh' + 'p_' + body + body],
    ['signed token', 'ey' + 'JhbGciOiJIUzI1NiJ9.ey' + 'JzdWIiOiIxMjM0In0.' + body],
  ])('R0-18.AC7 fails on a %s in the bundle, without printing it', (name, secret) => {
    const { status, stderr } = scan(`const a="${secret}";`);
    expect(status).toBe(1);
    expect(stderr).toContain(name);
    expect(stderr).toContain(join('chunks', 'app.js'));
    expect(stderr).not.toContain(secret);
  });

  it.each(['e.env.DATABASE_URL', 'e.env["RESEND_API_KEY"]', "process.env['SOMETHING_NEW']"])(
    'R0-18.AC7 fails on a server-only variable read in the bundle: %s',
    (read) => {
      const { status, stderr } = scan(`const a=${read};`);
      expect(status).toBe(1);
      expect(stderr).toMatch(/DATABASE_URL|RESEND_API_KEY|SOMETHING_NEW/);
    },
  );

  it('R0-18.AC7 fails on the value of a server-only variable, whatever it looks like', () => {
    const env = { DATABASE_AUTH_URL: 'quiet-looking-value' };
    const { status, stderr } = scan('const a="quiet-looking-value";', env);
    expect(status).toBe(1);
    expect(stderr).toContain('DATABASE_AUTH_URL');
    expect(stderr).not.toContain('quiet-looking-value');
  });

  it('R0-18.AC7 passes public variables and ordinary code', () => {
    const source =
      'const a=e.env.NEXT_PUBLIC_API_URL,b=e.env.NODE_ENV,c="https://api.example.test",d="sk_line";';
    const env = { NEXT_PUBLIC_API_URL: 'https://api.example.test', NODE_ENV: 'production' };
    expect(scan(source, env)).toEqual({ status: 0, stderr: '' });
  });

  it('R0-18.AC7 fails when there is no bundle to scan', () => {
    const { status } = spawnSync(process.execPath, [script, join(dir, 'missing')]);
    expect(status).toBe(1);
  });
});
