import { countHit, type CountHit, withCompany } from '@app/db';
import { createTestDatabase, noDatabase, rows } from '@app/db/test/test-database';
import { createTwoCompanies } from '@app/db/test/two-companies';
import { fakeMonitoring, fakePostHog } from '@app/vendors';
import { fakeMessages } from '@app/vendors/messages';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app.js';
import { openApiDocument } from '../http/openapi.js';
import { listRoutes } from '../http/routes.js';
import { accountEmail } from '../notifications/account-email.js';
import { neverLimited } from '../test-setup.js';
import { answer, sessionCookie, stepCookie, visitor, webOrigin } from '../test-visitor.js';
import { SignIn } from './sign-in.js';

const niamh = 'niamh.kelly@example.com';
const chidi = 'chidi.okafor@example.com';
const sean = 'sean.murphy@example.com';
const password = 'harbour gate lamp';
const otherPassword = 'quiet river stone';
const resetPage = `${webOrigin}/password/forgot`;

type Purpose = 'sign_in' | 'sign_up' | 'password_reset';
/** Where the code of each purpose is typed in. */
const codePath = {
  sign_in: 'sign-in/code',
  sign_up: 'sign-up/code',
  password_reset: 'password-reset/code',
} as const satisfies Record<Purpose, string>;
const purposes = Object.keys(codePath) as Purpose[];

/** Finds six digits on their own: by chance they can also be part of an id or a fraction. */
const holdsCode = (code: string, text: string) =>
  new RegExp(`(?<![\\w.])${code}(?![\\w.])`).test(text);

describe('R0-10 the sign-in code email', () => {
  const { fromName, subject, html, text } = accountEmail('MSG-03', {
    code: '482913',
    url: resetPage,
  });
  const firstLine = '482913 is your Okwa sign-in code. It expires in 10 minutes. Never share it.';
  const footer =
    "You got this email because someone asked to sign in to Okwa with this address. You can't turn these emails off, because they keep your account safe. Replies to this address aren't read.";

  it('R0-10.AC1 has the exact words of the notification spec, in its order, as plain text', () => {
    expect(fromName).toBe('Okwa');
    expect(subject).toBe('482913 is your Okwa sign-in code');
    expect(text).toBe(
      `${firstLine}

482913

Didn't just enter your password? Someone else may know it. Reset your password now:
${resetPage}

${footer}
`,
    );
  });

  it('R0-10.AC1 has the same parts in the same order as HTML, with one link', () => {
    const shown = html
      .slice(html.indexOf('<body'))
      .replace(/<[^>]*>/g, '\n')
      .replace(/&#39;/g, "'")
      .split('\n')
      .filter((line) => line.trim() !== '');
    expect(shown).toEqual([
      'It expires in 10 minutes. Never share it.',
      'Okwa',
      firstLine,
      '482913',
      "Didn't just enter your password? Someone else may know it. ",
      'Reset your password',
      ' now.',
      footer,
    ]);
    expect(html).toContain('<title>482913 is your Okwa sign-in code</title>');
    expect(html.match(/href="[^"]*"/g)).toEqual([`href="${resetPage}"`]);
  });

  it('R0-10.AC1 is not sent without the address its link opens', () => {
    expect(() => accountEmail('MSG-03', { code: '482913' })).toThrow('MSG-03 needs {link}');
  });

  it('gives MSG-63 its title, button and written-out link, and lets an address break', () => {
    const url = `${webOrigin}/sign-in`;
    const email = accountEmail('MSG-63', { email: niamh, url });
    expect(email.text).toBe(
      `You already have an account

Someone tried to create an account on Okwa with ${niamh}. This address already has one, so nothing new was made.

If it was you, sign in with this link:
${url}

Wasn't you? You can ignore this email. Your account hasn't changed.

You got this email because someone tried to create an account on Okwa with this address. Replies to this address aren't read.
`,
    );
    expect(email.html).toMatch(/<h1 [^>]*>You already have an account<\/h1>/);
    expect(email.html).toContain('niamh.kelly@<wbr>example.com');
    expect(email.html).toContain('sign in with the button below.');
    expect(email.html.match(/href="[^"]*"/g)).toEqual([`href="${url}"`, `href="${url}"`]);
  });
});

it('R0-10.AC9 no sign-in route takes a phone number', async () => {
  const app = await createApp({ WEB_ORIGINS: webOrigin }, { countHit: neverLimited });
  try {
    const routes = Object.entries(openApiDocument(listRoutes(app)).paths).filter(([path]) =>
      path.startsWith('/v1/auth'),
    );
    expect(routes.map(([path]) => path)).toContain('/v1/auth/sign-in/code');
    const fields = routes.flatMap(([path, operations]) =>
      Object.values(operations).flatMap(({ parameters = [], requestBody }) => {
        const body = requestBody?.content['application/json']?.schema.properties ?? {};
        return [path, ...parameters.map(({ name }) => name), ...Object.keys(body)];
      }),
    );
    expect(fields).toContain('email');
    expect(fields.filter((field) => /phone|mobile|sms|number/i.test(field))).toEqual([]);
  } finally {
    await app.close();
  }
});

describe.skipIf(noDatabase)('R0-10 emailed codes', { timeout: 40_000 }, () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let admin: Awaited<ReturnType<(typeof database)['connect']>>;
  let app: NestExpressApplication;
  let url: string;
  const logs: string[] = [];
  /** Every code sent, collected as the tests go. */
  const codes = new Set<string>();

  /** Every device is new, until R0-11 remembers them. */
  const start = async (limits: CountHit) => {
    const created = await createApp(
      {
        WEB_ORIGINS: `${webOrigin},https://other.example.test`,
        DATABASE_AUTH_URL: database.env['DATABASE_AUTH_URL'],
        BETTER_AUTH_SECRET: 'local-local-local-local-local-local',
      },
      { logSink: (line) => void logs.push(line), countHit: limits },
    );
    vi.spyOn(created.get(SignIn), 'isNewDevice').mockResolvedValue(true);
    await created.listen(0);
    return created;
  };

  beforeAll(async () => {
    database = await createTestDatabase('r0_10_api');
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
    await admin.query(
      'truncate person, auth_verification, security_event, rate_limit, message_log cascade',
    );
    fakeMessages.emails.length = 0;
    fakeMessages.sms.length = 0;
  });

  afterEach(() => {
    fakeMessages.failing = undefined;
  });

  const sentTo = (address: string) => fakeMessages.emails.filter(({ to }) => to === address);

  /** Emails go after the answer. One left on its way would turn up in the next test. */
  const arrived = (address: string, count: number) =>
    vi.waitFor(() => expect(sentTo(address)).toHaveLength(count), { timeout: 5000 });

  /** The code in the newest email to an address, once `count` have been sent to it. */
  const codeTo = async (address: string, count = 1) => {
    await arrived(address, count);
    const code = /^\d{6}/.exec(sentTo(address).at(-1)?.subject ?? '')?.[0] ?? '';
    expect(code).toMatch(/^\d{6}$/);
    codes.add(code);
    return code;
  };

  /** A right-looking code that is not the given one. */
  const wrong = (code: string) => (code === '000000' ? '000001' : '000000');

  /** Signs up and confirms, and forgets the email. */
  async function register(email: string) {
    const browser = visitor(url);
    await browser.post('sign-up', { email, password });
    const confirmed = await browser.post('sign-up/code', { code: await codeTo(email) });
    expect(confirmed.status).toBe(200);
    fakeMessages.emails.length = 0;
  }

  const ask = (purpose: Purpose, email: string, browser: ReturnType<typeof visitor>) => {
    if (purpose === 'password_reset') return browser.post('password-reset', { email });
    const path = purpose === 'sign_in' ? 'sign-in' : 'sign-up';
    return browser.post(path, { email, password });
  };

  /** A browser waiting for the code of one purpose, and that code. */
  async function waiting(purpose: Purpose, email = niamh) {
    if (purpose !== 'sign_up') await register(email);
    const browser = visitor(url);
    const asked = await ask(purpose, email, browser);
    expect(asked.body).toEqual({ status: 'code_needed', codeFor: purpose });
    const code = await codeTo(email);
    const enter = (typed: string) => browser.post(codePath[purpose], { code: typed });
    return { browser, code, enter };
  }

  describe('signing in on a new device', () => {
    it('R0-10.AC1 a right password sends the code, and entering it completes the sign-in', async () => {
      const { browser, code, enter } = await waiting('sign_in');
      expect(browser.cookies.has(sessionCookie)).toBe(false);
      expect((await browser.session()).status).toBe(401);

      const expected = accountEmail('MSG-03', { code, url: resetPage });
      expect(sentTo(niamh)).toMatchObject([expected]);

      const signedIn = await enter(code);
      expect(signedIn.status).toBe(200);
      expect(signedIn.body).toMatchObject({ status: 'signed_in', email: niamh });
      expect((await browser.session()).body).toEqual(signedIn.body);
    });

    it('R0-10.AC1 a wrong password sends nothing', async () => {
      await register(niamh);
      const refused = await visitor(url).post('sign-in', { email: niamh, password: otherPassword });
      expect(refused.status).toBe(401);
      expect(refused.headers.getSetCookie()).toEqual([]);
      expect(fakeMessages.emails).toEqual([]);
    });

    it('a password reset in between ends the sign-in, though the code is right', async () => {
      const { browser, code, enter } = await waiting('sign_in');
      const resetting = visitor(url);
      await resetting.post('password-reset', { email: niamh });
      await resetting.post('password-reset/code', { code: await codeTo(niamh, 2) });
      const saved = await resetting.post('password-reset/password', { password: otherPassword });
      expect(saved.status).toBe(200);
      expect((await enter(code)).status).toBe(401);
      expect((await browser.session()).status).toBe(401);
    });

    it('a wrong code is not counted as a failed password', async () => {
      const { code, enter } = await waiting('sign_in');
      for (let tries = 0; tries < 5; tries++) await enter(wrong(code));
      const again = await visitor(url).post('sign-in', { email: niamh, password });
      expect(again.status).toBe(200);
      await arrived(niamh, 2);
    });
  });

  describe.each(purposes)('a code for %s', (purpose) => {
    it('R0-10.AC2 works once', async () => {
      const { browser, code, enter } = await waiting(purpose);
      const step = browser.cookies.get(stepCookie) ?? '';
      const tries = await Promise.all([1, 2, 3].map(() => enter(code)));
      expect(tries.filter(({ status }) => status === 200)).toHaveLength(1);
      browser.cookies.set(stepCookie, step);
      expect((await enter(code)).status).toBe(purpose === 'sign_in' ? 401 : 422);
    });

    it('R0-10.AC2 expires after 10 minutes', async () => {
      const { code, enter } = await waiting(purpose);
      // Its row's value ends with the number of tries.
      const lengths = await rows<{ seconds: number }>(
        admin,
        `select round(extract(epoch from expires_at - created_at))::int as seconds
         from auth_verification where value like '%:0'`,
      );
      expect(lengths).toEqual([{ seconds: 600 }]);
      await admin.query(
        "update auth_verification set expires_at = now() - interval '1 second' where value like '%:0'",
      );
      const late = await enter(code);
      expect(late.status).toBe(422);
      expect(late.body).toMatchObject({ code: 'validation_failed' });
    });

    it('R0-10.AC2 is refused after 5 wrong tries, and says that it stopped working', async () => {
      const { browser, code, enter } = await waiting(purpose);
      const replies = [];
      for (let tries = 0; tries < 5; tries++) replies.push(await enter(wrong(code)));
      replies.push(await enter(code), await enter(code));
      expect(replies.map(({ body }) => body['code'])).toEqual([
        ...Array<string>(4).fill('validation_failed'),
        ...Array<string>(3).fill('code_stopped'),
      ]);
      expect(replies.at(-1)?.status).toBe(422);

      expect((await browser.post('code')).status).toBe(200);
      expect((await enter(await codeTo(niamh, 2))).status).toBe(200);
    });

    it('R0-10.AC2 a new one stops the old one, and gives the page 10 more minutes', async () => {
      const { browser, code: first, enter } = await waiting(purpose);
      await admin.query(
        "update auth_verification set expires_at = expires_at - interval '9 minutes'",
      );
      const asked = await browser.post('code');
      expect(answer(asked)).toEqual({
        status: 200,
        body: { status: 'code_needed', codeFor: purpose },
      });
      expect(asked.headers.getSetCookie()[0]).toMatch(/Max-Age=600; HttpOnly; Secure/);
      const second = await codeTo(niamh, 2);
      const [left] = await rows<{ seconds: number }>(
        admin,
        `select min(extract(epoch from expires_at - now()))::float8 as seconds
         from auth_verification`,
      );
      expect(left?.seconds).toBeGreaterThan(580);

      if (first !== second) expect((await enter(first)).status).toBe(422);
      expect((await enter(second)).status).toBe(200);
      // The step is over, so there is nothing to send a code for.
      expect((await browser.post('code')).status).toBe(401);
    });

    it('R0-10.AC3 is refused for the other two', async () => {
      const { browser, code, enter } = await waiting(purpose);
      let emails = 1;
      for (const other of purposes.filter((one) => one !== purpose)) {
        const missing = other === 'sign_in' ? 401 : 422;
        expect((await browser.post(codePath[other], { code })).status).toBe(missing);

        // Nor on a page that waits for the other kind, for the same address. An unfinished sign-up
        // has none for signing in: a right password there asks for its sign-up code.
        if (purpose === 'sign_up' && other === 'sign_in') continue;
        const elsewhere = visitor(url);
        expect((await ask(other, niamh, elsewhere)).body['codeFor']).toBe(other);
        await arrived(niamh, ++emails);
        const refused = await elsewhere.post(codePath[other], { code });
        expect([other, refused.status]).toEqual([other, 422]);
        expect(elsewhere.cookies.has(sessionCookie)).toBe(false);
      }
      expect((await enter(code)).status).toBe(200);
    });
  });

  it('there is no code to send again without an open step', async () => {
    const nobody = await visitor(url).post('code');
    expect(nobody.status).toBe(401);
    expect(nobody.body).toMatchObject({ code: 'not_signed_in' });

    const { browser, code } = await waiting('password_reset');
    await browser.post('password-reset/code', { code });
    expect((await browser.post('code')).status).toBe(401);
    expect(sentTo(niamh)).toHaveLength(1);
  });

  describe('limits', () => {
    let limited: NestExpressApplication;
    let own: string;

    beforeAll(async () => {
      // Without the limit on calls, which would come before the ones on codes.
      limited = await start((hit) => (hit.class === 'auth' ? neverLimited(hit) : countHit(hit)));
      own = await limited.getUrl();
    });
    afterAll(() => limited.close());

    const reset = (email: string, browser = visitor(own)) =>
      browser.post('password-reset', { email });
    const waitOf = ({ headers }: Awaited<ReturnType<typeof reset>>) =>
      Number(headers.get('Retry-After'));
    /** Ends a limit's window. */
    const later = (name: string) => admin.query('delete from rate_limit where class = $1', [name]);

    it('R0-10.AC4 the 4th code in 15 minutes is refused, whatever it is for', async () => {
      await register(niamh);
      const browser = visitor(own);
      expect((await reset(niamh)).status).toBe(200);
      expect((await browser.post('sign-in', { email: niamh, password })).status).toBe(200);
      await codeTo(niamh, 2);
      expect((await browser.post('code')).status).toBe(200);
      const last = await codeTo(niamh, 3);

      for (const refused of [
        await browser.post('code'),
        await reset(niamh),
        await visitor(own).post('sign-in', { email: niamh, password }),
        await visitor(own).post('sign-up', { email: niamh, password }),
      ]) {
        expect(refused.status).toBe(429);
        expect(refused.body).toMatchObject({ code: 'rate_limited' });
        expect(waitOf(refused)).toBeGreaterThan(800);
        expect(waitOf(refused)).toBeLessThanOrEqual(900);
      }
      // Another person is not held up, and the last code still works.
      expect((await reset(sean)).status).toBe(200);
      expect((await browser.post('sign-in/code', { code: last })).status).toBe(200);
      expect(sentTo(niamh)).toHaveLength(3);
    });

    it('R0-10.AC4 the 11th code in a day is refused, and refused ones do not count', async () => {
      await register(niamh);
      const statuses: number[] = [];
      for (let asked = 0; asked < 10; asked++) {
        if (asked % 3 === 0) await later('codes');
        statuses.push((await reset(niamh)).status);
        // Refused: the 4th of its 15 minutes.
        if (asked % 3 === 2) expect((await reset(niamh)).status).toBe(429);
      }
      expect(statuses).toEqual(Array<number>(10).fill(200));
      await later('codes');
      const refused = await reset(niamh);
      expect(refused.status).toBe(429);
      expect(waitOf(refused)).toBeGreaterThan(23 * 60 * 60);
      await codeTo(niamh, 10);
    });

    it('R0-10.AC4 one IP address gets 20 codes an hour, across all addresses', async () => {
      const statuses: number[] = [];
      for (let asked = 0; asked < 20; asked++) {
        statuses.push((await reset(`person${asked}@example.com`)).status);
      }
      expect(statuses).toEqual(Array<number>(20).fill(200));
      const refused = await reset(chidi);
      expect(refused.status).toBe(429);
      expect(waitOf(refused)).toBeGreaterThan(3500);
      // It did not use up the other person's own limit.
      const subjects = await rows<{ class: string; subject: string }>(
        admin,
        'select class, subject from rate_limit',
      );
      expect(subjects.filter(({ class: name }) => name === 'codes')).toHaveLength(20);
      expect(JSON.stringify(subjects)).not.toContain('@');
    });

    it('R0-10.AC5 the limit is the same for an address with no login', async () => {
      await register(niamh);
      const known = [];
      const unknown = [];
      for (let asked = 0; asked < 4; asked++) {
        known.push(answer(await reset(niamh)));
        unknown.push(answer(await reset(sean)));
      }
      expect(unknown).toEqual(known);
      expect(known.map(({ status }) => status)).toEqual([200, 200, 200, 429]);
      await codeTo(niamh, 3);
      expect(sentTo(sean)).toEqual([]);
    });
  });

  it('R0-10.AC5 an unknown address gets the same answers on every call, and no email', async () => {
    await register(niamh);
    const journey = async (email: string) => {
      const browser = visitor(url);
      // The code is made after the answer has gone, for an unknown address too.
      const madeAfter = (last?: string) =>
        vi.waitFor(async () => {
          const [stored] = await rows<{ value: string }>(
            admin,
            "select value from auth_verification where value like '%:0'",
          );
          if (!stored || stored.value === last) throw new Error('No new code yet.');
          return stored.value;
        });
      const replies = [await browser.post('password-reset', { email })];
      const first = await madeAfter();
      replies.push(await browser.post('code'));
      await madeAfter(first);
      if (email === niamh) await arrived(niamh, 2);
      for (let tries = 0; tries < 6; tries++) {
        replies.push(await browser.post('password-reset/code', { code: '000000' }));
      }
      await admin.query('delete from auth_verification');
      return replies;
    };
    const known = await journey(niamh);
    const unknown = await journey(sean);
    expect(unknown.map(answer)).toEqual(known.map(answer));
    expect(unknown.map(({ headers }) => [...headers.keys()])).toEqual(
      known.map(({ headers }) => [...headers.keys()]),
    );
    expect(known.at(-1)?.body).toMatchObject({ code: 'code_stopped' });
    expect(sentTo(sean)).toEqual([]);
  });

  it('R0-10.AC6 a code is stored only as a hash', async () => {
    for (const [purpose, email] of [
      ['sign_in', niamh],
      ['password_reset', chidi],
      ['sign_up', sean],
    ] as const) {
      const { code } = await waiting(purpose, email);
      const tables = await rows<{ name: string }>(
        admin,
        `select format('%I.%I', table_schema, table_name) as name from information_schema.tables
         where table_schema in ('public', 'pgboss') and table_type = 'BASE TABLE'`,
      );
      expect(tables.length).toBeGreaterThan(10);
      const stored = await Promise.all(
        tables.map(({ name }) =>
          rows<{ row: string }>(admin, `select to_jsonb(t)::text as row from ${name} t`),
        ),
      );
      const everything = stored.flat().map(({ row }) => row);
      expect(everything.join('\n')).toContain(email);
      expect(everything.filter((row) => holdsCode(code, row))).toEqual([]);
    }
  });

  it('R0-10.AC7 every code email writes a message_log row, without the code', async () => {
    for (const purpose of purposes) {
      const { browser, code } = await waiting(purpose);
      await browser.post('code');
      const second = await codeTo(niamh, 2);
      const sent = sentTo(niamh);
      // The row is saved a moment after the email has gone.
      const log = await vi.waitFor(async () => {
        const found = await rows<Record<string, unknown>>(
          admin,
          'select * from message_log order by created_at desc limit 2',
        );
        expect(found.map((row) => row['provider_message_id']).toSorted()).toEqual(
          sent.map(({ id }) => id).toSorted(),
        );
        return found;
      });
      for (const row of log) {
        expect(row).toMatchObject({ channel: 'email', provider: 'resend', status: 'sent' });
        expect(row).toMatchObject({ company_id: null, notification_id: null, to_address: niamh });
        for (const one of [code, second]) expect(holdsCode(one, JSON.stringify(row))).toBe(false);
      }
      await admin.query('truncate person, auth_verification, security_event, message_log cascade');
      fakeMessages.emails.length = 0;
    }
  });

  it('R0-10.AC9 a whole sign-in journey sends no SMS', async () => {
    const { browser, code, enter } = await waiting('sign_in');
    await enter(wrong(code));
    await browser.post('code');
    expect((await enter(await codeTo(niamh, 2))).status).toBe(200);
    await browser.post('sign-out');
    const resetting = visitor(url);
    await resetting.post('password-reset', { email: niamh });
    await resetting.post('password-reset/code', { code: await codeTo(niamh, 3) });
    const saved = await resetting.post('password-reset/password', { password: otherPassword });
    expect(saved.status).toBe(200);
    expect(fakeMessages.sms).toEqual([]);
  });

  // Last, so it reads the logs of every test above.
  it('R0-10.AC8 no code is in any log line, error report or analytics', async () => {
    const { browser, code, enter } = await waiting('sign_in');
    await enter(wrong(code));

    // An email that fails: the error comes from the send that holds the code.
    fakeMessages.failing = 'retryable';
    await browser.post('code');
    await vi.waitFor(() => expect(logs.join('\n')).toContain('sending a code failed'));
    fakeMessages.failing = undefined;

    // A query that fails while a code is checked.
    await browser.post('code');
    const second = await codeTo(niamh, 2);
    await admin.query('alter table auth_verification rename to auth_verification_away');
    try {
      expect((await enter(second)).status).toBe(500);
    } finally {
      await admin.query('alter table auth_verification_away rename to auth_verification');
    }
    expect((await enter(second)).status).toBe(200);
    await fakeMonitoring.flush();

    const written = [logs, fakeMonitoring.errors, fakeMonitoring.alerts, fakePostHog]
      .map((kept) => JSON.stringify(kept))
      .join('\n');
    expect(logs.length).toBeGreaterThan(100);
    expect(fakeMonitoring.errors.length).toBeGreaterThan(1);
    expect(codes.size).toBeGreaterThan(20);
    expect([...codes].filter((one) => holdsCode(one, written))).toEqual([]);
    // Nobody received the code whose email failed, so any six digits there would be it.
    const failed = logs.filter((line) => line.includes('sending a code failed'));
    expect(failed.filter((line) => /(?<![\w.])\d{6}(?![\w.])/.test(line))).toEqual([]);
  });
});
