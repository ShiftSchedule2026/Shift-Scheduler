import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { labelPresets } from '@app/contracts';
import { verifyPassword } from 'better-auth/crypto';
import { Pool, type Client } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { companyContext } from './company-context.js';
import { membership } from './index.js';
import { seed, seedDatabase } from './seed.js';
import { createTestDatabase, noDatabase, rows } from '../test/test-database.js';

/** What `pnpm db:seed` runs after the build. */
const builtSeed = fileURLToPath(new URL('../dist/seed.js', import.meta.url));
const readme = readFileSync(new URL('../seed/README.md', import.meta.url), 'utf8');

const harbour = 'Harbour Guard Security';
const meadowbrook = 'Meadowbrook Care';

describe('R0-08 seed people', () => {
  it('R0-08.AC2 Helen Doyle is pending until the client table exists', () => {
    expect(seed.pending).toEqual([
      expect.objectContaining({ name: 'Helen Doyle', accessRole: 'client_viewer' }),
    ]);
    expect(() => seed.as('Helen Doyle')).toThrow(/Helen Doyle is not in the seed yet/);
  });

  it('R0-08.AC5 no email or phone number can belong to a real person', () => {
    for (const { email, phone } of seed.people) {
      expect(email).toMatch(/^[a-z]+\.[a-z]+@example\.com$/);
      // Ofcom keeps 07700 900000 to 900999 for fiction.
      expect(phone).toMatch(/^\+447700900\d{3}$/);
    }
    expect(new Set(seed.people.map(({ phone }) => phone)).size).toBe(seed.people.length);
  });

  it('R0-08.AC7 gives the person, company and role to act as', () => {
    const aoife = seed.as('Aoife Byrne');
    expect(aoife).toMatchObject({ name: 'Aoife Byrne', companyName: harbour });
    expect(aoife).toMatchObject({ accessRole: 'manager', email: 'aoife.byrne@example.com' });
    expect(seed.as('Grace Adeyemi').companyId).not.toBe(aoife.companyId);
    expect(() => seed.as('Nobody Here')).toThrow(/Nobody Here/);
  });

  it('R0-08.AC7 asks which company when the person works for both', () => {
    expect(() => seed.as('Chidi Okafor')).toThrow(/both companies/);
    const atHarbour = seed.as('Chidi Okafor', harbour);
    const atMeadowbrook = seed.as('Chidi Okafor', meadowbrook);
    expect(atHarbour.personId).toBe(atMeadowbrook.personId);
    expect(atHarbour.companyId).not.toBe(atMeadowbrook.companyId);
  });
});

describe('R0-08 production is refused', () => {
  // Nothing listens there, so a check that came too late would fail with another error.
  const env = {
    DATABASE_URL: 'postgres://app_api:x@ep-live-pooler.example.test:1/app',
    DATABASE_AUTH_URL: 'postgres://app_auth:x@ep-live-pooler.example.test:1/app',
  };

  it('R0-08.AC6 refuses to run with NODE_ENV=production', async () => {
    await expect(seedDatabase({ ...env, NODE_ENV: 'production' })).rejects.toThrow(
      /NODE_ENV is production/,
    );
  });

  it.each([
    ['the same host', 'ep-live-pooler.example.test'],
    ["Neon's direct host for a pooled address", 'ep-live.example.test'],
    ['another spelling', 'EP-Live.Example.test'],
  ])('R0-08.AC6 refuses the production host: %s', async (_name, host) => {
    await expect(seedDatabase({ ...env, PRODUCTION_DATABASE_HOST: host })).rejects.toThrow(
      /DATABASE_URL points at production/,
    );
  });

  it('R0-08.AC6 checks the address for logins, and a host given as a parameter', async () => {
    const elsewhere = 'postgres://app_api:x@localhost:1/app';
    const production = { PRODUCTION_DATABASE_HOST: 'ep-live.example.test' };
    await expect(seedDatabase({ ...env, ...production, DATABASE_URL: elsewhere })).rejects.toThrow(
      /DATABASE_AUTH_URL points at production/,
    );
    await expect(
      seedDatabase({
        ...env,
        ...production,
        DATABASE_URL: `${elsewhere}?host=ep-live.example.test`,
      }),
    ).rejects.toThrow(/DATABASE_URL points at production/);
  });

  it('R0-08.AC6 a wrong value in the variable does not switch the check off', async () => {
    await expect(
      seedDatabase({ ...env, PRODUCTION_DATABASE_HOST: 'postgres://ep-live.example.test/app' }),
    ).rejects.toThrow(/PRODUCTION_DATABASE_HOST must be a host name/);
  });
});

describe.skipIf(noDatabase)('R0-08 seeded database', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let admin: Client;

  beforeAll(async () => {
    database = await createTestDatabase('r0_08');
    admin = await database.connect(database.env['DATABASE_ADMIN_URL']);
    execFileSync(process.execPath, [builtSeed], { env: database.env });
  });

  afterAll(() => database.drop());

  const people = () =>
    rows<{ company: string; name: string; role: string; status: string; phone: string }>(
      admin,
      `select company.name as company, given_name || ' ' || family_name as name,
              access_role as role, membership.status, phone
       from membership join company on company.id = company_id order by membership.code`,
    );

  it('R0-08.AC1 creates both companies with their country, zone and preset', async () => {
    const companies = await rows(
      admin,
      `select name, country, time_zone, industry_preset, settings->'labels' as labels
       from company order by name`,
    );
    expect(companies).toEqual([
      {
        name: harbour,
        country: 'IE',
        time_zone: 'Europe/Dublin',
        industry_preset: 'security',
        labels: labelPresets.security,
      },
      {
        name: meadowbrook,
        country: 'GB',
        time_zone: 'Europe/London',
        industry_preset: 'care',
        labels: labelPresets.care,
      },
    ]);
  });

  it('R0-08.AC2 everyone named in the test plan has their role', async () => {
    const found = await people();
    const withRole = (company: string, role: string) =>
      found.filter((one) => one.company === company && one.role === role).map(({ name }) => name);

    expect(withRole(harbour, 'owner')).toEqual(['Niamh Kelly']);
    expect(withRole(harbour, 'admin')).toEqual(['Declan Walsh']);
    expect(withRole(harbour, 'manager')).toEqual(['Aoife Byrne', 'Tomasz Nowak']);
    expect(withRole(harbour, 'worker')).toHaveLength(14);
    expect(withRole(harbour, 'worker')).toEqual(
      expect.arrayContaining(['Sean Murphy', 'Priya Sharma', "Liam O'Connor", 'Chidi Okafor']),
    );
    expect(withRole(meadowbrook, 'owner')).toEqual(['Margaret Hughes']);
    expect(withRole(meadowbrook, 'admin')).toEqual([]);
    expect(withRole(meadowbrook, 'manager')).toEqual(['Grace Adeyemi']);
    expect(withRole(meadowbrook, 'worker')).toHaveLength(10);
    expect(withRole(meadowbrook, 'worker')).toEqual(
      expect.arrayContaining(['Joseph Mensah', 'Fatima Begum', 'Chidi Okafor']),
    );
    expect(found.filter(({ status }) => status !== 'active')).toEqual([]);
    expect(found.map(({ name }) => name)).not.toContain('Helen Doyle');
  });

  it('R0-08.AC3 Chidi Okafor has one login, and a phone number of his own in each company', async () => {
    const logins = await rows<{ id: string }>(
      admin,
      "select id from person where email = 'chidi.okafor@example.com'",
    );
    expect(logins).toHaveLength(1);
    const profiles = await rows<{ person_id: string; company_id: string; phone: string }>(
      admin,
      "select person_id, company_id, phone from membership where family_name = 'Okafor'",
    );
    expect(profiles.map(({ person_id }) => person_id)).toEqual([logins[0]?.id, logins[0]?.id]);
    expect(new Set(profiles.map(({ company_id }) => company_id)).size).toBe(2);
    expect(new Set(profiles.map(({ phone }) => phone)).size).toBe(2);
  });

  it('R0-08.AC4 a second run changes nothing', async () => {
    const everything = async () => ({
      company: await rows(admin, 'select * from company order by id'),
      counters: await rows(admin, 'select * from company_counter order by company_id, prefix'),
      membership: await rows(admin, 'select * from membership order by id'),
      person: await rows(admin, 'select * from person order by id'),
      account: await rows(admin, 'select * from auth_account order by id'),
    });
    const before = await everything();
    await seedDatabase(database.env);
    expect(await everything()).toEqual(before);
  });

  it('R0-08.AC5 every login in the README is confirmed and has the password given there', async () => {
    const password = /^Password: `(.+)`$/m.exec(readme)?.[1] ?? '';
    expect(password).toBe(seed.password);
    const listed = [...readme.matchAll(/^\| ([^|]+?) +\| (\S+@example\.com) +\|/gm)];
    const logins = await rows<{
      id: string;
      email: string;
      email_verified: boolean;
      provider_id: string;
      account_id: string;
      password: string;
    }>(
      admin,
      `select person.id, email, email_verified, provider_id, account_id, password
       from person left join auth_account on person_id = person.id`,
    );
    expect(logins.map(({ email }) => email).toSorted()).toEqual(
      [...new Set(listed.map(([, , email]) => email))].toSorted(),
    );
    for (const login of logins) {
      expect(login).toMatchObject({
        email_verified: true,
        provider_id: 'credential',
        account_id: login.id,
      });
    }
    for (const hash of new Set(logins.map((login) => login.password))) {
      expect(await verifyPassword({ hash, password })).toBe(true);
    }
  });

  it('R0-08.AC7 the context reads that company and no other', async () => {
    const pool = new Pool({ connectionString: database.env['DATABASE_URL'] });
    try {
      const aoife = seed.as('Aoife Byrne');
      const found = await companyContext(pool).withCompany(aoife, (tx) =>
        tx.select().from(membership),
      );
      expect(new Set(found.map(({ companyId }) => companyId))).toEqual(new Set([aoife.companyId]));
      expect(found.find(({ id }) => id === aoife.membershipId)).toMatchObject({
        personId: aoife.personId,
        accessRole: aoife.accessRole,
        givenName: 'Aoife',
      });
    } finally {
      await pool.end();
    }
  });
});
