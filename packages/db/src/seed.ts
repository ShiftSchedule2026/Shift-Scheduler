import { createHash } from 'node:crypto';
import { type AccessRole, labelPresets, signUpRequestSchema } from '@app/contracts';
import { hashPassword } from 'better-auth/crypto';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Client, Pool } from 'pg';
import { insertCompany, nextRecordCode } from './codes.js';
import { company } from './company.js';
import { companyContext, type WithCompany } from './company-context.js';
import { membership } from './membership.js';
import { type Env, required } from './migrate.js';
import { authAccount, person } from './sign-in-tables.js';

// The two companies of docs/TESTING.md, Test data. A ticket that adds a table adds its rows here.

/** The same id for the same key on every run and machine: that is how a second run adds nothing. */
function fixedId(key: string): string {
  const hex = createHash('sha256').update(key).digest('hex');
  // UUID version 8, the one for ids made in a way of our own (RFC 9562).
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-8${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

const companies = [
  {
    id: fixedId('company/Harbour Guard Security'),
    code: 'K7QX3M',
    name: 'Harbour Guard Security',
    country: 'IE',
    timeZone: 'Europe/Dublin',
    locale: 'en-IE',
    industryPreset: 'security',
    status: 'active',
    settings: { labels: labelPresets.security, flags: {} },
  },
  {
    id: fixedId('company/Meadowbrook Care'),
    code: 'M4DWBK',
    name: 'Meadowbrook Care',
    country: 'GB',
    timeZone: 'Europe/London',
    locale: 'en-GB',
    industryPreset: 'care',
    status: 'active',
    settings: { labels: labelPresets.care, flags: {} },
  },
] as const;

type CompanyName = (typeof companies)[number]['name'];

/**
 * Someone at a company. The same name at both companies is one person with one login.
 * `phoneEnding` is three digits: Ofcom keeps 07700 900000 to 900999 for fiction. Ireland has no
 * such mobile numbers that we know of, so Harbour Guard's people have these too.
 */
function member(
  companyName: CompanyName,
  accessRole: AccessRole,
  givenName: string,
  familyName: string,
  phoneEnding: string,
) {
  const name = `${givenName} ${familyName}`;
  return {
    name,
    givenName,
    familyName,
    companyName,
    accessRole,
    personId: fixedId(`person/${name}`),
    companyId: fixedId(`company/${companyName}`),
    membershipId: fixedId(`membership/${companyName}/${name}`),
    email: `${givenName}.${familyName}@example.com`.replace("'", '').toLowerCase(),
    phone: `+447700900${phoneEnding}`,
  };
}

/** Who a test acts as. It is also a `CompanyContext`, so `withCompany` takes it as it is. */
export type SeedMember = ReturnType<typeof member>;

const harbour = 'Harbour Guard Security';
const meadowbrook = 'Meadowbrook Care';

const people: readonly SeedMember[] = [
  member(harbour, 'owner', 'Niamh', 'Kelly', '101'),
  member(harbour, 'admin', 'Declan', 'Walsh', '102'),
  member(harbour, 'manager', 'Aoife', 'Byrne', '103'),
  member(harbour, 'manager', 'Tomasz', 'Nowak', '104'),
  member(harbour, 'worker', 'Sean', 'Murphy', '105'),
  member(harbour, 'worker', 'Priya', 'Sharma', '106'),
  member(harbour, 'worker', 'Liam', "O'Connor", '107'),
  member(harbour, 'worker', 'Chidi', 'Okafor', '108'),
  member(harbour, 'worker', 'Ciara', 'Doherty', '109'),
  member(harbour, 'worker', 'Mateusz', 'Zielinski', '110'),
  member(harbour, 'worker', 'Eoin', 'Gallagher', '111'),
  member(harbour, 'worker', 'Blessing', 'Eze', '112'),
  member(harbour, 'worker', 'Andrei', 'Popescu', '113'),
  member(harbour, 'worker', 'Sinead', 'Brennan', '114'),
  member(harbour, 'worker', 'Rafael', 'Souza', '115'),
  member(harbour, 'worker', 'Conor', 'Fitzgerald', '116'),
  member(harbour, 'worker', 'Imran', 'Hussain', '117'),
  member(harbour, 'worker', 'Orla', 'Keane', '118'),
  member(meadowbrook, 'owner', 'Margaret', 'Hughes', '201'),
  member(meadowbrook, 'manager', 'Grace', 'Adeyemi', '202'),
  member(meadowbrook, 'worker', 'Joseph', 'Mensah', '203'),
  member(meadowbrook, 'worker', 'Fatima', 'Begum', '204'),
  member(meadowbrook, 'worker', 'Chidi', 'Okafor', '205'),
  member(meadowbrook, 'worker', 'Emily', 'Carter', '206'),
  member(meadowbrook, 'worker', 'Maricel', 'Santos', '207'),
  member(meadowbrook, 'worker', 'Owen', 'Griffiths', '208'),
  member(meadowbrook, 'worker', 'Anjali', 'Nair', '209'),
  member(meadowbrook, 'worker', 'Tendai', 'Moyo', '210'),
  member(meadowbrook, 'worker', 'Hannah', 'Whitfield', '211'),
  member(meadowbrook, 'worker', 'Kwame', 'Boateng', '212'),
];

/** People of the test plan who need a table that does not exist yet. */
const pending = [
  {
    name: 'Helen Doyle',
    companyName: harbour,
    accessRole: 'client_viewer',
    waitsFor: 'the client table (R1-04)',
  },
] as const;

/** The seed person with this name. Someone who works for both companies needs `companyName` too. */
function as(name: string, companyName?: CompanyName): SeedMember {
  const [found, another] = people.filter(
    (one) => one.name === name && (!companyName || one.companyName === companyName),
  );
  if (another) throw new Error(`${name} works for both companies: say which one.`);
  if (found) return found;
  const waiting = pending.find((one) => one.name === name);
  if (waiting) throw new Error(`${name} is not in the seed yet: waits for ${waiting.waitsFor}.`);
  throw new Error(`The seed has nobody called ${name}${companyName ? ` at ${companyName}` : ''}.`);
}

export const seed = {
  companies,
  people,
  pending,
  /** Everyone's on a laptop and in CI. It is public, in `seed/README.md`, so refused elsewhere. */
  password: 'lantern by the harbour',
  as,
};

/**
 * Adds whatever is missing of the two companies to a migrated database, and changes nothing that
 * is already there. Refuses production (PRD OPS-04). A database that is not on this machine needs
 * `SEED_PASSWORD` and `SEED_INBOX` (R0-30).
 */
export async function seedDatabase(env: Env): Promise<void> {
  refuseProduction(env);
  const away = databaseVariables.some((variable) => !thisMachine.has(hostOf(env, variable)));
  const logins = away ? privateLogins(env) : publicLogins;
  const api = new Pool({ connectionString: required(env, 'DATABASE_URL') });
  const auth = new Pool({ connectionString: required(env, 'DATABASE_AUTH_URL') });
  try {
    await addLogins(auth, logins);
    const { withCompany } = companyContext(api);
    for (const one of companies) await addCompany(withCompany, one, logins);
  } catch (error) {
    throw away ? withoutValues(error) : error;
  } finally {
    await Promise.all([api.end(), auth.end()]);
  }
}

const databaseVariables = ['DATABASE_URL', 'DATABASE_AUTH_URL'] as const;
const thisMachine: ReadonlySet<string> = new Set(['localhost', '127.0.0.1', '::1']);

/** The host pg itself would connect to. This opens no connection. */
function hostOf(env: Env, variable: (typeof databaseVariables)[number]): string {
  return new Client({ connectionString: required(env, variable) }).host.toLowerCase();
}

/** What the seed people sign in with. */
interface Logins {
  password: string;
  emailOf: (one: SeedMember) => string;
}

const publicLogins: Logins = { password: seed.password, emailOf: ({ email }) => email };

/** The password and the inbox of whoever runs the seed. No error here repeats either of them. */
function privateLogins(env: Env): Logins {
  const password = required(env, 'SEED_PASSWORD');
  const inbox = required(env, 'SEED_INBOX').toLowerCase();
  if (password === seed.password) {
    throw new Error('SEED_PASSWORD is the public one of seed/README.md: choose another.');
  }
  // The API's own rules: with anything else, nobody could sign in.
  const [issue] = signUpRequestSchema.safeParse({ email: inbox, password }).error?.issues ?? [];
  if (issue) {
    const variable = issue.path[0] === 'email' ? 'SEED_INBOX' : 'SEED_PASSWORD';
    throw new Error(`${variable}: ${issue.message}`);
  }
  const [mailbox, domain] = inbox.split('@');
  return { password, emailOf: ({ email }) => `${mailbox}+${email.split('@')[0]}@${domain}` };
}

/** Drizzle's error and Postgres's details repeat the values of the row. The first cause does not. */
function withoutValues(error: unknown): Error {
  let first = error;
  while (first instanceof Error && first.cause !== undefined) first = first.cause;
  const { message, code } = first as { message?: string; code?: string };
  return new Error(`The seed stopped: ${message || code || 'unknown error'}`);
}

function refuseProduction(env: Env): void {
  if (env['NODE_ENV'] === 'production') {
    throw new Error('NODE_ENV is production: test data never goes there.');
  }
  const production = env['PRODUCTION_DATABASE_HOST'];
  if (!production) return;
  if (!/^[a-z0-9.-]+$/i.test(production)) {
    throw new Error('PRODUCTION_DATABASE_HOST must be a host name, with nothing around it.');
  }
  // One Neon database has two hosts: the direct one, and the pooled one with this in its name.
  const plain = (host: string) => host.toLowerCase().replace('-pooler.', '.');
  for (const variable of databaseVariables) {
    if (plain(hostOf(env, variable)) === plain(production)) {
      throw new Error(`${variable} points at production: test data never goes there.`);
    }
  }
}

/** One confirmed login with the same password for each person, whichever companies they are in. */
async function addLogins(auth: Pool, { password: plain, emailOf }: Logins): Promise<void> {
  const everyone = [...new Map(people.map((one) => [one.personId, one])).values()];
  const password = await hashPassword(plain);
  await drizzle(auth).transaction(async (tx) => {
    // Only the same id is skipped. A login made by hand with a seed person's email is an error:
    // the memberships would belong to nobody.
    await tx
      .insert(person)
      .values(
        everyone.map((one) => ({
          id: one.personId,
          name: '',
          email: emailOf(one),
          emailVerified: true,
        })),
      )
      .onConflictDoNothing({ target: person.id });
    await tx
      .insert(authAccount)
      .values(
        everyone.map(({ personId }) => ({
          userId: personId,
          accountId: personId,
          providerId: 'credential',
          password,
        })),
      )
      .onConflictDoNothing({ target: [authAccount.providerId, authAccount.accountId] });
  });
}

async function addCompany(
  withCompany: WithCompany,
  { code, ...values }: (typeof companies)[number],
  { emailOf }: Logins,
): Promise<void> {
  const companyId = values.id;
  await withCompany({ companyId, personId: null }, async (tx) => {
    const existing = await tx.select({ id: company.id }).from(company);
    if (existing.length === 0) await insertCompany(tx, values, () => code);

    const members = await tx.select({ id: membership.id }).from(membership);
    const present = new Set(members.map(({ id }) => id));
    for (const one of people) {
      if (one.companyId !== companyId || present.has(one.membershipId)) continue;
      const { personId, accessRole, givenName, familyName, phone } = one;
      await tx.insert(membership).values({
        id: one.membershipId,
        companyId,
        personId,
        code: await nextRecordCode(tx, companyId, 'PE'),
        status: 'active',
        accessRole,
        givenName,
        familyName,
        email: emailOf(one),
        phone,
        language: 'en',
      });
    }
  });
}

if (import.meta.main) {
  await seedDatabase(process.env);
  process.stdout.write('The two seed companies are ready. Logins: packages/db/seed/README.md\n');
}
