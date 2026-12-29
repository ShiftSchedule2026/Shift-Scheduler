import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { verifyPassword } from 'better-auth/crypto';
import type { Client } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { seed, seedDatabase } from './seed.js';
import { createTestDatabase, noDatabase, rows } from '../test/test-database.js';

/** What `pnpm db:seed` runs after the build. */
const builtSeed = fileURLToPath(new URL('../dist/seed.js', import.meta.url));
const repoRoot = fileURLToPath(new URL('../../..', import.meta.url));
const read = (file: string) => readFileSync(new URL(file, `file://${repoRoot}`), 'utf8');

// Made up, for these tests only.
const password = 'a made-up phrase for tests';
const inbox = 'QA@inbox.example.test';
const given = { SEED_PASSWORD: password, SEED_INBOX: inbox };

/** Nothing listens on port 1, so a check that came too late would fail with another error. */
const at = (api: string, auth = api) => ({
  DATABASE_URL: `postgres://app_api:x@${api}:1/app`,
  DATABASE_AUTH_URL: `postgres://app_auth:x@${auth}:1/app`,
});
const staging = 'ep-staging.example.test';

const refusal = async (env: Record<string, string>): Promise<string> => {
  try {
    await seedDatabase(env);
  } catch (error) {
    return String(error);
  }
  throw new Error('The seed did not refuse.');
};

describe('R0-30 away from the laptop', () => {
  it.each([
    ['both addresses', at(staging)],
    ['the address for the API', at(staging, 'localhost')],
    ['the address for logins', at('localhost', staging)],
    [
      'a host given as a parameter',
      { ...at('localhost'), DATABASE_URL: `postgres:///app?host=${staging}` },
    ],
    ['a name that only starts like the laptop', at('localhost.example.test')],
  ])('R0-30.AC1 refuses without either variable: %s', async (_name, env) => {
    expect(await refusal({ ...env, SEED_INBOX: inbox })).toMatch(/SEED_PASSWORD is not set/);
    expect(await refusal({ ...env, SEED_PASSWORD: password })).toMatch(/SEED_INBOX is not set/);
    expect(await refusal({ ...env, ...given, SEED_INBOX: '' })).toMatch(/SEED_INBOX is not set/);
  });

  it('R0-30.AC2 refuses the public password, and one under 12 characters', async () => {
    const withPassword = (value: string) =>
      refusal({ ...at(staging), ...given, SEED_PASSWORD: value });
    expect(await withPassword(seed.password)).toMatch(/SEED_PASSWORD is the public one/);
    expect(await withPassword('elevenchars')).toMatch(/SEED_PASSWORD: .*12 characters/);
    // Long enough: it goes on, and finds no database.
    expect(await withPassword('twelve-chars')).not.toMatch(/SEED_PASSWORD/);
  });

  it('R0-30.AC3 refuses an inbox that is not an email address', async () => {
    const answer = await refusal({ ...at(staging), ...given, SEED_INBOX: 'not-an-address' });
    expect(answer).toMatch(/SEED_INBOX: /);
    expect(answer).not.toContain('not-an-address');
  });

  it.each(['localhost', 'LOCALHOST', '127.0.0.1', '[::1]'])(
    'R0-30.AC4 needs neither variable on %s',
    async (host) => {
      expect(await refusal(at(host))).not.toMatch(/SEED_/);
    },
  );

  it('R0-30.AC5 no refusal repeats the password or the inbox', async () => {
    for (const env of [
      { ...at(staging), ...given },
      { ...at(staging), SEED_PASSWORD: password },
      { ...at(staging), SEED_INBOX: inbox },
      { ...at(staging), ...given, SEED_PASSWORD: 'elevenchars' },
      { ...at(staging), ...given, SEED_PASSWORD: seed.password },
    ]) {
      expect(await refusal(env)).not.toMatch(/made-up|elevenchars|lantern|inbox\.example/i);
    }
  });

  it('R0-30.AC5 .env.example lists both variables, empty, and no file gives them a value', () => {
    expect(read('.env.example')).toMatch(/^SEED_PASSWORD=$/m);
    expect(read('.env.example')).toMatch(/^SEED_INBOX=$/m);
    // A value read from another variable, `=$` or `="$`, is not one.
    const search = ['grep', '-nE', 'SEED_(PASSWORD|INBOX)=["\']?[^"\'$[:space:]`]'];
    const found = spawnSync('git', search, { cwd: repoRoot, encoding: 'utf8' });
    expect(found).toMatchObject({ status: 1, stdout: '' });
  });

  it('R0-30.AC6 production is refused whatever the variables say', async () => {
    const env = { ...at(staging), ...given };
    expect(await refusal({ ...env, NODE_ENV: 'production' })).toMatch(/NODE_ENV is production/);
    expect(await refusal({ ...env, PRODUCTION_DATABASE_HOST: staging })).toMatch(
      /DATABASE_URL points at production/,
    );
    // Without them too, production is the reason given.
    expect(await refusal({ ...at(staging), PRODUCTION_DATABASE_HOST: staging })).toMatch(
      /DATABASE_URL points at production/,
    );
  });
});

describe.skipIf(noDatabase)('R0-30 seeded databases', () => {
  const databases: Awaited<ReturnType<typeof createTestDatabase>>[] = [];

  /** An empty database, and the same one at an address that is not one of the laptop's three. */
  async function create(name: string) {
    const database = await createTestDatabase(name);
    databases.push(database);
    const away = { ...database.env };
    for (const variable of ['DATABASE_URL', 'DATABASE_AUTH_URL']) {
      const address = new URL(away[variable] ?? '');
      address.hostname = '0.0.0.0';
      away[variable] = address.href;
    }
    const admin = await database.connect(database.env['DATABASE_ADMIN_URL']);
    return { local: database.env, away, admin };
  }

  const run = (env: Record<string, string>) => {
    const { status, stdout, stderr } = spawnSync(process.execPath, [builtSeed], {
      env,
      encoding: 'utf8',
    });
    return { status, output: stdout + stderr };
  };

  const logins = (admin: Client) =>
    rows<{ id: string; email: string; hash: string }>(
      admin,
      `select person.id, email, password as hash
       from person join auth_account on person_id = person.id order by email`,
    );

  let first: Awaited<ReturnType<typeof create>>;
  beforeAll(async () => {
    first = await create('r0_30');
  });
  afterAll(async () => {
    for (const database of databases) await database.drop();
  });

  it('R0-30.AC1 a refused run writes nothing', async () => {
    const { away, admin } = first;
    expect(run({ ...away, SEED_INBOX: inbox }).status).not.toBe(0);
    expect(
      await rows(
        admin,
        `select (select count(*)::int from person) as people,
                (select count(*)::int from company) as companies`,
      ),
    ).toEqual([{ people: 0, companies: 0 }]);
  });

  it('R0-30.AC3 every login has the given password and its own address in the inbox', async () => {
    const { away, admin } = first;
    const { status, output } = run({ ...away, ...given });
    expect({ status, output }).toMatchObject({ status: 0 });
    // R0-30.AC5
    expect(output).not.toMatch(/made-up|inbox\.example/i);

    const found = await logins(admin);
    // Sign-in looks an address up in lower case.
    expect(found.map(({ email }) => email)).toEqual(
      [...new Set(seed.people.map(({ email }) => email))]
        .map((email) => `qa+${email.replace('@example.com', '@inbox.example.test')}`)
        .toSorted(),
    );
    expect(found.map(({ email }) => email)).toContain('qa+niamh.kelly@inbox.example.test');
    for (const hash of new Set(found.map((login) => login.hash))) {
      expect(await verifyPassword({ hash, password })).toBe(true);
      expect(await verifyPassword({ hash, password: seed.password })).toBe(false);
    }

    const memberships = await rows<{ family_name: string; email: string; login: string }>(
      admin,
      `select family_name, membership.email, person.email as login
       from membership left join person on person.id = person_id`,
    );
    expect(memberships).toHaveLength(seed.people.length);
    for (const { email, login } of memberships) expect(email).toBe(login);
    const chidi = memberships.filter(({ family_name }) => family_name === 'Okafor');
    expect(chidi).toHaveLength(2);
    expect(new Set(chidi.map(({ login }) => login)).size).toBe(1);
  });

  it('R0-30.AC4 on a laptop the README decides, even with the variables set', async () => {
    const { local, admin } = await create('r0_30_local');
    expect(run({ ...local, ...given })).toMatchObject({ status: 0 });
    const found = await logins(admin);
    expect(found.map(({ email }) => email)).toEqual(
      [...new Set(seed.people.map(({ email }) => email))].toSorted(),
    );
    const hash = found[0]?.hash ?? '';
    expect(await verifyPassword({ hash, password: seed.password })).toBe(true);
  });

  it('R0-30.AC5 a database error names the rule that was broken and no address', async () => {
    const { away, admin } = await create('r0_30_error');
    // Someone signed up by hand with a seed person's address. Postgres repeats it in its answer.
    await admin.query(
      "insert into person (id, name, email, email_verified) values (gen_random_uuid(), '', 'qa+niamh.kelly@inbox.example.test', true)",
    );
    const { status, output } = run({ ...away, ...given });
    expect(status).not.toBe(0);
    expect(output).toContain('person_email_unique');
    expect(output).not.toMatch(/made-up|inbox\.example|niamh/i);
  });
});

describe('R0-30 staging runbook', () => {
  const runbook = read('docs/runbooks/environments.md');
  const section = runbook.split('\n## ').find((part) => part.startsWith('Seed staging')) ?? '';

  it('R0-30.AC7 the steps ask for every secret, hidden, and write none down', () => {
    expect(section).toContain('pnpm db:seed');
    const [seedStep = '', checkStep = ''] = [...section.matchAll(/```bash\n([\s\S]*?)```/g)].map(
      (match) => match[1] ?? '',
    );
    for (const variable of ['DATABASE_URL', 'DATABASE_AUTH_URL', 'SEED_PASSWORD', 'SEED_INBOX']) {
      // Its value comes from a variable that `read -rs` filled.
      const from = new RegExp(`\\b${variable}="\\$(\\w+)"`).exec(seedStep)?.[1];
      expect(from).toBeDefined();
      expect(seedStep).toContain(`read -rs "${from}?`);
    }
    expect(checkStep).toContain('read -rs "password?');
    expect(section).not.toMatch(/postgres(ql)?:\/\/|\.neon\.tech/);
  });

  it('R0-30.AC7 the result has its row in the table of live checks', () => {
    expect(runbook).toMatch(/^\| R0-30\.AC7 .+ \|.*\|.+\|$/m);
  });

  // Done by a founder, by hand: the runbook has the steps and the result.
  it.todo('R0-30.AC7 Niamh Kelly signs in on staging with the private password only');
});
