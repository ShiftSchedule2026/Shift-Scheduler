import { mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseEnv } from 'node:util';
import { describe, expect, it } from 'vitest';
import { addressesFor, setUpDatabase } from './setup.js';
import { createTestDatabase, noDatabase, rows } from '../test/test-database.js';

const neon =
  'postgresql://neondb_owner:npg_x@ep-quiet-sea-a1b2.eu-central-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require';
const direct = 'ep-quiet-sea-a1b2.eu-central-1.aws.neon.tech';
const pooled = 'ep-quiet-sea-a1b2-pooler.eu-central-1.aws.neon.tech';

describe('R0-03 setting up a new database', () => {
  it.each([neon, neon.replace(direct, pooled)])(
    'R0-03.AC8 gives each role its own address and strong password, from either Neon address',
    (adminUrl) => {
      const urls = Object.values(addressesFor(adminUrl)).map((value) => new URL(value));
      expect(urls.map(({ username, hostname }) => [username, hostname])).toEqual([
        ['app_owner', direct],
        ['app_api', pooled],
        ['app_auth', pooled],
      ]);
      const passwords = urls.map(({ password }) => password);
      expect(new Set(passwords).size).toBe(3);
      for (const password of passwords) expect(password).toMatch(/^[\w-]{43}$/);
      expect(urls.map(({ search }) => search)).toEqual(Array(3).fill('?sslmode=verify-full'));
    },
  );

  it('R0-03.AC8 keeps the passwords of an earlier try, whose roles may exist already', () => {
    const first = addressesFor(neon);
    expect(addressesFor(neon, first)).toEqual(first);
  });

  it.each(['', 'hunter2', 'https://user:hunter2@example.test/db', 'postgres://hunter2.test/db'])(
    'R0-03.AC8 refuses %j without repeating it',
    (typed) => {
      expect(() => addressesFor(typed)).toThrow(/^That is not a postgres:\/\/ address/);
      expect(() => addressesFor(typed)).not.toThrow(/hunter2/);
    },
  );

  it.skipIf(noDatabase)(
    'R0-03.AC8 prepares the database and saves the addresses for this user only',
    async () => {
      const database = await createTestDatabase('r0_03');
      try {
        const file = join(mkdtempSync(join(tmpdir(), 'r0-03-')), '.env.staging');
        // The roles belong to the whole server and exist by now, as after an earlier try.
        writeFileSync(
          file,
          Object.entries(database.env)
            .map((entry) => `${entry.join('=')}\n`)
            .join(''),
          { mode: 0o600 },
        );
        await setUpDatabase(database.env['DATABASE_ADMIN_URL'] ?? '', file);

        expect(statSync(file).mode & 0o777).toBe(0o600);
        const saved = parseEnv(readFileSync(file, 'utf8'));
        // The owner's own address is not among them.
        expect(Object.keys(saved).toSorted()).toEqual([
          'DATABASE_AUTH_URL',
          'DATABASE_MIGRATE_URL',
          'DATABASE_URL',
        ]);
        for (const [variable, role] of [
          ['DATABASE_MIGRATE_URL', 'app_owner'],
          ['DATABASE_URL', 'app_api'],
          ['DATABASE_AUTH_URL', 'app_auth'],
        ] as const) {
          const client = await database.connect(saved[variable]);
          expect(await rows(client, 'select current_user as role')).toEqual([{ role }]);
        }
      } finally {
        await database.drop();
      }
    },
  );
});
