import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import { repoRoot } from './helpers.js';

const zoneRules = new Set(['no-restricted-properties', 'no-restricted-syntax']);

async function zoneFindings(code: string) {
  const eslint = new ESLint({ cwd: repoRoot });
  const [result] = await eslint.lintText(code, { filePath: `${repoRoot}/tests/fixture.mjs` });
  return (result?.messages ?? []).filter((message) => zoneRules.has(message.ruleId ?? ''));
}

describe('R0-24 no code reads the machine time zone', () => {
  it.each([
    'export const hour = (d) => d.getHours();',
    'export const offset = (d) => d.getTimezoneOffset();',
    'export const day = (d) => d.getDay();',
    'export const shown = (d) => d.toLocaleString();',
    "export const shown = (d) => d.toLocaleTimeString('en-GB', { hour: '2-digit' });",
    "export const f = new Intl.DateTimeFormat('en-GB', { hour: '2-digit' });",
    'export const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;',
    'export const local = new Date(2027, 2, 28, 1, 30);',
    'export const zone = Temporal.Now.timeZoneId();',
    'export const today = Temporal.Now.plainDateISO();',
  ])('R0-24.AC10 lint refuses %s', async (code) => {
    const findings = await zoneFindings(code);
    expect(findings.length, code).toBeGreaterThan(0);
    expect(findings.every((finding) => finding.severity === 2)).toBe(true);
  });

  it.each([
    "export const shown = (d) => d.toLocaleString('en-GB', { timeZone: 'Europe/Dublin' });",
    "export const f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Dublin' });",
    'export const stamp = new Date().toISOString();',
    "export const at = new Date('2027-03-28T01:30:00Z').getTime();",
    "export const today = Temporal.Now.plainDateISO('Europe/Dublin');",
  ])('R0-24.AC10 lint allows %s', async (code) => {
    expect(await zoneFindings(code)).toEqual([]);
  });
});
