import type { SecurityEventName, SecurityOutcome } from '@app/contracts';
import { and, eq, gt, inArray, lt, ne, or, sql } from 'drizzle-orm';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { ignoreLostConnection, type Transaction } from './company-context.js';
import {
  authAccount,
  authSession,
  person,
  rememberedDevice,
  securityEvent,
} from './sign-in-tables.js';

/** Who made a call, as `security_event` keeps it. */
export interface SignInCaller {
  ipAddress: string;
  userAgent: string | null;
}

export interface NewSecurityEvent extends SignInCaller {
  event: SecurityEventName;
  outcome: SecurityOutcome;
  personId?: string | null;
  emailHash?: string | null;
  route?: string;
  targetId?: string | null;
}

/** One login, by its email address. */
export interface Login {
  id: string;
  confirmed: boolean;
  passwordHash: string | null;
}

/** The name Better Auth gives an account that signs in with a password. */
const passwordProvider = 'credential';

/** Failures before this no longer make anyone wait. */
const remembered = sql`now() - interval '15 minutes'`;

/** A wrong password, or a wrong code after a right one. */
const failedSignIn = and(
  inArray(securityEvent.event, ['sign_in', 'sign_in_code']),
  ne(securityEvent.outcome, 'success'),
);

async function savePassword(tx: Transaction, userId: string, password: string): Promise<void> {
  await tx
    .insert(authAccount)
    .values({ userId, accountId: userId, providerId: passwordProvider, password })
    .onConflictDoUpdate({
      target: [authAccount.providerId, authAccount.accountId],
      set: { password, updatedAt: sql`now()` },
    });
}

/**
 * The login tables, as `app_auth` at `url`. Better Auth reads and writes sessions and codes through
 * `db`. What has to happen in one transaction is here. Every email address is in lower case.
 */
export function signInStore(url: string) {
  // Idle connections do not keep a finished script running.
  const pool = new Pool({ connectionString: url, allowExitOnIdle: true });
  pool.on('error', ignoreLostConnection);
  const db: NodePgDatabase = drizzle(pool);

  /** Events are kept for 90 days (PRD 20.4). Each new one deletes those that are older. */
  const deleteOldEvents = () =>
    db.delete(securityEvent).where(lt(securityEvent.createdAt, sql`now() - interval '90 days'`));

  return {
    db,

    async findLogin(email: string): Promise<Login | undefined> {
      const [login] = await db
        .select({
          id: person.id,
          confirmed: person.emailVerified,
          passwordHash: authAccount.password,
        })
        .from(person)
        .leftJoin(
          authAccount,
          and(eq(authAccount.userId, person.id), eq(authAccount.providerId, passwordProvider)),
        )
        .where(eq(person.email, email));
      return login;
    },

    /**
     * Keeps a sign-up whose code is still to come, in place of an earlier unfinished one. A
     * confirmed login is left as it is.
     */
    savePendingSignUp: (email: string, passwordHash: string) =>
      db.transaction(async (tx): Promise<{ id: string; confirmed: boolean }> => {
        await tx.insert(person).values({ email, name: '' }).onConflictDoNothing();
        const [found] = await tx
          .select({ id: person.id, confirmed: person.emailVerified })
          .from(person)
          .where(eq(person.email, email))
          .for('update');
        if (!found) throw new Error('The sign-up was not saved.');
        if (!found.confirmed) await savePassword(tx, found.id, passwordHash);
        return found;
      }),

    /**
     * Confirms a sign-up with the password chosen in it, whatever a later sign-up with the same
     * address saved. Undefined when the address was confirmed before: nothing is changed.
     */
    confirmSignUp: (email: string, passwordHash: string) =>
      db.transaction(async (tx): Promise<string | undefined> => {
        const [confirmed] = await tx
          .update(person)
          .set({ emailVerified: true })
          .where(and(eq(person.email, email), eq(person.emailVerified, false)))
          .returning({ id: person.id });
        if (confirmed) await savePassword(tx, confirmed.id, passwordHash);
        return confirmed?.id;
      }),

    /**
     * Saves a password chosen after a reset code, which proved the address. Ends every session, and
     * forgets every device.
     */
    resetPassword: (personId: string, passwordHash: string) =>
      db.transaction(async (tx): Promise<void> => {
        await tx.update(person).set({ emailVerified: true }).where(eq(person.id, personId));
        await savePassword(tx, personId, passwordHash);
        await tx.delete(authSession).where(eq(authSession.userId, personId));
        await tx.delete(rememberedDevice).where(eq(rememberedDevice.personId, personId));
      }),

    async isRemembered(personId: string, tokenHash: string): Promise<boolean> {
      const found = await db
        .select({ id: rememberedDevice.id })
        .from(rememberedDevice)
        .where(
          and(
            eq(rememberedDevice.personId, personId),
            eq(rememberedDevice.tokenHash, tokenHash),
            gt(rememberedDevice.expiresAt, sql`now()`),
          ),
        );
      return found.length > 0;
    },

    /**
     * Remembers a device for this person, under a new token. Whoever else it is remembered for moves
     * to that token too. The old one stops working, so a token that somebody planted in this browser
     * is never the one remembered.
     */
    rememberDevice: (device: {
      personId: string;
      tokenHash: string;
      oldTokenHash: string | undefined;
      seconds: number;
    }) =>
      db.transaction(async (tx): Promise<void> => {
        const { personId, tokenHash, oldTokenHash, seconds } = device;
        const onOldToken = eq(rememberedDevice.tokenHash, oldTokenHash ?? '');
        await tx
          .delete(rememberedDevice)
          .where(
            or(
              lt(rememberedDevice.expiresAt, sql`now()`),
              and(onOldToken, eq(rememberedDevice.personId, personId)),
            ),
          );
        await tx.update(rememberedDevice).set({ tokenHash }).where(onOldToken);
        await tx.insert(rememberedDevice).values({
          personId,
          tokenHash,
          expiresAt: sql`now() + make_interval(secs => ${seconds})`,
        });
      }),

    /**
     * Before a password is checked: records the attempt as failed, so that attempts made at the same
     * moment count each other. `waitAfter` says how many seconds must pass after so many failures.
     * While they have not, the attempt is recorded as refused and `waitSeconds` is above 0.
     */
    beginSignIn: (
      caller: SignInCaller & { emailHash: string },
      waitAfter: (failures: number) => number,
    ) =>
      db.transaction(async (tx): Promise<{ eventId: string; waitSeconds: number }> => {
        const { emailHash } = caller;
        await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${emailHash}, 0))`);
        const sameAddress = eq(securityEvent.emailHash, emailHash);
        const lastSuccess = tx
          .select({ at: sql`max(${securityEvent.createdAt})` })
          .from(securityEvent)
          .where(and(sameAddress, eq(securityEvent.outcome, 'success')));
        const [recent] = await tx
          .select({
            failures: sql<number>`count(*)::int`,
            secondsAgo: sql<number>`coalesce(extract(epoch from clock_timestamp() - max(${securityEvent.createdAt})), 0)::float8`,
          })
          .from(securityEvent)
          .where(
            and(
              sameAddress,
              eq(securityEvent.event, 'sign_in'),
              eq(securityEvent.outcome, 'failure'),
              gt(securityEvent.createdAt, remembered),
              gt(securityEvent.createdAt, sql`coalesce((${lastSuccess}), '-infinity')`),
            ),
          );
        const { failures, secondsAgo } = recent ?? { failures: 0, secondsAgo: 0 };
        const waitSeconds = Math.max(0, Math.ceil(waitAfter(failures) - secondsAgo));
        const [attempt] = await tx
          .insert(securityEvent)
          .values({ ...caller, event: 'sign_in', outcome: waitSeconds > 0 ? 'refused' : 'failure' })
          .returning({ id: securityEvent.id });
        if (!attempt) throw new Error('The sign-in attempt was not recorded.');
        return { eventId: attempt.id, waitSeconds };
      }),

    /** After the password was checked: whose it was, and whether it was right. */
    async endSignIn(
      eventId: string,
      result: { outcome: SecurityOutcome; personId: string | null },
    ): Promise<void> {
      await db.update(securityEvent).set(result).where(eq(securityEvent.id, eventId));
      await deleteOldEvents();
    },

    /** Failed and refused sign-ins of the last `minutes`: all of them, and those for one address. */
    async countFailedSignIns(
      emailHash: string,
      minutes: number,
    ): Promise<{ all: number; forAddress: number }> {
      const [counts] = await db
        .select({
          all: sql<number>`count(*)::int`,
          forAddress: sql<number>`(count(*) filter (where ${securityEvent.emailHash} = ${emailHash}))::int`,
        })
        .from(securityEvent)
        .where(
          and(
            failedSignIn,
            gt(securityEvent.createdAt, sql`now() - make_interval(mins => ${minutes})`),
          ),
        );
      return counts ?? { all: 0, forAddress: 0 };
    },

    async recordEvent(event: NewSecurityEvent): Promise<void> {
      await db.insert(securityEvent).values(event);
      await deleteOldEvents();
    },
  };
}

export type SignInStore = ReturnType<typeof signInStore>;
