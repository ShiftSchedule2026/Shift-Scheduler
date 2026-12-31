import { randomBytes } from 'node:crypto';
import type {
  ChoosePasswordResponse,
  CodeNeededResponse,
  NewPasswordRequest,
  SecurityEventName,
  SignedInResponse,
  SignedOutResponse,
  SignInRequest,
  SignInResponse,
  SignUpRequest,
} from '@app/contracts';
import {
  type CountHit,
  type SignInCaller,
  membership,
  newId,
  signInStore,
  withPerson,
} from '@app/db';
import { isBreachedPassword } from '@app/vendors';
import { sendEmail } from '@app/vendors/messages';
import type { BeforeApplicationShutdown } from '@nestjs/common';
import { isAPIError } from 'better-auth/api';
import { parseCookies } from 'better-auth/cookies';
import { ApiProblem } from '../http/problem.js';
import type { JsonLogger } from '../logging/logger.js';
import { accountEmail } from '../notifications/account-email.js';
import { rateLimiter } from '../rate-limit/rate-limit.js';
import { messages } from '../resources/messages.js';
import { waitAfter, watchFailedSignIns } from './back-off.js';
import {
  codeSeconds,
  codeTries,
  createBetterAuth,
  days,
  hours,
  keyedHash,
  minutes,
} from './better-auth.js';

/** One call to the API: its headers, and who made it. */
export interface Call extends SignInCaller {
  headers: Headers;
}

/** The body of an answer, with the headers that set or clear cookies. */
export interface Answer<Body> {
  body: Body;
  headers: Headers;
}

export interface SignInOptions {
  authUrl: string;
  secret: string;
  /** The web app, for the link in an email. */
  webOrigin: string;
  countHit: CountHit;
  logger: JsonLogger;
}

/**
 * What a person has done so far, kept on the server between two pages. A cookie holds the random
 * token that finds it. A sign-up keeps its own password: were it read from the login, somebody
 * signing up with another person's address could have that person confirm a password not theirs. A
 * sign-in keeps the hash its password matched, so a reset in between ends it.
 */
type Step =
  | { for: 'sign_in'; email: string; passwordHash: string }
  | { for: 'sign_up'; email: string; passwordHash: string }
  | { for: 'password_reset'; email: string }
  | { for: 'choose_password'; email: string; personId: string };

type CodeStep = Extract<Step, { for: CodeNeededResponse['codeFor'] }>;

const stepCookie = '__Secure-sign_in_step';
/** Holds a random token that stands for this device, whoever uses it. Signing out leaves it. */
const deviceCookie = '__Secure-device';
/** From the code that was entered on it. Signing in again does not make it longer (PRD D34). */
const deviceSeconds = days(30);
/** After a right reset code, the time to choose a password (PRD 21, A17). */
const choosePasswordSeconds = minutes(30);

/** The names Better Auth's plugin has for our codes. A code for one is refused for the others. */
const codeTypes = {
  sign_in: 'sign-in',
  sign_up: 'email-verification',
  password_reset: 'forget-password',
} as const;

/** Since last use (PRD 18.1, NFR-SEC-04). */
const sessionSeconds = { worker: days(30), others: hours(12) };
/** A session gets its full length again when it is used, but at most this often. */
const renewEverySeconds = hours(1);

const issue = (field: string, message: string) =>
  new ApiProblem('validation_failed', { issues: [{ field, message }] });

/** The same for a wrong, used, expired or never sent code, so it tells nobody which it was. */
const wrongCode = () => issue('code', messages.signIn.wrongCode);

/** A cookie that only the calls under `/v1/auth` are sent. */
const authCookie = (name: string, token: string, seconds: number) =>
  `${name}=${token}; Path=/v1/auth; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Lax`;

const stepHeaders = (token: string, seconds: number) =>
  new Headers({ 'Set-Cookie': authCookie(stepCookie, token, seconds) });

const readCookie = (call: Call, name: string) =>
  parseCookies(call.headers.get('cookie') ?? '').get(name);

const newToken = () => randomBytes(32).toString('base64url');

function connect({ authUrl, secret }: SignInOptions) {
  const store = signInStore(authUrl);
  const auth = createBetterAuth(store, secret);
  const context = auth.$context;
  // Checked when an address has no login, so that the answer takes as long as for one that has.
  const nobodysHash = context.then(({ password }) => password.hash(newId()));
  nobodysHash.catch(() => undefined);
  return { store, auth, context, nobodysHash };
}

/**
 * Signing up, signing in, resetting a password and signing out (R0-09), the emailed codes (R0-10), and
 * the devices that need none (R0-11).
 *
 * No answer shows whether an address has a login. What depends on that is done after the answer has
 * gone, in `inBackground`, so the time an answer takes does not show it either.
 */
export class SignIn implements BeforeApplicationShutdown {
  private readonly running = new Set<Promise<void>>();
  private connected: ReturnType<typeof connect> | undefined;

  /** Connects on first use, so the API's other tests need none of the settings. */
  constructor(private readonly options: () => SignInOptions) {}

  async signUp(
    { email: typed, password }: SignUpRequest,
    call: Call,
  ): Promise<Answer<CodeNeededResponse>> {
    const email = typed.toLowerCase();
    const passwordHash = await this.hashNewPassword(password);
    return this.askForCode({ for: 'sign_up', email, passwordHash }, call);
  }

  async confirmSignUp(code: string, call: Call): Promise<Answer<SignedInResponse>> {
    const { step, token } = await this.useCode('sign_up', code, call);
    const personId = await this.parts.store.confirmSignUp(step.email, step.passwordHash);
    if (personId === undefined) throw await this.refuseCode('sign_up', step.email, call);
    await this.closeStep(token);
    return this.startSession('sign_up', personId, step.email, call);
  }

  async signIn(
    { email: typed, password }: SignInRequest,
    call: Call,
  ): Promise<Answer<SignInResponse>> {
    const { store, context, nobodysHash } = this.parts;
    const email = typed.toLowerCase();
    const emailHash = this.hashOf(email);
    const { ipAddress, userAgent } = call;
    const { eventId, waitSeconds } = await store.beginSignIn(
      { emailHash, ipAddress, userAgent },
      waitAfter,
    );
    if (waitSeconds > 0) {
      this.watchFailures(emailHash);
      throw new ApiProblem('rate_limited', { retryAfterSeconds: waitSeconds });
    }

    const login = await store.findLogin(email);
    const hash = login?.passwordHash ?? (await nobodysHash);
    const matches = await (await context).password.verify({ hash, password });
    const right = matches && login?.passwordHash != null;
    await store.endSignIn(eventId, {
      outcome: right ? 'success' : 'failure',
      personId: login?.id ?? null,
    });
    if (!right) {
      this.watchFailures(emailHash);
      throw new ApiProblem('not_signed_in');
    }
    // A sign-up that was never finished goes on from there.
    if (!login.confirmed) {
      return this.askForCode({ for: 'sign_up', email, passwordHash: hash }, call);
    }
    if (await this.isNewDevice(login.id, call)) {
      return this.askForCode({ for: 'sign_in', email, passwordHash: hash }, call);
    }
    return this.startSession(null, login.id, email, call);
  }

  /** Whether a right password also needs a code: this person has not entered one here lately. */
  async isNewDevice(personId: string, call: Call): Promise<boolean> {
    const tokenHash = this.deviceHash(call);
    return !tokenHash || !(await this.parts.store.isRemembered(personId, tokenHash));
  }

  async confirmSignIn(code: string, call: Call): Promise<Answer<SignedInResponse>> {
    const { step, token } = await this.useCode('sign_in', code, call);
    const { email, passwordHash } = step;
    await this.closeStep(token);
    const login = await this.parts.store.findLogin(email);
    if (!login || login.passwordHash !== passwordHash) {
      throw await this.refuseCode('sign_in', email, call, new ApiProblem('not_signed_in'));
    }
    return this.startSession('sign_in_code', login.id, email, call);
  }

  requestReset(typed: string, call: Call): Promise<Answer<CodeNeededResponse>> {
    return this.askForCode({ for: 'password_reset', email: typed.toLowerCase() }, call);
  }

  /** A new code for the step that is open, which then lasts as long as the code. */
  async sendNewCode(call: Call): Promise<Answer<CodeNeededResponse>> {
    const open = await this.readStep(call);
    if (!open || open.step.for === 'choose_password') throw new ApiProblem('not_signed_in');
    const { step, token } = open;
    await this.limitCodes(step.email, call);
    const { internalAdapter } = await this.parts.context;
    const kept = await internalAdapter.updateVerificationByIdentifier(`step:${token}`, {
      expiresAt: new Date(Date.now() + codeSeconds * 1000),
    });
    // Its code was used a moment ago.
    if (!kept) throw new ApiProblem('not_signed_in');
    this.sendCode(step);
    return {
      body: { status: 'code_needed', codeFor: step.for },
      headers: stepHeaders(token, codeSeconds),
    };
  }

  async useResetCode(code: string, call: Call): Promise<Answer<ChoosePasswordResponse>> {
    const { step, token } = await this.useCode('password_reset', code, call);
    const { email } = step;
    const login = await this.parts.store.findLogin(email);
    if (!login) throw await this.refuseCode('password_reset', email, call);
    await this.closeStep(token);
    const headers = await this.openStep(
      { for: 'choose_password', email, personId: login.id },
      choosePasswordSeconds,
    );
    return { body: { status: 'choose_password' }, headers };
  }

  async choosePassword(
    { password }: NewPasswordRequest,
    call: Call,
  ): Promise<Answer<SignedInResponse>> {
    const open = await this.readStep(call);
    if (open?.step.for !== 'choose_password') throw new ApiProblem('not_signed_in');
    const { email, personId } = open.step;
    const passwordHash = await this.hashNewPassword(password);
    // Only one call can close it, so one code never saves two passwords.
    if (!(await this.closeStep(open.token))) throw new ApiProblem('not_signed_in');
    await this.parts.store.resetPassword(personId, passwordHash);
    return this.startSession('password_reset', personId, email, call);
  }

  async signOut(call: Call): Promise<Answer<SignedOutResponse>> {
    const { store, auth } = this.parts;
    const { personId } = await this.readSession(call);
    const { headers } = await auth.api.signOut({ headers: call.headers, returnHeaders: true });
    const { ipAddress, userAgent } = call;
    await store.recordEvent({
      event: 'sign_out',
      outcome: 'success',
      personId,
      ipAddress,
      userAgent,
    });
    return { body: { status: 'signed_out' }, headers };
  }

  /** Who is signed in. It renews the session, or throws `401` when there is none. */
  async session(call: Call): Promise<Answer<SignedInResponse>> {
    const { auth } = this.parts;
    const { personId, email, token, usedAt } = await this.readSession(call);
    const body = { status: 'signed_in', personId, email } as const;
    if (Date.now() - usedAt.getTime() < renewEverySeconds * 1000) {
      return { body, headers: new Headers() };
    }
    const { headers, response: renewed } = await auth.api.renewSession({
      headers: call.headers,
      body: { token, seconds: await sessionLength(personId) },
      returnHeaders: true,
    });
    if (!renewed) throw new ApiProblem('not_signed_in');
    return { body, headers };
  }

  /** A try for a company or record out of the person's reach (PRD 3). */
  async recordRefusedAccess(
    attempt: { personId: string; route: string; targetId: string | null },
    { ipAddress, userAgent }: SignInCaller,
  ): Promise<void> {
    await this.parts.store.recordEvent({
      ...attempt,
      event: 'access',
      outcome: 'refused',
      ipAddress,
      userAgent,
    });
  }

  /** Emails still being sent are finished before the API stops. */
  async beforeApplicationShutdown(): Promise<void> {
    await Promise.all(this.running);
  }

  private get parts() {
    return (this.connected ??= connect(this.options()));
  }

  private hashOf(email: string): string {
    return keyedHash(this.options().secret, 'email', email);
  }

  private async readSession(call: Call) {
    const found = await this.parts.auth.api.getSession({
      headers: call.headers,
      query: { disableRefresh: true },
    });
    if (!found) throw new ApiProblem('not_signed_in');
    const { user, session } = found;
    return {
      personId: user.id,
      email: user.email,
      token: session.token,
      usedAt: session.updatedAt,
    };
  }

  /**
   * `event` is what an emailed code just proved, and the device is then remembered. It is null when a
   * password was enough: that sign-in was recorded before its password was checked.
   */
  private async startSession(
    event: SecurityEventName | null,
    personId: string,
    email: string,
    call: Call,
  ): Promise<Answer<SignedInResponse>> {
    const { store, auth } = this.parts;
    const { headers } = await auth.api.startSession({
      headers: call.headers,
      body: { personId, seconds: await sessionLength(personId) },
      returnHeaders: true,
    });
    if (event) {
      headers.append('Set-Cookie', await this.rememberDevice(personId, call));
      const { ipAddress, userAgent } = call;
      const emailHash = this.hashOf(email);
      await store.recordEvent({
        event,
        outcome: 'success',
        personId,
        emailHash,
        ipAddress,
        userAgent,
      });
    }
    return { body: { status: 'signed_in', personId, email }, headers };
  }

  private deviceHash(call: Call): string | undefined {
    const token = readCookie(call, deviceCookie);
    return token ? keyedHash(this.options().secret, 'device', token) : undefined;
  }

  /** Gives the device a new token, as a cookie. */
  private async rememberDevice(personId: string, call: Call): Promise<string> {
    const token = newToken();
    await this.parts.store.rememberDevice({
      personId,
      tokenHash: keyedHash(this.options().secret, 'device', token),
      oldTokenHash: this.deviceHash(call),
      seconds: deviceSeconds,
    });
    return authCookie(deviceCookie, token, deviceSeconds);
  }

  private async hashNewPassword(password: string): Promise<string> {
    const breached = await isBreachedPassword(password).catch((error: unknown) => {
      // The list being down must not stop everyone from signing up.
      this.options().logger.write('warn', String(error));
      return false;
    });
    if (breached) throw issue('password', messages.signIn.breachedPassword);
    return (await this.parts.context).password.hash(password);
  }

  /** Opens a step that waits for a code, and sends the code. */
  private async askForCode(step: CodeStep, call: Call): Promise<Answer<CodeNeededResponse>> {
    await this.limitCodes(step.email, call);
    const headers = await this.openStep(step, codeSeconds);
    this.sendCode(step);
    return { body: { status: 'code_needed', codeFor: step.for }, headers };
  }

  /**
   * Counts a code before it is sent, or throws `429` (R0-10.AC4). An address with no login counts
   * too, so the limit does not show who has one. The IP address comes first: once it is over its
   * limit, it cannot use up anybody else's.
   */
  private async limitCodes(email: string, { ipAddress }: Call): Promise<void> {
    const limitRate = rateLimiter(this.options().countHit);
    const address = { emailHash: this.hashOf(email) };
    await limitRate('codes-ip', { ip: ipAddress });
    await limitRate('codes', address);
    await limitRate('codes-day', address);
  }

  /**
   * Makes a code in place of the last one, and emails it. It is made for every address, whether or
   * not there is somebody to send it to, so that trying one behaves the same too.
   */
  private sendCode(step: CodeStep): void {
    this.inBackground('sending a code failed', async () => {
      const { email } = step;
      const code = await this.parts.auth.api.createVerificationOTP({
        body: { email, type: codeTypes[step.for] },
      });
      const found = await this.codeEmail(step, code);
      if (!found) return;
      const { personId, content } = found;
      await withPerson({ personId }, (tx) =>
        sendEmail(tx, { ...content, to: email, key: newId() }),
      );
    });
  }

  /** The email for a step, and whose it is. Undefined when the address has no login. */
  private async codeEmail(step: CodeStep, code: string) {
    const { store } = this.parts;
    const { webOrigin } = this.options();
    const { email } = step;
    if (step.for === 'sign_up') {
      const { id, confirmed } = await store.savePendingSignUp(email, step.passwordHash);
      const content = confirmed
        ? accountEmail('MSG-63', { email, url: `${webOrigin}/sign-in` })
        : accountEmail('MSG-61', { code });
      return { personId: id, content };
    }
    const login = await store.findLogin(email);
    if (!login) return undefined;
    const content =
      step.for === 'sign_in'
        ? accountEmail('MSG-03', { code, url: `${webOrigin}/password/forgot` })
        : accountEmail('MSG-62', { code });
    return { personId: login.id, content };
  }

  /** Uses up the code of an open step, or throws. */
  private async useCode<Kind extends CodeStep['for']>(kind: Kind, code: string, call: Call) {
    const { auth, context } = this.parts;
    const open = await this.readStep(call);
    const step = open?.step;
    if (!open || step?.for !== kind) {
      // This step only opens after a right password, so there is nothing to hide.
      if (kind === 'sign_in') throw new ApiProblem('not_signed_in');
      throw await this.refuseCode(kind, undefined, call);
    }

    const type = codeTypes[kind];
    const { email } = step;
    const identifier = `${type}-otp-${email}`;
    const { internalAdapter } = await context;
    // Better Auth deletes a code that had too many tries, and then it looks like one never sent.
    const stored = await internalAdapter.findVerificationValue(identifier);
    const tries =
      stored && stored.expiresAt > new Date() ? Number(stored.value.split(':').at(-1)) : 0;
    if (tries >= codeTries) {
      throw await this.refuseCode(kind, email, call, new ApiProblem('code_stopped'));
    }
    const right = await auth.api.checkVerificationOTP({ body: { email, type, otp: code } }).then(
      () => true,
      (error: unknown) => {
        if (isAPIError(error) && error.statusCode < 500) return false;
        throw error;
      },
    );
    // The check leaves a right code in place. Taking it out can only succeed once.
    if (!right || !(await internalAdapter.consumeVerificationValue(identifier))) {
      const last = !right && tries + 1 >= codeTries;
      const problem = last ? new ApiProblem('code_stopped') : wrongCode();
      throw await this.refuseCode(kind, email, call, problem);
    }
    return { step: step as Extract<Step, { for: Kind }>, token: open.token };
  }

  private async refuseCode(
    kind: CodeStep['for'],
    email: string | undefined,
    { ipAddress, userAgent }: Call,
    problem = wrongCode(),
  ): Promise<ApiProblem> {
    const { store } = this.parts;
    const emailHash = email === undefined ? null : this.hashOf(email);
    const signingIn = kind === 'sign_in';
    // Only when signing in did a right password come first, so that it is known who this is.
    const login = signingIn && email !== undefined ? await store.findLogin(email) : undefined;
    await store.recordEvent({
      // As a failed `sign_in`, a wrong code would make the next password wait.
      event: signingIn ? 'sign_in_code' : kind,
      outcome: 'failure',
      personId: login?.id ?? null,
      emailHash,
      ipAddress,
      userAgent,
    });
    if (signingIn && emailHash !== null) this.watchFailures(emailHash);
    return problem;
  }

  private async openStep(step: Step, seconds: number): Promise<Headers> {
    const token = newToken();
    const { internalAdapter } = await this.parts.context;
    await internalAdapter.createVerificationValue({
      identifier: `step:${token}`,
      value: JSON.stringify(step),
      expiresAt: new Date(Date.now() + seconds * 1000),
    });
    return stepHeaders(token, seconds);
  }

  private async readStep(call: Call): Promise<{ step: Step; token: string } | undefined> {
    const token = readCookie(call, stepCookie);
    if (!token) return undefined;
    const { internalAdapter } = await this.parts.context;
    const found = await internalAdapter.findVerificationValue(`step:${token}`);
    if (!found || found.expiresAt < new Date()) return undefined;
    return { step: JSON.parse(found.value) as Step, token };
  }

  /** False when another call closed it first. */
  private async closeStep(token: string): Promise<boolean> {
    const { internalAdapter } = await this.parts.context;
    return (await internalAdapter.consumeVerificationValue(`step:${token}`)) !== null;
  }

  private watchFailures(emailHash: string): void {
    this.inBackground('counting failed sign-ins failed', () =>
      watchFailedSignIns(this.parts.store, this.options().countHit, emailHash),
    );
  }

  private inBackground(whatFailed: string, work: () => Promise<void>): void {
    const task = work()
      .catch((error: unknown) => this.options().logger.failure(whatFailed, error))
      .finally(() => this.running.delete(task));
    this.running.add(task);
  }
}

/** Long for someone who is only a worker. Short for everyone else, and before joining a company. */
async function sessionLength(personId: string): Promise<number> {
  const roles = await withPerson({ personId }, (tx) =>
    tx.select({ role: membership.accessRole, status: membership.status }).from(membership),
  );
  const active = roles.filter(({ status }) => status === 'active');
  const onlyWorker = active.length > 0 && active.every(({ role }) => role === 'worker');
  return onlyWorker ? sessionSeconds.worker : sessionSeconds.others;
}
