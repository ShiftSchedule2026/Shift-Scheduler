import { accessRoles } from '@app/contracts';
import { withCompany } from '@app/db';
import { createTestDatabase, noDatabase, rows } from '@app/db/test/test-database';
import { createTwoCompanies, harbourGuard } from '@app/db/test/two-companies';
import { fakeMonitoring } from '@app/vendors';
import { fakeMessages } from '@app/vendors/messages';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { thresholds } from '../alerts/thresholds.js';
import { createApp } from '../app.js';
import { openApiDocument } from '../http/openapi.js';
import { listRoutes } from '../http/routes.js';
import { neverLimited } from '../test-setup.js';
import { deviceCookie, sessionCookie, visitor, webOrigin } from '../test-visitor.js';

const niamh = 'niamh.kelly@example.com';
const chidi = 'chidi.okafor@example.com';
const sean = 'sean.murphy@example.com';
const password = 'harbour gate lamp';
const otherPassword = 'quiet river stone';

const signedIn = { status: 'signed_in' };
const codeNeeded = { status: 'code_needed', codeFor: 'sign_in' };
const thirtyDays = 30 * 24 * 60 * 60;

type Browser = ReturnType<typeof visitor>;

describe.skipIf(noDatabase)('R0-11 an emailed code on a new device', { timeout: 40_000 }, () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let admin: Awaited<ReturnType<(typeof database)['connect']>>;
  let app: NestExpressApplication;
  let url: string;
  const logs: string[] = [];

  beforeAll(async () => {
    database = await createTestDatabase('r0_11_api');
    // `@app/db` reads it on first use, which is after this.
    vi.stubEnv('DATABASE_URL', database.env['DATABASE_URL']);
    admin = await database.connect(database.env['DATABASE_ADMIN_URL']);
    await createTwoCompanies(withCompany);
    app = await createApp(
      {
        WEB_ORIGINS: webOrigin,
        DATABASE_AUTH_URL: database.env['DATABASE_AUTH_URL'],
        BETTER_AUTH_SECRET: 'local-local-local-local-local-local',
      },
      { logSink: (line) => void logs.push(line), countHit: neverLimited },
    );
    await app.listen(0);
    url = await app.getUrl();
  });

  afterAll(async () => {
    await app.close();
    vi.unstubAllEnvs();
    await database.drop();
  });

  beforeEach(async () => {
    await admin.query('truncate person, auth_verification, security_event cascade');
    fakeMessages.emails.length = 0;
    fakeMonitoring.alerts.length = 0;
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
    return code;
  };

  /** A right-looking code that is not the given one. */
  const wrong = (code: string) => (code === '000000' ? '000001' : '000000');

  /** Signs up and confirms on a device, and forgets the email. */
  async function register(email: string, browser = visitor(url)) {
    await browser.post('sign-up', { email, password });
    const confirmed = await browser.post('sign-up/code', { code: await codeTo(email) });
    expect(confirmed.body).toMatchObject(signedIn);
    fakeMessages.emails.length = 0;
    return { browser, personId: String(confirmed.body['personId']) };
  }

  const signIn = async (email: string, browser: Browser, chosen = password) =>
    (await browser.post('sign-in', { email, password: chosen })).body;

  /** Signs in on a device this person is new on, with the code. */
  async function signInWithCode(email: string, browser: Browser) {
    const before = sentTo(email).length;
    expect(await signIn(email, browser)).toEqual(codeNeeded);
    const entered = await browser.post('sign-in/code', { code: await codeTo(email, before + 1) });
    expect(entered.body).toMatchObject(signedIn);
    return entered;
  }

  /** Gives a login the membership of everyone with this first name, in each company. */
  const joins = (name: string, personId: string, role: string) =>
    admin.query(
      `update membership set person_id = $1, access_role = $2::text,
         client_id = case when $2::text = 'client_viewer' then gen_random_uuid() end
       where given_name = $3`,
      [personId, role, name],
    );

  const sessions = () => rows(admin, 'select id from auth_session');

  const events = () =>
    rows<{ event: string; outcome: string; person_id: string | null }>(
      admin,
      'select event, outcome, person_id from security_event order by created_at, id',
    );

  /** Every route that takes an emailed code, under `/v1/auth/`. */
  const codeRoutes = () =>
    Object.entries(openApiDocument(listRoutes(app)).paths).flatMap(([path, { post }]) => {
      const fields = post?.requestBody?.content['application/json']?.schema.properties ?? {};
      return 'code' in fields ? [path.replace('/v1/auth/', '')] : [];
    });

  it('R0-11.AC1 an owner has a session only after the password and the emailed code', async () => {
    const { personId } = await register(niamh);
    await joins('Niamh', personId, 'owner');
    await admin.query('delete from auth_session');
    const atHarbour = { 'X-Company-Id': harbourGuard.id };

    const browser = visitor(url);
    expect(await signIn(niamh, browser)).toEqual(codeNeeded);
    const code = await codeTo(niamh);
    expect(browser.cookies.has(sessionCookie)).toBe(false);
    for (const refused of [
      await browser.session(atHarbour),
      await browser.post('sign-out', undefined, atHarbour),
    ]) {
      expect(refused.status).toBe(401);
      expect(refused.body).toMatchObject({ code: 'not_signed_in' });
    }
    // Nothing on the server could let any other call in either.
    expect(await sessions()).toEqual([]);

    const entered = await browser.post('sign-in/code', { code });
    expect(entered.body).toEqual({ ...signedIn, personId, email: niamh });
    expect((await browser.session(atHarbour)).body).toEqual(entered.body);
    expect(await sessions()).toHaveLength(1);
  });

  it.each(accessRoles)(
    'R0-11.AC2 neither the code nor the password is enough alone for the role %s',
    async (role) => {
      const { personId } = await register(niamh);
      await joins('Niamh', personId, role);
      await admin.query('delete from auth_session');

      const browser = visitor(url);
      expect(await signIn(niamh, browser)).toEqual(codeNeeded);
      const code = await codeTo(niamh);
      expect((await browser.session()).status).toBe(401);

      const paths = codeRoutes();
      expect(paths).toContain('sign-in/code');
      for (const path of paths) {
        const codeAlone = visitor(url);
        const refused = await codeAlone.post(path, { code });
        expect([path, refused.status >= 400]).toEqual([path, true]);
        expect(refused.headers.getSetCookie()).toEqual([]);
      }
      expect(await sessions()).toEqual([]);

      expect((await browser.post('sign-in/code', { code })).body).toMatchObject(signedIn);
    },
  );

  it('R0-11.AC2 a reset code alone gives no session', async () => {
    await register(niamh);
    await admin.query('delete from auth_session');
    const browser = visitor(url);
    await browser.post('password-reset', { email: niamh });
    const right = await browser.post('password-reset/code', { code: await codeTo(niamh) });
    expect(right.body).toEqual({ status: 'choose_password' });
    expect(browser.cookies.has(sessionCookie)).toBe(false);
    expect(browser.cookies.has(deviceCookie)).toBe(false);
    expect(await sessions()).toEqual([]);
  });

  it('R0-11.AC3 after a right code a worker needs only the password there, for 30 days', async () => {
    const { personId } = await register(sean);
    await joins('Niamh', personId, 'worker');
    const phone = visitor(url);
    const entered = await signInWithCode(sean, phone);
    const cookie = entered.headers.getSetCookie().find((line) => line.startsWith(deviceCookie));
    expect(cookie).toMatch(/; Path=\/v1\/auth; Max-Age=2592000; HttpOnly; Secure; SameSite=Lax$/);

    const secondsLeft = async () => {
      const found = await rows<{ seconds: number }>(
        admin,
        `select extract(epoch from expires_at - now())::float8 as seconds
         from remembered_device order by created_at desc limit 1`,
      );
      return found[0]?.seconds ?? 0;
    };
    expect(await secondsLeft()).toBeGreaterThan(thirtyDays - 60);
    expect(await secondsLeft()).toBeLessThanOrEqual(thirtyDays);

    await phone.post('sign-out');
    expect(await signIn(sean, phone)).toMatchObject(signedIn);
    expect((await phone.session()).status).toBe(200);
    expect(await signIn(sean, phone, otherPassword)).toMatchObject({ code: 'not_signed_in' });

    // The last hour of the 30 days. Signing in does not make them longer.
    const later = (hours: number) =>
      admin.query(
        'update remembered_device set expires_at = expires_at - make_interval(hours => $1::int)',
        [hours],
      );
    await later(30 * 24 - 1);
    expect(await signIn(sean, phone)).toMatchObject(signedIn);
    expect(await secondsLeft()).toBeLessThanOrEqual(60 * 60);
    expect(sentTo(sean)).toHaveLength(1);

    await later(1);
    await signInWithCode(sean, phone);
    expect(await signIn(sean, phone)).toMatchObject(signedIn);
  });

  it('R0-11.AC3 the device someone signs up on is remembered too', async () => {
    const { browser } = await register(sean);
    await browser.post('sign-out');
    expect(await signIn(sean, browser)).toMatchObject(signedIn);
    expect(sentTo(sean)).toEqual([]);
  });

  it('R0-11.AC4 a device is remembered for one person, whatever companies they share', async () => {
    const { browser: shared, personId } = await register(sean);
    await joins('Niamh', personId, 'worker');
    const { personId: chidisId } = await register(chidi);
    await joins('Chidi', chidisId, 'worker');

    // Chidi's own code makes it remembered for both, and Sean is not asked again.
    await signInWithCode(chidi, shared);
    expect(await signIn(chidi, shared)).toMatchObject(signedIn);
    expect(await signIn(sean, shared)).toMatchObject(signedIn);
    expect(sentTo(sean)).toEqual([]);
  });

  it('R0-11.AC4 a token planted in someone’s browser is not the one remembered', async () => {
    await register(niamh);
    const { browser: attacker } = await register(sean);
    const planted = attacker.cookies.get(deviceCookie) ?? '';
    const victim = visitor(url);
    victim.cookies.set(deviceCookie, planted);
    await signInWithCode(niamh, victim);
    expect(victim.cookies.get(deviceCookie)).not.toBe(planted);
    expect(await signIn(niamh, attacker)).toEqual(codeNeeded);
    await arrived(niamh, 2);
  });

  describe('R0-11.AC5 security events', () => {
    /** Niamh, with a right password entered on a new device. */
    async function waiting() {
      const { personId } = await register(niamh);
      await admin.query('delete from security_event');
      const browser = visitor(url);
      expect(await signIn(niamh, browser)).toEqual(codeNeeded);
      const code = await codeTo(niamh);
      const enter = (typed: string) => browser.post('sign-in/code', { code: typed });
      return { personId, code, enter };
    }

    it('R0-11.AC5 every wrong and right code is recorded, with who and where', async () => {
      const { personId, code, enter } = await waiting();
      await enter(wrong(code));
      expect((await enter(code)).status).toBe(200);

      expect(await events()).toEqual([
        { event: 'sign_in', outcome: 'success', person_id: personId },
        { event: 'sign_in_code', outcome: 'failure', person_id: personId },
        { event: 'sign_in_code', outcome: 'success', person_id: personId },
      ]);
      const stored = await rows<Record<string, unknown>>(admin, 'select * from security_event');
      for (const event of stored) {
        expect(event).toMatchObject({ user_agent: 'Test browser' });
        // This machine's own address, in whichever form the test reached it.
        expect(event['ip_address']).toMatch(/^(127\.0\.0\.1|0:0:0:0::\/64)$/);
      }
      expect(JSON.stringify(stored)).not.toContain('@');
      expect(logs.join('\n')).not.toContain('sign_in_code');
    });

    it('R0-11.AC5 a right code after the password changed is recorded as a failure', async () => {
      const { personId, code, enter } = await waiting();
      await admin.query("update auth_account set password = 'another hash'");
      expect((await enter(code)).status).toBe(401);
      expect((await events()).at(-1)).toEqual({
        event: 'sign_in_code',
        outcome: 'failure',
        person_id: personId,
      });
    });

    it('R0-11.AC5 wrong codes count for the failed sign-in alert, and hold up no password', async () => {
      const { code, enter } = await waiting();
      const { forOneAddress } = thresholds['failed-sign-ins'];
      for (let tries = 1; tries < forOneAddress; tries++) await enter(wrong(code));
      await new Promise((resolve) => setTimeout(resolve, 200));
      expect(fakeMonitoring.alerts).toEqual([]);
      await enter(wrong(code));
      await vi.waitFor(() => expect(fakeMonitoring.alerts).toHaveLength(1));
      expect(fakeMonitoring.alerts[0]).toMatchObject({ alert: 'failed-sign-ins' });
      expect(JSON.stringify(fakeMonitoring.alerts)).not.toMatch(/niamh|@/i);

      expect(await signIn(niamh, visitor(url))).toEqual(codeNeeded);
      await arrived(niamh, 2);
    });
  });

  it('R0-11.AC6 a password reset makes every other device new, and signing out does not', async () => {
    const { browser: first } = await register(niamh);
    await register(sean, first);
    const second = visitor(url);
    await signInWithCode(niamh, second);
    for (const browser of [first, second]) {
      await browser.post('sign-out');
      expect(await signIn(niamh, browser)).toMatchObject(signedIn);
    }

    const resetting = visitor(url);
    await resetting.post('password-reset', { email: niamh });
    await resetting.post('password-reset/code', { code: await codeTo(niamh, 2) });
    const saved = await resetting.post('password-reset/password', { password: otherPassword });
    expect(saved.body).toMatchObject(signedIn);

    expect(await signIn(niamh, first, otherPassword)).toEqual(codeNeeded);
    await arrived(niamh, 3);
    expect(await signIn(niamh, second, otherPassword)).toEqual(codeNeeded);
    await arrived(niamh, 4);
    // The reset proved the address on this device, so it is remembered.
    await resetting.post('sign-out');
    expect(await signIn(niamh, resetting, otherPassword)).toMatchObject(signedIn);
    // Sean's password did not change, so the first device still needs no code for it.
    expect(await signIn(sean, first)).toMatchObject(signedIn);
    expect(sentTo(niamh)).toHaveLength(4);
  });

  // Last, so it reads the logs of every test above.
  it('R0-11.AC3 a device’s token is stored only as a hash, and never logged', async () => {
    const { browser } = await register(sean);
    const token = browser.cookies.get(deviceCookie) ?? '';
    expect(token).toMatch(/^[\w-]{43}$/);
    const stored = await rows<{ token_hash: string }>(admin, 'select * from remembered_device');
    expect(stored).toHaveLength(1);
    expect(JSON.stringify(stored)).not.toContain(token);
    // The hash in place of the token is not enough.
    const thief = visitor(url);
    thief.cookies.set(deviceCookie, stored[0]?.token_hash ?? '');
    expect(await signIn(sean, thief)).toEqual(codeNeeded);
    await arrived(sean, 1);
    expect(logs.length).toBeGreaterThan(50);
    expect(logs.join('\n')).not.toContain(token);
  });
});
