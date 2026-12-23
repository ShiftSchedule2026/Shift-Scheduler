import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import { repoRoot } from './helpers.js';

async function importFindings(code: string, folder: string) {
  const eslint = new ESLint({ cwd: repoRoot });
  const [result] = await eslint.lintText(code, { filePath: `${repoRoot}/${folder}/fixture.mjs` });
  return (result?.messages ?? []).filter((message) => message.ruleId?.startsWith('no-restricted-'));
}

const refused = [
  "import pg from 'pg';\npg.Pool();",
  "export { Client } from 'pg';",
  "import Client from 'pg/lib/client.js';\nClient();",
  "import { drizzle } from 'drizzle-orm/node-postgres';\ndrizzle();",
  "import { migrate } from 'drizzle-orm/node-postgres/migrator';\nmigrate();",
  "import { drizzle } from 'drizzle-orm/postgres-js';\ndrizzle();",
  "import { PgBoss } from 'pg-boss';\nPgBoss();",
  "export const pg = await import('pg');",
  "export const client = await import('drizzle-orm/node-postgres');",
];

describe('R0-07 only packages/db reaches the database', () => {
  it.each(refused)('R0-07.AC6 lint refuses, and points to withCompany: %s', async (code) => {
    for (const folder of ['apps/api/src', 'apps/web', 'packages/vendors/src', 'tests']) {
      const findings = await importFindings(code, folder);
      expect(findings.length, folder).toBeGreaterThan(0);
      for (const finding of findings) {
        expect(finding.severity).toBe(2);
        expect(finding.message).toContain('withCompany');
      }
    }
  });

  it.each([
    "import { eq } from 'drizzle-orm';\neq();",
    "import { alias } from 'drizzle-orm/pg-core';\nalias();",
    "import { withCompany } from '@app/db';\nwithCompany();",
  ])('R0-07.AC6 lint allows %s', async (code) => {
    expect(await importFindings(code, 'apps/api/src')).toEqual([]);
  });

  it('R0-07.AC6 packages/db itself may import the client', async () => {
    const code = "import pg from 'pg';\npg.Pool();";
    expect(await importFindings(code, 'packages/db/src')).toEqual([]);
  });
});
