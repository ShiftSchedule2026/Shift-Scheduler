import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import { type PackageJson, readJson, repoRoot } from './helpers.js';

async function importFindings(code: string, folder: string) {
  const eslint = new ESLint({ cwd: repoRoot });
  const [result] = await eslint.lintText(code, { filePath: `${repoRoot}/${folder}/fixture.mjs` });
  return (result?.messages ?? []).filter((message) => message.ruleId?.startsWith('no-restricted-'));
}

const vendors = [
  'resend',
  '@getbrevo/brevo',
  'posthog-node',
  'posthog-js/dist/module.slim.no-external.js',
  'twilio',
  'stripe',
  '@stripe/stripe-js',
  '@aws-sdk/client-s3',
  'expo-server-sdk',
  '@googlemaps/google-maps-services-js',
];

describe('R0-21 only packages/vendors reaches a vendor', () => {
  it.each(vendors)('R0-21.AC7 lint refuses %s everywhere else', async (name) => {
    for (const folder of ['apps/api/src', 'apps/web/app', 'packages/db/src', 'tests']) {
      for (const code of [
        `import sdk from '${name}';\nsdk();`,
        `export * from '${name}';`,
        `export const sdk = await import('${name}');`,
      ]) {
        const findings = await importFindings(code, folder);
        expect(findings, `${folder}: ${code}`).toHaveLength(1);
        expect(findings[0]?.severity).toBe(2);
        expect(findings[0]?.message).toContain('packages/vendors');
      }
    }
  });

  it('R0-21.AC7 packages/vendors may import them, but not the database client', async () => {
    const both = (name: string) =>
      importFindings(
        `import sdk from '${name}';\nsdk();\nexport const again = await import('${name}');`,
        'packages/vendors/src',
      );
    for (const name of vendors) expect(await both(name), name).toEqual([]);
    expect(await both('pg')).toHaveLength(2);
  });

  it('R0-21.AC7 the rule knows every vendor package that packages/vendors has', async () => {
    const { dependencies } = readJson<PackageJson>('packages/vendors/package.json');
    const names = Object.keys(dependencies ?? {}).filter((name) => !name.startsWith('@app/'));
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) {
      const findings = await importFindings(`import '${name}';`, 'apps/api/src');
      expect(findings, name).toHaveLength(1);
    }
  });

  it.each(['@app/vendors', '@app/vendors/messages', 'resend-notes', 'expo'])(
    'R0-21.AC7 lint allows %s',
    async (name) => {
      expect(await importFindings(`import '${name}';`, 'apps/api/src')).toEqual([]);
    },
  );
});
