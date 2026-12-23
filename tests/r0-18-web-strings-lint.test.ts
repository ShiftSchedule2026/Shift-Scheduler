import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import { type PackageJson, readJson, readText, repoRoot } from './helpers.js';

const eslint = new ESLint({ cwd: repoRoot });
const useT = 'Put this text in src/resources/en.json and show it with t().';

async function messages(source: string, filePath = 'apps/web/app/layout.tsx') {
  const [result] = await eslint.lintText(source, { filePath: `${repoRoot}/${filePath}` });
  return (result?.messages ?? [])
    .filter(({ ruleId }) => ruleId?.startsWith('no-restricted'))
    .map(({ message }) => message);
}

describe('R0-18 lint rules for the web app', () => {
  it('R0-18.AC3 a typed-in English word in JSX fails lint', async () => {
    for (const source of [
      `export const A = () => <p>Save</p>;`,
      `export const A = () => <p>{'Save'}</p>;`,
      'export const A = () => <p>{`Save`}</p>;',
      `export const A = () => <>Save</>;`,
      `export const A = () => <button aria-label="Close" />;`,
      `export const A = () => <button aria-label={'Close'} />;`,
      'export const A = () => <button aria-label={`Close`} />;',
      `export const A = () => <input placeholder="Name" />;`,
      `export const A = () => <img alt="Logo" />;`,
    ]) {
      expect(await messages(source), source).toEqual([useT]);
    }
  });

  it('R0-18.AC3 words through t(), marks and values pass', async () => {
    for (const source of [
      `declare const t: (key: string) => string;
export const A = () => <button aria-label={t('shell.skip')}>{t('shell.skip')}</button>;`,
      `export const A = ({ name }: { name: string }) => <p title={name}>{name} · 3</p>;`,
      `export const A = () => <a href="/sites" className="flex">{' '}</a>;`,
    ]) {
      expect(await messages(source), source).toEqual([]);
    }
  });

  it('R0-18.AC3 only the component catalogue, which no customer sees, may hold typed-in words', async () => {
    const typed = `export const A = () => <p>Save</p>;`;
    expect(await messages(typed, 'apps/web/app/catalogue/page.tsx')).toEqual([]);
    expect(await messages(typed, 'apps/web/app/layout.tsx')).toEqual([useT]);
    expect(await messages(typed, 'apps/web/src/states.tsx')).toEqual([useT]);
    // The catalogue is off unless a variable turns it on, on every page of it.
    expect(readText('.env.example')).toMatch(/^CATALOGUE_ENABLED=$/m);
  });

  it('R0-18.AC3 no web page or component has a typed-in word today', async () => {
    const results = await eslint.lintFiles(['apps/web/{app,src}/**/*.tsx']);
    expect(results.length).toBeGreaterThan(8);
    expect(results.flatMap((result) => result.messages.map(({ message }) => message))).toEqual([]);
  });

  it('R0-18.AC8 dates and numbers are formatted in one place', async () => {
    const source = `export const n = new Intl.NumberFormat('en-GB').format(1);`;
    expect(await messages(source, 'apps/web/app/layout.tsx')).toEqual([
      expect.stringContaining('src/format.ts'),
    ]);
    expect(await messages(source, 'apps/web/src/format.ts')).toEqual([]);
  });
});

describe('R0-18 CI', () => {
  it('R0-18.AC1 the browser job has Chromium, WebKit and Firefox', () => {
    expect(readText('.github/workflows/ci.yml')).toContain(
      'playwright install --with-deps chromium webkit firefox',
    );
  });

  it('R0-18.AC7 every build of the web app ends with the bundle scan', () => {
    expect(readJson<PackageJson>('apps/web/package.json').scripts?.['build']).toBe(
      'next build && node scripts/scan-bundle.ts .next/static',
    );
    expect(readText('.github/workflows/ci.yml')).toContain('run: pnpm test:e2e');
    expect(
      readJson<{ tasks: Record<string, { dependsOn?: string[] }> }>('turbo.json').tasks['test:e2e']
        ?.dependsOn,
    ).toContain('build');
  });
});
