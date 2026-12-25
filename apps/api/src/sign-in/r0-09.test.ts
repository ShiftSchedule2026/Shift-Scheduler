import { withCompany } from '@app/db';
import { createTestDatabase, noDatabase, rows } from '@app/db/test/test-database';
import { createTwoCompanies } from '@app/db/test/two-companies';
import { fakeMonitoring } from '@app/vendors';
import { fakeMessages } from '@app/vendors/messages';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { thresholds } from '../alerts/thresholds.js';
import { createApp } from '../app.js';
import { neverLimited } from '../test-setup.js';
import { waitAfter } from './back-off.js';
import { codeEmail, registeredEmail } from './emails.js';

const webOrigin = 'https://app.example.test';
const niamh = 'niamh.kelly@example.com';
const chidi = 'chidi.okafor@example.com';
const sean = 'sean.murphy@example.com';
const password = 'harbour gate lamp';
const otherPassword = 'quiet river stone';

const stepCookie = '__Secure-sign_in_step';
const sessionCookie = '__Secure-better-auth.session_token';

type Body = Record<string, unknown> & { issues?: { field: string; message: string }[] };

interface Reply {
  status: number;
  body: Body;
  headers: Headers;
}

/** The answer without what differs on every call. */
const answer = ({ status, body }: Reply) => ({ status, body: { ...body, requestId: undefined } });

/** One browser, or with `origin: null` a client that is not one. It keeps its cookies. */
function visitor(url: string, origin: string | null = webOrigin) {
  const cookies = new Map<string, string>();
  async function call(method: string, path: string, body?: object, extra = {}): Promise<Reply> {
    const cookie = [...cookies].map(([name, value]) => `${name}=${value}`).join('; ');
    const response = await fetch(`${url}/v1/auth/${path}`, {
      method,
      headers: {
        'User-Agent': 'Test browser',
        ...(origin === null ? {} : { Origin: origin }),
        ...(cookie ? { Cookie: cookie } : {}),
        ...extra,
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    for (const line of response.headers.getSetCookie()) {
      const [, name = '', value = ''] = /^([^=]+)=([^;]*)/.exec(line) ?? [];
      if (/max-age=0/i.test(line)) cookies.delete(name);
      else cookies.set(name, value);
    }
    return {
      status: response.status,
      body: (await response.json()) as Body,
      headers: response.headers,
    };
  }
  return {
    cookies,
    post: (path: string, body?: object, extra?: object) => call('POST', path, body, extra),
    session: (extra?: object) => call('GET', 'session', undefined, extra),
  };
}

describe('R0-09 the emails', () => {
  it('R0-09.AC1 the sign-up code has the wording of the notification spec', () => {
    const email = codeEmail('signUpCode', '482913');
    expect(email.fromName).toBe('Shift Scheduler');
    expect(email.subject).toBe('482913 is your Shift Scheduler sign-up code');
    expect(email.text).toBe(
      `482913 is your Shift Scheduler sign-up code. It expires in 10 minutes. Never share it.

482913

Didn't create an account? You can ignore this email. Nothing happens unless the code is used.

You got this email because someone created an account on Shift Scheduler with this address. Replies to this address aren't read.`,
    );
    expect(email.html).toContain('<p>482913 is your Shift Scheduler sign-up code.');
  });

  it('R0-09.AC5 the reset code has the wording of the notification spec', () => {
    const email = codeEmail('resetCode', '482913');
    expect(email.subject).toBe('482913 is your Shift Scheduler password reset code');
    expect(email.text).toContain(
      "Didn't ask for this? You can ignore this email, and your password won't change.",
    );
  });

  it('R0-09.AC3 the one for a registered address links to sign-in and escapes the address', () => {
    const email = registeredEmail('"<b>"@example.com', `${webOrigin}/sign-in`);
    expect(email.subject).toBe('You already have an account on Shift Scheduler');
    expect(email.text).toContain(
      `If it was you, sign in with this link:\n${webOrigin}/sign-in\n\nWasn't you?`,
    );
    expect(email.html).toContain(`href="${webOrigin}/sign-in"`);
    expect(email.html).not.toContain('<b>');
  });

  it('R0-09.AC1 no subject is longer than 60 characters, and no token is left unfilled', () => {
    const all = [
      codeEmail('signUpCode', '482913'),
      codeEmail('resetCode', '482913'),
      registeredEmail(niamh, webOrigin),
    ];
    for (const { subject, html, text } of all) {
      expect(subject.length).toBeLessThanOrEqual(60);
      expect(html + text).not.toMatch(/\{\w+\}|undefined/);
    }
  });
});

describe('R0-09 back-off', () => {
  it('R0-09.AC4 the wait starts after 5 failures, doubles, and stops at 15 minutes', () => {
    const waits = [0, 4, 5, 6, 7, 8, 9, 40].map(waitAfter);
    expect(waits).toEqual([0, 0, 60, 120, 240, 480, 900, 900]);
  });
});

describe.skipIf(noDatabase)('R0-09 sign-in', { timeout: 40_000 }, () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let admin: Awaited<ReturnType<(typeof database)['connect']>>;
  let app: NestExpressApplication;
  let url: string;
  const logs: string[] = [];
  /** Everything that must never be logged, collected as the tests go. */
  const secrets = new Set<string>([password, otherPassword, niamh, chidi, sean]);

  const start = async (countHit?: typeof neverLimited) => {
    const created = await createApp(
      {
        WEB_ORIGINS: webOrigin,
        DATABASE_AUTH_URL: database.env['DATABASE_AUTH_URL'],
        BETTER_AUTH_SECRET: 'local-local-local-local-local-local',
      },
      { logSink: (line) => void logs.push(line), ...(countHit ? { countHit } : {}) },
    );
    await created.listen(0);
    return created;
  };

  beforeAll(async () => {
    database = await createTestDatabase('r0_09_api');
    // `@app/db` reads it on first use, which is after this.
    vi.stubEnv('DATABASE_URL', database.env['DATABASE_URL']);
    admin = await database.connect(database.env['DATABASE_ADMIN_URL']);
    await createTwoCompanies(withCompany);
    app = await start(neverLimited);
    url = await app.getUrl();
  });

  afterAll(async () => {
    await app.close();
    vi.unstubAllEnvs();
    await database.drop();
  });

  beforeEach(async () => {
    await admin.query('truncate person, auth_verification, security_event, rate_limit cascade');
    fakeMessages.emails.length = 0;
    fakeMonitoring.alerts.length = 0;
  });

  afterEach(() => {
    fakeMessages.failing = undefined;
  });

  /** The newest email to an address, once `count` have been sent to it. */
  const emailTo = (address: string, count = 1) =>
    vi.waitFor(
      () => {
        const sent = fakeMessages.emails.filter(({ to }) => to === address);
        expect(sent).toHaveLength(count);
        const newest = sent.at(-1);
        if (!newest) throw new Error('No email.');
        return newest;
      },
      { timeout: 5000 },
    );

  const codeTo = async (address: string, count = 1) => {
    const code = /^\d{6}/.exec((await emailTo(address, count)).subject)?.[0] ?? '';
    expect(code).toMatch(/^\d{6}$/);
    secrets.add(code);
    return code;
  };

  /** A right-looking code that is not the given one. */
  const wrong = (code: string) => (code === '000000' ? '000001' : '000000');

  /** Signs up and confirms, and forgets the email. */
  async function register(email: string, chosen = password) {
    const browser = visitor(url);
    expect((await browser.post('sign-up', { email, password: chosen })).status).toBe(200);
    const confirmed = await browser.post('sign-up/code', { code: await codeTo(email) });
    expect(confirmed.status).toBe(200);
    fakeMessages.emails.length = 0;
    return { browser, personId: String(confirmed.body['personId']) };
  }

  const signIn = (email: string, chosen: string, browser = visitor(url)) =>
    browser.post('sign-in', { email, password: chosen });

  const events = () =>
    rows<{ event: string; outcome: string; person_id: string | null }>(
      admin,
      'select event, outcome, person_id from security_event order by created_at, id',
    );

  /** Moves every event into the past. */
  const age = (seconds: number) =>
    admin.query(
      'update security_event set created_at = created_at - make_interval(secs => $1::float8)',
      [seconds],
    );

  describe('signing up', () => {
    it('R0-09.AC1 emails a six-digit code, and gives a session only once it is entered', async () => {
      const browser = visitor(url);
      const asked = await browser.post('sign-up', { email: 'Niamh.Kelly@Example.com', password });
      expect(answer(asked)).toEqual({
        status: 200,
        body: { status: 'code_needed', codeFor: 'sign_up' },
      });
      const code = await codeTo(niamh);
      expect((await browser.session()).status).toBe(401);
      expect(browser.cookies.has(sessionCookie)).toBe(false);

      const confirmed = await browser.post('sign-up/code', { code });
      expect(confirmed.status).toBe(200);
      expect(confirmed.body).toMatchObject({ status: 'signed_in', email: niamh });
      expect((await browser.session()).body).toEqual(confirmed.body);
      expect((await signIn(niamh, password)).body).toEqual(confirmed.body);
    });

    it('R0-09.AC1 the code works once', async () => {
      const browser = visitor(url);
      await browser.post('sign-up', { email: niamh, password });
      const code = await codeTo(niamh);
      const step = browser.cookies.get(stepCookie) ?? '';
      const tries = await Promise.all([1, 2, 3].map(() => browser.post('sign-up/code', { code })));
      expect(tries.map(({ status }) => status).toSorted()).toEqual([200, 422, 422]);
      browser.cookies.set(stepCookie, step);
      expect((await browser.post('sign-up/code', { code })).status).toBe(422);
    });

    it('R0-09.AC1 the code expires after 10 minutes', async () => {
      const browser = visitor(url);
      await browser.post('sign-up', { email: niamh, password });
      const code = await codeTo(niamh);
      const lengths = await rows<{ seconds: number }>(
        admin,
        `select round(extract(epoch from expires_at - created_at))::int as seconds
         from auth_verification`,
      );
      expect(lengths).toEqual([{ seconds: 600 }, { seconds: 600 }]);
      // The code alone: its row's value ends with the number of tries.
      await admin.query(
        "update auth_verification set expires_at = now() - interval '1 second' where value like '%:0'",
      );
      expect((await browser.post('sign-up/code', { code })).status).toBe(422);
    });

    it('R0-09.AC1 five wrong codes use up the right one', async () => {
      const browser = visitor(url);
      await browser.post('sign-up', { email: niamh, password });
      const code = await codeTo(niamh);
      for (let tries = 0; tries < 5; tries++) {
        expect((await browser.post('sign-up/code', { code: wrong(code) })).status).toBe(422);
      }
      expect((await browser.post('sign-up/code', { code })).status).toBe(422);
    });

    it('R0-09.AC1 signing up again replaces the password and sends a new code', async () => {
      const browser = visitor(url);
      await browser.post('sign-up', { email: niamh, password });
      const first = await codeTo(niamh);
      await browser.post('sign-up', { email: niamh, password: otherPassword });
      const second = await codeTo(niamh, 2);
      if (first !== second) {
        expect((await browser.post('sign-up/code', { code: first })).status).toBe(422);
      }
      expect((await browser.post('sign-up/code', { code: second })).status).toBe(200);
      expect((await signIn(niamh, password)).status).toBe(401);
      expect((await signIn(niamh, otherPassword)).status).toBe(200);
    });

    it('R0-09.AC1 a stranger signing up with the same address never sets its password', async () => {
      const owner = visitor(url);
      await owner.post('sign-up', { email: niamh, password });
      await codeTo(niamh);
      await visitor(url).post('sign-up', { email: niamh, password: otherPassword });
      const newest = await codeTo(niamh, 2);
      expect((await owner.post('sign-up/code', { code: newest })).status).toBe(200);
      expect((await signIn(niamh, otherPassword)).status).toBe(401);
      expect((await signIn(niamh, password)).status).toBe(200);
    });

    it('R0-09.AC1 signing in before the code was entered sends a new one', async () => {
      await visitor(url).post('sign-up', { email: niamh, password });
      await codeTo(niamh);
      const browser = visitor(url);
      const asked = await signIn(niamh, password, browser);
      expect(asked.body).toEqual({ status: 'code_needed', codeFor: 'sign_up' });
      expect((await browser.session()).status).toBe(401);
      const code = await codeTo(niamh, 2);
      expect((await browser.post('sign-up/code', { code })).status).toBe(200);
    });

    it.each(['elevenchars', 'password1234'])(
      'R0-09.AC2 refuses the password %s and says why',
      async (chosen) => {
        const refused = await visitor(url).post('sign-up', { email: niamh, password: chosen });
        expect(refused.status).toBe(422);
        expect(refused.body).toMatchObject({ code: 'validation_failed' });
        expect(refused.body.issues?.map(({ field }) => field)).toEqual(['password']);
        const why = refused.body.issues?.[0]?.message;
        expect(why).toMatch(chosen === 'password1234' ? /^[^\d]*data breach[^\d]*$/ : /12/);
      },
    );

    it('R0-09.AC3 a registered address gets the same answer, and an email offering sign-in', async () => {
      await register(niamh);
      const again = visitor(url);
      const taken = await again.post('sign-up', { email: niamh, password: otherPassword });
      const free = await visitor(url).post('sign-up', { email: sean, password: otherPassword });
      expect(answer(taken)).toEqual(answer(free));
      expect([...taken.headers.keys()]).toEqual([...free.headers.keys()]);

      const email = await emailTo(niamh);
      expect(email.subject).toBe('You already have an account on Shift Scheduler');
      expect(email.text).toContain(`${webOrigin}/sign-in`);
      expect(email.text).not.toMatch(/\d{6}/);

      // The next page answers the same too, and the password is still the old one.
      const code = await codeTo(sean);
      const guess = await again.post('sign-up/code', { code: wrong(code) });
      const mistyped = await visitor(url).post('sign-up/code', { code: wrong(code) });
      expect(answer(guess)).toEqual(answer(mistyped));
      expect((await signIn(niamh, otherPassword)).status).toBe(401);
      expect((await signIn(niamh, password)).status).toBe(200);
    });
  });

  describe('signing in', () => {
    it('R0-09.AC4 a wrong password and an unknown address get the same answer', async () => {
      await register(niamh);
      const wrongPassword = await signIn(niamh, otherPassword);
      const unknown = await signIn(sean, otherPassword);
      expect(wrongPassword.status).toBe(401);
      expect(wrongPassword.body).toMatchObject({ code: 'not_signed_in' });
      expect(answer(unknown)).toEqual(answer(wrongPassword));
      expect([...unknown.headers.keys()]).toEqual([...wrongPassword.headers.keys()]);
    });

    it.each(['a registered', 'an unknown'])(
      'R0-09.AC4 after 5 failures %s address has to wait, longer each time',
      async (kind) => {
        if (kind === 'a registered') await register(niamh);
        for (let tries = 0; tries < 5; tries++) {
          expect((await signIn(niamh, otherPassword)).status).toBe(401);
        }
        const refused = await signIn(niamh, password);
        expect(refused.status).toBe(429);
        expect(refused.body).toMatchObject({ code: 'rate_limited' });
        const wait = Number(refused.headers.get('Retry-After'));
        expect(wait).toBeGreaterThan(50);
        expect(wait).toBeLessThanOrEqual(60);
        // Another address is not held up.
        expect((await signIn(sean, otherPassword)).status).toBe(401);

        await age(61);
        expect((await signIn(niamh, otherPassword)).status).toBe(401);
        const longer = await signIn(niamh, password);
        expect(Number(longer.headers.get('Retry-After'))).toBeGreaterThan(110);

        await age(121);
        const right = await signIn(niamh, password);
        expect(right.status).toBe(kind === 'a registered' ? 200 : 401);
      },
    );

    it('R0-09.AC4 tries at the same moment count each other, and success starts again', async () => {
      await register(niamh);
      const all = await Promise.all(Array.from({ length: 12 }, () => signIn(niamh, otherPassword)));
      const counted = all.map(({ status }) => status).toSorted();
      expect(counted).toEqual([...Array<number>(5).fill(401), ...Array<number>(7).fill(429)]);

      await age(61);
      expect((await signIn(niamh, password)).status).toBe(200);
      expect((await signIn(niamh, otherPassword)).status).toBe(401);
      expect((await signIn(niamh, password)).status).toBe(200);
    });

    it('R0-09.AC4 one IP address gets 20 tries a minute across all addresses', async () => {
      const limited = await start();
      try {
        const own = await limited.getUrl();
        const statuses: number[] = [];
        for (let tries = 0; tries < 21; tries++) {
          const email = `person${tries}@example.com`;
          secrets.add(email);
          const { status, headers } = await signIn(email, password, visitor(own));
          statuses.push(status);
          if (status === 429) expect(Number(headers.get('Retry-After'))).toBeGreaterThan(0);
        }
        expect(statuses).toEqual([...Array<number>(20).fill(401), 429]);
        const subjects = await rows<{ subject: string }>(admin, 'select subject from rate_limit');
        for (const { subject } of subjects) expect(subject).not.toContain('@');
      } finally {
        await limited.close();
      }
    });
  });

  describe('resetting a password', () => {
    async function reset(email: string, count = 1) {
      const browser = visitor(url);
      const asked = await browser.post('password-reset', { email });
      expect(asked.body).toEqual({ status: 'code_needed', codeFor: 'password_reset' });
      return { browser, code: await codeTo(email, count) };
    }

    it('R0-09.AC5 a right code allows a new password, which signs in and ends other sessions', async () => {
      const { browser: old, personId } = await register(niamh);
      await register(sean);
      const { browser, code } = await reset(niamh);
      expect((await browser.post('password-reset/code', { code })).body).toEqual({
        status: 'choose_password',
      });
      const [grant] = await rows<{ seconds: number }>(
        admin,
        `select round(extract(epoch from expires_at - created_at))::int as seconds
         from auth_verification where value like '%choose_password%'`,
      );
      expect(grant?.seconds).toBe(1800);
      expect((await old.session()).status).toBe(200);

      const step = browser.cookies.get(stepCookie) ?? '';
      const tooWeak = await browser.post('password-reset/password', { password: 'password1234' });
      expect(tooWeak.status).toBe(422);
      const saved = await browser.post('password-reset/password', { password: otherPassword });
      expect(saved.body).toEqual({ status: 'signed_in', personId, email: niamh });
      expect((await browser.session()).status).toBe(200);
      expect((await old.session()).status).toBe(401);
      expect((await signIn(niamh, password)).status).toBe(401);
      expect((await signIn(niamh, otherPassword)).status).toBe(200);
      expect((await signIn(sean, password)).status).toBe(200);

      browser.cookies.set(stepCookie, step);
      const again = await browser.post('password-reset/password', { password });
      expect(again.status).toBe(401);
    });

    it('R0-09.AC5 a wrong, used or expired code and an unknown address get the same answer', async () => {
      await register(niamh);
      const { browser, code } = await reset(niamh);
      const mistyped = await browser.post('password-reset/code', { code: wrong(code) });
      expect(mistyped.status).toBe(422);
      expect(mistyped.body.issues?.map(({ field }) => field)).toEqual(['code']);

      const step = browser.cookies.get(stepCookie) ?? '';
      expect((await browser.post('password-reset/code', { code })).status).toBe(200);
      browser.cookies.set(stepCookie, step);
      const used = await browser.post('password-reset/code', { code });

      const late = await reset(niamh, 2);
      const lengths = await rows<{ seconds: number }>(
        admin,
        `select round(extract(epoch from expires_at - created_at))::int as seconds
         from auth_verification where value like '%:0'`,
      );
      expect(lengths).toEqual([{ seconds: 600 }]);
      await admin.query("update auth_verification set expires_at = now() - interval '1 second'");
      const expired = await late.browser.post('password-reset/code', { code: late.code });

      const nobody = visitor(url);
      const asked = await nobody.post('password-reset', { email: sean });
      expect(asked.body).toEqual({ status: 'code_needed', codeFor: 'password_reset' });
      const unknown = await nobody.post('password-reset/code', { code });

      for (const reply of [used, expired, unknown]) {
        expect(answer(reply)).toEqual(answer(mistyped));
      }
      expect(fakeMessages.emails.filter(({ to }) => to === sean)).toEqual([]);
    });

    it('R0-09.AC5 the 30 minutes end, and a sign-up code does not reset a password', async () => {
      await register(niamh);
      const { browser, code } = await reset(niamh);
      await browser.post('password-reset/code', { code });
      await admin.query("update auth_verification set expires_at = now() - interval '1 second'");
      const late = await browser.post('password-reset/password', { password: otherPassword });
      expect(late.status).toBe(401);

      const other = visitor(url);
      await other.post('sign-up', { email: sean, password });
      const signUpCode = await codeTo(sean);
      expect((await other.post('password-reset/code', { code: signUpCode })).status).toBe(422);
      expect((await other.post('sign-up/code', { code: signUpCode })).status).toBe(200);
    });
  });

  describe('sessions', () => {
    it('R0-09.AC6 after signing out the old cookie and token are refused', async () => {
      const { browser } = await register(niamh);
      const cookie = browser.cookies.get(sessionCookie) ?? '';
      expect((await browser.post('sign-out')).body).toEqual({ status: 'signed_out' });
      expect(browser.cookies.has(sessionCookie)).toBe(false);
      browser.cookies.set(sessionCookie, cookie);
      expect((await browser.session()).status).toBe(401);
      expect((await browser.post('sign-out')).status).toBe(401);

      const phone = visitor(url, null);
      const signedIn = await signIn(niamh, password, phone);
      const token = signedIn.headers.get('set-auth-token') ?? '';
      secrets.add(token);
      phone.cookies.clear();
      const bearer = { Authorization: `Bearer ${token}` };
      expect((await phone.session(bearer)).body).toMatchObject({ email: niamh });
      expect((await phone.post('sign-out', undefined, bearer)).status).toBe(200);
      expect((await phone.session(bearer)).status).toBe(401);
    });

    it('R0-09.AC6 a token read from the database is not enough to sign in', async () => {
      await register(niamh);
      const [stored] = await rows<{ token: string }>(admin, 'select token from auth_session');
      const thief = visitor(url, null);
      const token = stored?.token ?? '';
      secrets.add(token);
      expect((await thief.session({ Authorization: `Bearer ${token}` })).status).toBe(401);
      expect((await thief.session({ Cookie: `${sessionCookie}=${token}` })).status).toBe(401);
    });

    it('R0-09.AC7 both cookies are HttpOnly, Secure, SameSite=Lax and for the API’s host alone', async () => {
      const browser = visitor(url);
      const asked = await browser.post('sign-up', { email: niamh, password });
      const code = await codeTo(niamh);
      const confirmed = await browser.post('sign-up/code', { code });
      const cookies = [...asked.headers.getSetCookie(), ...confirmed.headers.getSetCookie()];
      expect(cookies.map((line) => line.split('=')[0])).toEqual([stepCookie, sessionCookie]);
      for (const cookie of cookies) {
        expect(cookie).toMatch(/; HttpOnly/i);
        expect(cookie).toMatch(/; Secure/i);
        expect(cookie).toMatch(/; SameSite=Lax/i);
        expect(cookie).not.toMatch(/domain/i);
      }
      // No web page is ever given the token.
      expect(confirmed.headers.get('set-auth-token')).toBeNull();
    });

    it('R0-09.AC7 a call from another website is refused, and changes nothing', async () => {
      const { browser } = await register(niamh);
      const cookies = [...browser.cookies].map(([name, value]) => `${name}=${value}`).join('; ');
      const paths = [
        'sign-up',
        'sign-up/code',
        'sign-in',
        'password-reset',
        'password-reset/code',
        'password-reset/password',
        'sign-out',
      ];
      for (const path of paths) {
        for (const origin of ['https://evil.example.test', 'null', null]) {
          const reply = await visitor(url, origin).post(path, {}, { Cookie: cookies });
          expect([path, origin, reply.status]).toEqual([path, origin, 403]);
          expect(reply.body).toMatchObject({ code: 'forbidden' });
        }
      }
      expect((await browser.session()).status).toBe(200);
    });

    it('R0-09.AC6 a worker stays signed in for 30 days, everyone else for 12 hours', async () => {
      const days = 24 * 60 * 60;
      const lengthFor = async (email: string) => {
        const signedIn = await signIn(email, password);
        const cookie = signedIn.headers.getSetCookie().find((line) => line.includes(sessionCookie));
        const [stored] = await rows<{ seconds: number }>(
          admin,
          `select round(extract(epoch from expires_at - created_at))::int as seconds
           from auth_session order by created_at desc limit 1`,
        );
        expect(cookie).toContain(`Max-Age=${stored?.seconds}`);
        return stored?.seconds;
      };
      const joins = (name: string, personId: string) =>
        admin.query('update membership set person_id = $1 where given_name = $2', [personId, name]);

      const { personId: owner } = await register(niamh);
      const { personId: worker } = await register(chidi);
      expect(await lengthFor(chidi)).toBe(days / 2);
      await joins('Niamh', owner);
      await joins('Chidi', worker);
      expect(await lengthFor(niamh)).toBe(days / 2);
      expect(await lengthFor(chidi)).toBe(30 * days);
    });

    it('R0-09.AC6 a session that is used gets its full length again, and one that is not ends', async () => {
      const { browser } = await register(niamh);
      const left = async () => {
        const [session] = await rows<{ hours: number }>(
          admin,
          'select extract(epoch from expires_at - now())::float8 / 3600 as hours from auth_session',
        );
        return Math.round(session?.hours ?? 0);
      };
      const later = (hours: number) =>
        admin.query(
          `update auth_session set expires_at = expires_at - make_interval(hours => $1::int),
             updated_at = updated_at - make_interval(hours => $1::int)`,
          [hours],
        );
      await later(11);
      expect(await left()).toBe(1);
      const used = await browser.session();
      expect(used.status).toBe(200);
      expect(used.headers.getSetCookie()[0]).toContain('Max-Age=43200');
      expect(await left()).toBe(12);
      expect((await browser.session()).headers.getSetCookie()).toEqual([]);

      await later(13);
      expect((await browser.session()).status).toBe(401);
    });
  });

  describe('security events', () => {
    it('R0-09.AC11 records every sign-up, sign-in, reset and sign-out with who, where and how', async () => {
      const { browser, personId } = await register(niamh);
      await browser.post('sign-out');
      await signIn(niamh, otherPassword);
      await signIn(sean, otherPassword);
      await signIn(niamh, password);
      const resetting = visitor(url);
      await resetting.post('password-reset', { email: niamh });
      const code = await codeTo(niamh);
      await resetting.post('password-reset/code', { code: wrong(code) });
      await resetting.post('password-reset/code', { code });
      await resetting.post('password-reset/password', { password: otherPassword });

      expect(await events()).toEqual([
        { event: 'sign_up', outcome: 'success', person_id: personId },
        { event: 'sign_out', outcome: 'success', person_id: personId },
        { event: 'sign_in', outcome: 'failure', person_id: personId },
        { event: 'sign_in', outcome: 'failure', person_id: null },
        { event: 'sign_in', outcome: 'success', person_id: personId },
        { event: 'password_reset', outcome: 'failure', person_id: null },
        { event: 'password_reset', outcome: 'success', person_id: personId },
      ]);
      const stored = await rows<Record<string, unknown>>(admin, 'select * from security_event');
      for (const event of stored) {
        expect(event).toMatchObject({ user_agent: 'Test browser' });
        // This machine's own address, in whichever form the test reached it.
        expect(event['ip_address']).toMatch(/^(127\.0\.0\.1|0:0:0:0::\/64)$/);
      }
      expect(JSON.stringify(stored)).not.toContain('@');
    });

    it('R0-09.AC11 an event is deleted after 90 days', async () => {
      await register(niamh);
      await age(90 * 24 * 60 * 60 + 1);
      await signIn(niamh, password);
      expect((await events()).map(({ event }) => event)).toEqual(['sign_in']);
    });
  });

  describe('alerts', () => {
    const alerts = () => fakeMonitoring.alerts.map(({ alert, message }) => ({ alert, message }));

    it('R0-09.AC12 the 10th failed sign-in for one address raises an alert that does not name it', async () => {
      const limited = await start();
      try {
        const own = await limited.getUrl();
        for (let tries = 0; tries < 9; tries++) await signIn(niamh, password, visitor(own));
        await new Promise((resolve) => setTimeout(resolve, 200));
        expect(alerts()).toEqual([]);
        for (let tries = 0; tries < 3; tries++) await signIn(niamh, password, visitor(own));
        await vi.waitFor(() => expect(alerts()).toHaveLength(1));
        expect(alerts()[0]).toMatchObject({ alert: 'failed-sign-ins' });
        expect(JSON.stringify(fakeMonitoring.alerts)).not.toMatch(/niamh|@/i);
      } finally {
        await limited.close();
      }
      // Closing waits for the counting, so a second alert would be here by now.
      expect(alerts()).toHaveLength(1);
    });

    it('R0-09.AC12 more than 20 failed sign-ins on the whole platform raise an alert', async () => {
      const { over, minutes } = thresholds['failed-sign-ins'];
      const failOnce = (count: number) =>
        Promise.all(
          Array.from({ length: count }, (_, index) => signIn(`p${index}@example.com`, password)),
        );
      await failOnce(1);
      await age(minutes * 60 + 1);
      await failOnce(over);
      await new Promise((resolve) => setTimeout(resolve, 200));
      expect(alerts()).toEqual([]);
      await failOnce(1);
      await vi.waitFor(() => expect(alerts()).toHaveLength(1));
      expect(String(alerts()[0]?.message)).toContain('21 across the platform');
      expect(JSON.stringify(fakeMonitoring.alerts)).not.toContain('@');
    });
  });

  // Last, so it reads the logs of every test above.
  it('R0-09.AC9 no password, code, token or address is in any log line or error report', async () => {
    const { browser } = await register(niamh);
    for (const value of browser.cookies.values()) secrets.add(value);
    fakeMessages.failing = 'retryable';
    await browser.post('password-reset', { email: niamh });
    await vi.waitFor(() => expect(logs.join('\n')).toContain('sending a code failed'));
    fakeMessages.failing = undefined;

    // A failed query's error quotes its values: here the email address and the password's hash.
    await admin.query('alter table auth_account rename to auth_account_away');
    try {
      expect((await signIn(niamh, password)).status).toBe(500);
      await browser.post('sign-up', { email: sean, password });
      await vi.waitFor(() =>
        expect(logs.join('\n').split('sending a code failed')).toHaveLength(3),
      );
    } finally {
      await admin.query('alter table auth_account_away rename to auth_account');
    }
    await fakeMonitoring.flush();

    const written = `${logs.join('\n')}\n${JSON.stringify(fakeMonitoring.errors)}`;
    expect(logs.length).toBeGreaterThan(100);
    expect(fakeMonitoring.errors.length).toBeGreaterThan(2);
    expect(written).toContain('params: left out');
    const [stored] = await rows<{ password: string }>(admin, 'select password from auth_account');
    secrets.add(stored?.password ?? 'none');
    for (const secret of secrets) {
      expect(secret).not.toBe('');
      // Six digits can turn up inside a request id by chance.
      const found = /^\d{6}$/.test(secret)
        ? new RegExp(`(?<![\\w.])${secret}(?![\\w.])`).test(written)
        : written.includes(secret) || written.includes(encodeURIComponent(secret));
      expect([secret, found]).toEqual([secret, false]);
    }
  });
});
