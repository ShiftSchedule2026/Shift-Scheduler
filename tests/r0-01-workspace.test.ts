import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { ESLint } from 'eslint';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { type PackageJson, readJson, readText, repoRoot, workspaces } from './helpers.js';

interface TurboJson {
  tasks: Record<string, { dependsOn?: string[] }>;
}

const rootPackage = readJson<PackageJson>('package.json');
const turbo = readJson<TurboJson>('turbo.json');
const packageOf = (workspace: string): PackageJson =>
  readJson<PackageJson>(`${workspace}/package.json`);

describe('R0-01 monorepo skeleton', () => {
  it('R0-01.AC1 every app and package builds through Turborepo', () => {
    expect(rootPackage.scripts?.['build']).toBe('turbo run build');
    expect(turbo.tasks['build']?.dependsOn).toContain('^build');
    for (const workspace of workspaces) {
      expect(packageOf(workspace).scripts?.['build'], workspace).toBeTruthy();
    }
  });

  it('R0-01.AC2 every package type checks with the strict flags from one shared tsconfig.base.json', () => {
    expect(rootPackage.scripts?.['typecheck']).toMatch(/^turbo run typecheck/);
    const base = readJson<{ compilerOptions: Record<string, unknown> }>('tsconfig.base.json');
    expect(base.compilerOptions).toMatchObject({
      strict: true,
      noUncheckedIndexedAccess: true,
      exactOptionalPropertyTypes: true,
    });

    const scratch = mkdtempSync(join(tmpdir(), 'r0-01-ac2-'));
    try {
      const implicitAny = join(scratch, 'implicit-any.ts');
      writeFileSync(implicitAny, 'export function echo(value) {\n  return value;\n}\n');

      for (const workspace of workspaces) {
        expect(packageOf(workspace).scripts?.['typecheck'], workspace).toContain('tsc --noEmit');

        const configPath = join(repoRoot, workspace, 'tsconfig.json');
        const raw = ts.readConfigFile(configPath, (path) => ts.sys.readFile(path));
        const extendsPath = (raw.config as { extends?: string }).extends;
        expect(extendsPath && resolve(dirname(configPath), extendsPath), workspace).toBe(
          join(repoRoot, 'tsconfig.base.json'),
        );

        const parsed = ts.parseJsonConfigFileContent(raw.config, ts.sys, dirname(configPath));
        expect(parsed.options, workspace).toMatchObject({
          strict: true,
          noUncheckedIndexedAccess: true,
          exactOptionalPropertyTypes: true,
        });

        const program = ts.createProgram([implicitAny], { ...parsed.options, noEmit: true });
        const codes = program.getSemanticDiagnostics().map((diagnostic) => diagnostic.code);
        // TS7006: Parameter implicitly has an 'any' type.
        expect(codes, workspace).toContain(7006);
      }
    } finally {
      rmSync(scratch, { recursive: true, force: true });
    }
  });

  it('R0-01.AC3 every package lints with the one shared ESLint config, which refuses the forbidden patterns', async () => {
    expect(rootPackage.scripts?.['lint']).toMatch(/^turbo run lint/);
    for (const workspace of workspaces) {
      expect(packageOf(workspace).scripts?.['lint'], workspace).toMatch(/^eslint /);
      const ownConfig = readdirSync(join(repoRoot, workspace)).filter((file) =>
        /^(\.eslintrc|eslint\.config)/.test(file),
      );
      expect(ownConfig, workspace).toEqual([]);
    }

    const fixtures: Record<string, { source: string; rules: string[] }> = {
      'any-without-reason': {
        source: 'export const value: any = 1;\n',
        rules: ['@typescript-eslint/no-explicit-any'],
      },
      'any-with-reason': {
        source:
          '// eslint-disable-next-line @typescript-eslint/no-explicit-any -- fixture: any allowed with a reason\nexport const value: any = 1;\n',
        rules: [],
      },
      'disable-without-reason': {
        source:
          '// eslint-disable-next-line @typescript-eslint/no-explicit-any\nexport const value: any = 1;\n',
        rules: ['@eslint-community/eslint-comments/require-description'],
      },
      'disable-everything': {
        source: '/* eslint-disable */\nexport const value = 1;\n',
        rules: [
          '@eslint-community/eslint-comments/no-unlimited-disable',
          '@eslint-community/eslint-comments/require-description',
        ],
      },
      'floating-promise': {
        source:
          'async function save(): Promise<void> {\n  await Promise.resolve();\n}\nexport function run(): void {\n  save();\n}\n',
        rules: ['@typescript-eslint/no-floating-promises'],
      },
      'unused-variable': {
        source: 'const unused = 1;\nexport const used = 2;\n',
        rules: ['@typescript-eslint/no-unused-vars'],
      },
      'console-log': {
        source: 'export function run(): void {\n  console.log("hello");\n}\n',
        rules: ['no-console'],
      },
    };

    // Files must sit inside a tsconfig project for type-aware rules, so they go in tests/ briefly.
    const dir = mkdtempSync(join(repoRoot, 'tests', 'lint-fixture-'));
    try {
      const eslint = new ESLint({ cwd: repoRoot });
      for (const [name, fixture] of Object.entries(fixtures)) {
        const file = join(dir, `${name}.ts`);
        writeFileSync(file, fixture.source);
        const [result] = await eslint.lintFiles([file]);
        const fired = [...new Set(result?.messages.map((message) => message.ruleId))];
        if (fixture.rules.length === 0) expect(fired, name).toEqual([]);
        else expect(fired, name).toEqual(expect.arrayContaining(fixture.rules));
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('R0-01.AC4 every package runs Vitest through Turborepo, and a package with no tests passes and says so', () => {
    expect(rootPackage.scripts?.['test']).toMatch(/^turbo run test/);
    expect(turbo.tasks['test']).toBeDefined();
    for (const workspace of workspaces) {
      expect(packageOf(workspace).scripts?.['test'], workspace).toBe(
        'vitest run --passWithNoTests',
      );
    }

    const empty = mkdtempSync(join(tmpdir(), 'r0-01-ac4-'));
    try {
      const vitest = join(repoRoot, 'node_modules', '.bin', 'vitest');
      const run = spawnSync(vitest, ['run', '--passWithNoTests'], { cwd: empty, encoding: 'utf8' });
      expect(run.status).toBe(0);
      expect(`${run.stdout}${run.stderr}`).toMatch(/No test files found/);
    } finally {
      rmSync(empty, { recursive: true, force: true });
    }
  });

  it('R0-01.AC5 every app and package depends on @app/contracts through the workspace', () => {
    expect(packageOf('packages/contracts').name).toBe('@app/contracts');
    for (const workspace of workspaces.filter((w) => w !== 'packages/contracts')) {
      expect(packageOf(workspace).dependencies?.['@app/contracts'], workspace).toBe('workspace:*');
    }
  });

  it('R0-01.AC7 Node and pnpm versions are pinned, and a mismatched pnpm refuses to install', () => {
    const nodeVersion = readText('.nvmrc').trim();
    expect(nodeVersion).toMatch(/^\d+\.\d+\.\d+$/);
    expect(rootPackage.engines?.['node']).toBe(
      `>=${nodeVersion} <${Number(nodeVersion.split('.')[0]) + 1}`,
    );

    const pnpmVersion = rootPackage.packageManager?.replace(/^pnpm@/, '');
    expect(pnpmVersion).toMatch(/^\d+\.\d+\.\d+$/);
    expect(rootPackage.engines?.['pnpm']).toBe(pnpmVersion);
    expect(rootPackage.devEngines?.packageManager).toEqual({
      name: 'pnpm',
      version: pnpmVersion,
      onFail: 'error',
    });
    expect(
      execFileSync('pnpm', ['config', 'get', 'engine-strict'], {
        cwd: repoRoot,
        encoding: 'utf8',
      }).trim(),
    ).toBe('true');

    // The same pin, set to a version other than the running pnpm, must stop the install.
    const project = mkdtempSync(join(tmpdir(), 'r0-01-ac7-'));
    try {
      const otherVersion = '0.0.1';
      writeFileSync(
        join(project, 'package.json'),
        JSON.stringify({
          name: 'r0-01-ac7',
          private: true,
          packageManager: `pnpm@${otherVersion}`,
          engines: { pnpm: otherVersion },
          devEngines: { packageManager: { name: 'pnpm', version: otherVersion, onFail: 'error' } },
        }),
      );
      writeFileSync(join(project, 'pnpm-workspace.yaml'), readText('pnpm-workspace.yaml'));
      const install = spawnSync('pnpm', ['install'], { cwd: project, encoding: 'utf8' });
      expect(install.status).not.toBe(0);
      expect(`${install.stdout}${install.stderr}`).toMatch(/ERR_PNPM_BAD_PM_VERSION/);
    } finally {
      rmSync(project, { recursive: true, force: true });
    }
  });

  it('R0-01.AC8 .gitignore keeps secrets, build output, node_modules and the Turborepo cache out of git', () => {
    const ignored = (path: string): boolean =>
      spawnSync('git', ['check-ignore', '--no-index', '--quiet', path], { cwd: repoRoot })
        .status === 0;

    for (const path of [
      '.env',
      '.env.local',
      '.env.production',
      'apps/api/.env',
      'node_modules/.modules.yaml',
      'apps/api/node_modules/.bin/vitest',
      'apps/api/dist/main.js',
      'packages/contracts/dist/index.js',
      'apps/web/.next/BUILD_ID',
      '.turbo/cache/x',
      'apps/api/.turbo/turbo-build.log',
    ]) {
      expect(ignored(path), path).toBe(true);
    }
    expect(ignored('.env.example')).toBe(false);
  });

  it('R0-01.AC8 the example env files list every variable the apps and migrations read, with no real values', () => {
    const example = `${readText('.env.example')}\n${readText('.env.migrate.example')}`;
    const listed = new Map(
      example
        .split('\n')
        .filter((line) => /^[A-Z][A-Z0-9_]*=/.test(line))
        .map((line) => {
          const [name = '', value = ''] = line.split('=');
          return [name, value];
        }),
    );

    const read = new Set<string>();
    const sourceFiles = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const path = join(dir, entry.name);
        if (entry.isDirectory()) return sourceFiles(path);
        return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [path] : [];
      });
    for (const workspace of workspaces) {
      for (const sub of ['src', 'app']) {
        const dir = join(repoRoot, workspace, sub);
        if (!existsSync(dir)) continue;
        for (const file of sourceFiles(dir)) {
          const text = readFileSync(file, 'utf8');
          for (const match of text.matchAll(
            /\benv(?:\.([A-Z][A-Z0-9_]*)|\[['"]([A-Z][A-Z0-9_]*)['"]\])/g,
          )) {
            read.add(match[1] ?? match[2] ?? '');
          }
        }
      }
    }

    expect(read.size).toBeGreaterThan(0);
    for (const name of read) {
      expect(listed.has(name), name).toBe(true);
    }
    // Only local, non-secret defaults: empty, a port number, a localhost URL, the Compose database, fake vendors
    // or a secret that says it is local.
    const localDefaults = [
      /^$/,
      /^\d+$/,
      /^http:\/\/localhost:\d+$/,
      /^postgres:\/\/\w+:\w+@localhost:\d+\/\w+$/,
      /^fake$/,
      /^(local-)+local$/,
    ];
    for (const [name, value] of listed) {
      expect(
        localDefaults.some((pattern) => pattern.test(value)),
        name,
      ).toBe(true);
    }
  });

  it('R0-01.AC9 CLAUDE.md lists the exact commands and the README says how to install and run each app', () => {
    const claude = readText('CLAUDE.md');
    expect(claude).not.toContain('(Exact commands are added here in Release 0.)');
    for (const command of ['pnpm typecheck', 'pnpm lint', 'pnpm test', 'pnpm db:migrate']) {
      expect(claude, command).toContain(command);
    }

    const readme = readText('README.md');
    for (const text of [
      'pnpm install',
      'pnpm --filter @app/api',
      'pnpm --filter @app/web',
      '.env.example',
    ]) {
      expect(readme, text).toContain(text);
    }
  });
});
