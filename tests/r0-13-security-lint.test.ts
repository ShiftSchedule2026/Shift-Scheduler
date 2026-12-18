import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import { repoRoot } from './helpers.js';

async function lintText(code: string) {
  const eslint = new ESLint({ cwd: repoRoot });
  const [result] = await eslint.lintText(code, { filePath: `${repoRoot}/tests/fixture.mjs` });
  return result?.messages ?? [];
}

describe('R0-13 security static analysis', () => {
  it('R0-13.AC11 fails lint (an error, not a warning) on high-severity security findings', async () => {
    const findings = [
      'export function run(input) { return eval(input); }',
      "import { exec } from 'node:child_process';\nexport function run(input) { exec(input); }",
      'export function load(name) { return require(name); }',
      'export const pattern = /(a+)+$/;',
    ];

    for (const code of findings) {
      const messages = await lintText(code);
      const security = messages.filter((message) => message.ruleId?.startsWith('security/'));
      expect(security.length, code).toBeGreaterThan(0);
      expect(
        security.some((message) => message.severity === 2),
        code,
      ).toBe(true);
    }
  });

  it('R0-13.AC11 leaves ordinary code alone', async () => {
    const messages = await lintText('export function add(a, b) { return a + b; }\n');
    expect(messages.filter((message) => message.ruleId?.startsWith('security/'))).toEqual([]);
  });
});
