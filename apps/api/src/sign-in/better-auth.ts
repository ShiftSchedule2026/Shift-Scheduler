import { createHmac } from 'node:crypto';
import {
  type SignInStore,
  authAccount,
  authSession,
  authVerification,
  newId,
  person,
} from '@app/db';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { createAuthEndpoint } from 'better-auth/api';
import { setSessionCookie } from 'better-auth/cookies';
import { betterAuth } from 'better-auth/minimal';
import { bearer, emailOTP } from 'better-auth/plugins';
import { z } from 'zod';

export const minutes = (count: number) => count * 60;
export const hours = (count: number) => minutes(count * 60);
export const days = (count: number) => hours(count * 24);

/** How long an emailed code works, in seconds (PRD D34). */
export const codeSeconds = minutes(10);
/** Wrong tries after which a code stops working (R0-10.AC2). */
export const codeTries = 5;

/** A keyed hash, for what a database must hold but never show. */
export const keyedHash = (secret: string, purpose: 'code' | 'email' | 'device', value: string) =>
  createHmac('sha256', secret).update(`${purpose}:${value}`).digest('base64url');

/**
 * Our own calls on Better Auth's sessions. Its sign-in gives every session the same length, and
 * ours depends on the person's role. `serverOnly` calls have no address, so nobody can reach them.
 */
const sessionsByRole = {
  id: 'sessions-by-role',
  endpoints: {
    startSession: createAuthEndpoint.serverOnly(
      { method: 'POST', body: z.object({ personId: z.string(), seconds: z.number() }) },
      async (ctx) => {
        const { personId, seconds } = ctx.body;
        const { internalAdapter } = ctx.context;
        const user = await internalAdapter.findUserById(personId);
        if (!user) throw new Error('This person has no login.');
        const expiresAt = new Date(Date.now() + seconds * 1000);
        const session = await internalAdapter.createSession(personId, false, { expiresAt }, true);
        await setSessionCookie(ctx, { session, user }, false, { maxAge: seconds });
      },
    ),
    /** Gives a session its full length again. False when it has ended meanwhile. */
    renewSession: createAuthEndpoint.serverOnly(
      { method: 'POST', body: z.object({ token: z.string(), seconds: z.number() }) },
      async (ctx) => {
        const { token, seconds } = ctx.body;
        const { internalAdapter } = ctx.context;
        const expiresAt = new Date(Date.now() + seconds * 1000);
        await internalAdapter.updateSession(token, { expiresAt, updatedAt: new Date() });
        const found = await internalAdapter.findSession(token);
        if (!found) return false;
        await setSessionCookie(ctx, found, false, { maxAge: seconds });
        return true;
      },
    ),
  },
};

/**
 * Better Auth, for passwords, emailed codes and sessions. Its own HTTP routes are never served: our
 * controller calls it, because they would offer ways in that we do not, such as a code alone.
 */
export function createBetterAuth(store: SignInStore, secret: string) {
  return betterAuth({
    secret,
    database: drizzleAdapter(store.db, {
      provider: 'pg',
      schema: { person, authSession, authAccount, authVerification },
      transaction: true,
    }),
    user: { modelName: 'person' },
    session: { modelName: 'authSession', disableSessionRefresh: true },
    account: { modelName: 'authAccount' },
    // A step between two pages is found by a random token, which the database only has a hash of.
    verification: { modelName: 'authVerification', storeIdentifier: 'hashed' },
    advanced: {
      useSecureCookies: true,
      // Only `security_event` keeps an address.
      ipAddress: { disableIpTracking: true },
      database: { generateId: () => newId() },
    },
    // Its messages can quote an email address. What fails is thrown, and we log that.
    logger: { disabled: true },
    telemetry: { enabled: false },
    plugins: [
      emailOTP({
        otpLength: 6,
        expiresIn: codeSeconds,
        allowedAttempts: codeTries,
        storeOTP: { hash: (code) => Promise.resolve(keyedHash(secret, 'code', code)) },
        // Never called: we send the emails ourselves.
        sendVerificationOTP: () => Promise.reject(new Error('Not used.')),
      }),
      // A token read from the database is not enough: it has to carry our signature.
      bearer({ requireSignature: true }),
      sessionsByRole,
    ],
  });
}

export type BetterAuth = ReturnType<typeof createBetterAuth>;
