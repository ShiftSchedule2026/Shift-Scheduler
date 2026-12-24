import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { type Transaction, withCompany, withPerson } from '@app/db';
import { createTestDatabase, noDatabase, rows } from '@app/db/test/test-database';
import {
  chidi,
  createTwoCompanies,
  harbourGuard,
  meadowbrookCare,
} from '@app/db/test/two-companies';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { brevo } from './brevo.js';
import { checkEmailDomain } from './check-email-domain.js';
import {
  type EmailMessage,
  fakeMessages,
  sendEmail,
  sendSms,
  type SmsMessage,
} from './messages.js';
import { resend } from './resend.js';
import { smsSender, emailSender } from './senders.js';
import { checkSms } from './sms-rules.js';

const email: EmailMessage = {
  to: 'sean.murphy@example.com',
  fromName: 'Harbour Guard via Example',
  subject: 'New shifts',
  html: '<p>You have new shifts.</p>',
  text: 'You have new shifts.',
  key: 'message-1',
};
// Numbers set aside for tests in the UK; Ireland has none, so the rest of this one is zeros.
const sms: SmsMessage = { to: '+447700900123', text: 'Harbour Guard: you have new shifts.' };
const irish = '+353870000000';

/** Stands in for a provider, on this machine. */
const calls: { path: string; headers: Record<string, unknown>; body: Record<string, unknown> }[] =
  [];
let reply: { status: number; body: unknown } | 'nothing' = 'nothing';
let host = '';
const server: Server = createServer((request, response) => {
  let text = '';
  request.on('data', (chunk) => (text += String(chunk)));
  request.on('end', () => {
    const body = text ? (JSON.parse(text) as Record<string, unknown>) : {};
    calls.push({ path: request.url ?? '', headers: request.headers, body });
    if (reply === 'nothing') return;
    response.writeHead(reply.status).end(JSON.stringify(reply.body));
  });
});

const viaResend = () => emailSender(resend({ key: 'k', from: 'n@example.com', host, waitMs: 300 }));
const viaBrevo = () => smsSender(brevo({ key: 'k', sender: 'Example', host, waitMs: 300 }));

beforeAll(async () => {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  host = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(() => {
  server.closeAllConnections();
  server.close();
});

beforeEach(() => {
  calls.length = 0;
  reply = 'nothing';
  fakeMessages.emails.length = 0;
  fakeMessages.sms.length = 0;
  vi.spyOn(console, 'warn').mockReturnValue();
});

afterEach(() => {
  fakeMessages.failing = undefined;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('R0-21 SMS rules', () => {
  it.each([
    ['a letter with a hook', 'Zieliński', 'not_gsm7'],
    ['a curly quote', 'You’re on shift', 'not_gsm7'],
    ['an emoji', 'On shift 👍', 'not_gsm7'],
    ['161 characters', 'a'.repeat(161), 'longer_than_one_segment'],
    [
      '80 euro signs and one letter, as each takes two places',
      `${'€'.repeat(80)}a`,
      'longer_than_one_segment',
    ],
  ])('R0-21.AC3 refuses %s', (_what, text, reason) => {
    expect(checkSms(sms.to, text)).toBe(reason);
  });

  it.each(['a'.repeat(160), '€'.repeat(80), 'Café à Ærø: £5 @ 7pm\n[Accept]'])(
    'R0-21.AC3 allows one full segment: %s',
    (text) => {
      expect(checkSms(sms.to, text)).toMatchObject({ costMinor: 5 });
    },
  );

  it.each([
    ['a UK mobile', '+447700900123', { costMinor: 5 }],
    ['an Irish mobile', irish, { costMinor: 6 }],
    ['a UK landline', '+442079460000', 'country_not_allowed'],
    ['a UK personal number', '+447000000000', 'country_not_allowed'],
    ['an Irish landline', '+35315550000', 'country_not_allowed'],
    ['a French mobile', '+33600000000', 'country_not_allowed'],
    ['a number with no country code', '07700900123', 'country_not_allowed'],
    ['a number with something after it', '+447700900123,+33600000000', 'country_not_allowed'],
  ])('R0-21.AC4 %s', (_what, to, expected) => {
    const result = checkSms(to, 'Hello');
    if (typeof expected === 'string') expect(result).toBe(expected);
    else expect(result).toMatchObject(expected);
  });
});

describe('R0-21 the email domain check', () => {
  const env = { RESEND_FULL_ACCESS_KEY: 'k', EMAIL_FROM_ADDRESS: 'notifications@example.com' };
  const domain = { name: 'example.com', open_tracking: false, click_tracking: false };
  const answer = (...data: object[]) => (reply = { status: 200, body: { object: 'list', data } });

  it('R0-21.AC9 passes when open and click tracking are both off', async () => {
    answer({ ...domain, name: 'other.example', open_tracking: true }, domain);
    await expect(checkEmailDomain(env, host)).resolves.toBeUndefined();
    expect(calls[0]).toMatchObject({
      path: '/domains?limit=100',
      headers: { authorization: 'Bearer k' },
    });
  });

  it.each([
    [{ open_tracking: true }, 'open_tracking'],
    [{ click_tracking: true }, 'click_tracking'],
    [{ open_tracking: undefined }, 'open_tracking'],
  ])('R0-21.AC9 fails with %o', async (change, named) => {
    answer({ ...domain, ...change });
    await expect(checkEmailDomain(env, host)).rejects.toThrow(`in Resend: ${named}.`);
  });

  it('R0-21.AC9 fails when the domain or an answer is missing', async () => {
    answer();
    await expect(checkEmailDomain(env, host)).rejects.toThrow('example.com is not in this');
    reply = { status: 401, body: {} };
    await expect(checkEmailDomain(env, host)).rejects.toThrow('Resend answered 401.');
  });
});

describe('R0-21 what goes to a provider', () => {
  it('sends the email with its key, and a name that cannot add an address', async () => {
    reply = { status: 200, body: { id: 'email-1' } };
    const deliver = resend({ key: 'k', from: 'n@example.com', host });
    const fromName = 'Harbour, "Guard" <x@example.org>\r\nBcc: y via Example';
    expect(await deliver({ ...email, fromName })).toEqual({ id: 'email-1' });
    expect(calls).toMatchObject([
      {
        path: '/emails',
        headers: { authorization: 'Bearer k', 'idempotency-key': 'message-1' },
        body: {
          from: '"Harbour, Guard x@example.org Bcc: y via Example" <n@example.com>',
          to: ['sean.murphy@example.com'],
          subject: 'New shifts',
          html: '<p>You have new shifts.</p>',
          text: 'You have new shifts.',
        },
      },
    ]);
  });

  it('sends the SMS as one plain message', async () => {
    reply = { status: 201, body: { messageId: 1511882900176220 } };
    expect(await brevo({ key: 'k', sender: 'Example', host })(sms)).toEqual({
      id: '1511882900176220',
    });
    expect(calls).toMatchObject([
      {
        path: '/v3/transactionalSMS/send',
        headers: { 'api-key': 'k' },
        body: {
          sender: 'Example',
          recipient: sms.to,
          content: sms.text,
          type: 'transactional',
          unicodeEnabled: false,
        },
      },
    ]);
  });

  it('names a missing setting', () => {
    expect(() => resend({ key: 'k', from: undefined })(email)).toThrow('EMAIL_FROM_ADDRESS');
    expect(() => brevo({ key: 'k', sender: undefined })(sms)).toThrow('SMS_SENDER_NAME');
  });

  const viaBoth = {
    Resend: () => resend({ key: 'k', from: 'n@example.com', host, waitMs: 300 })(email),
    Brevo: () => brevo({ key: 'k', sender: 'Example', host, waitMs: 300 })(sms),
  };

  it.each([
    ['Resend', 422, { name: 'validation_error', message: 'Bad sean.murphy@example.com' }],
    ['Resend', 400, { name: 'validation_error' }],
    ['Brevo', 400, { code: 'invalid_parameter', message: 'Bad +447700900123' }],
  ] as const)('R0-21.AC5 %s: %i %o is permanent', async (provider, status, body) => {
    reply = { status, body };
    expect(await viaBoth[provider]()).toEqual({ refused: true });
    const warned = vi.mocked(console.warn).mock.calls.join();
    expect(warned).toContain(`${provider} answered ${status}`);
    expect(warned).not.toMatch(/murphy|900123/);
  });

  it.each([
    ['Resend', 429, { name: 'rate_limit_exceeded' }],
    ['Resend', 500, { name: 'application_error' }],
    ['Resend', 409, { name: 'concurrent_idempotent_requests' }],
    ['Resend', 403, { name: 'validation_error', message: 'The domain is not verified' }],
    ['Brevo', 400, { code: 'not_enough_credits' }],
    ['Brevo', 401, { code: 'unauthorized' }],
    ['Brevo', 502, 'a page from a proxy'],
  ] as const)('R0-21.AC5 %s: %i %o can be tried again', async (provider, status, body) => {
    reply = { status, body };
    await expect(viaBoth[provider]()).rejects.toThrow(`${provider} answered ${status}`);
  });

  it.each(['Resend', 'Brevo'] as const)(
    'R0-21.AC5 no answer from %s can be tried again',
    async (provider) => {
      await expect(viaBoth[provider]()).rejects.toThrow(
        `${provider} could not be reached (TimeoutError)`,
      );
      vi.stubGlobal('fetch', () => Promise.reject(new TypeError('fetch failed')));
      await expect(viaBoth[provider]()).rejects.toThrow(
        `${provider} could not be reached (TypeError)`,
      );
    },
  );
});

describe.skipIf(noDatabase)('R0-21 sending', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let admin: Awaited<ReturnType<(typeof database)['connect']>>;

  beforeAll(async () => {
    database = await createTestDatabase('r0_21_vendors');
    // `@app/db` reads it on first use, which is after this.
    vi.stubEnv('DATABASE_URL', database.env['DATABASE_URL']);
    admin = await database.connect(database.env['DATABASE_ADMIN_URL']);
    await createTwoCompanies(withCompany);
  }, 60_000);

  afterAll(async () => {
    vi.unstubAllEnvs();
    await database.drop();
  });

  beforeEach(async () => {
    await admin.query('delete from message_log');
  });

  const inHarbour = <T>(send: (tx: Transaction) => Promise<T>, personId: string | null = null) =>
    withCompany({ companyId: harbourGuard.id, personId }, send);
  const log = () =>
    rows<Record<string, unknown>>(admin, 'select * from message_log order by created_at, id');

  it('R0-21.AC1 with VENDOR_MODE=fake nothing calls the network, whatever keys are set', async () => {
    const network = vi.fn();
    vi.stubGlobal('fetch', network);
    const keys = { VENDOR_MODE: 'fake', RESEND_API_KEY: 'k', BREVO_API_KEY: 'k' };
    const before = { ...process.env };
    Object.assign(process.env, keys);
    vi.resetModules();
    try {
      const fresh = await import('./messages.js');
      await inHarbour((tx) => fresh.sendEmail(tx, email));
      await inHarbour((tx) => fresh.sendSms(tx, sms));
      expect(network).not.toHaveBeenCalled();
      expect(fresh.fakeMessages.emails).toMatchObject([
        { to: email.to, subject: email.subject, text: email.text, html: email.html },
      ]);
      expect(fresh.fakeMessages.sms).toMatchObject([sms]);

      // The same keys without it do call the network, so the test above proves something.
      process.env['VENDOR_MODE'] = '';
      process.env['EMAIL_FROM_ADDRESS'] = 'n@example.com';
      vi.resetModules();
      const live = await import('./messages.js');
      await expect(inHarbour((tx) => live.sendEmail(tx, email))).rejects.toThrow();
      expect(network).toHaveBeenCalledOnce();
    } finally {
      process.env = before;
    }
  });

  it('R0-21.AC2 an email is logged with its provider, id, company and person', async () => {
    reply = { status: 200, body: { id: 'email-1' } };
    expect(await inHarbour((tx) => viaResend()(tx, email), chidi)).toEqual({ status: 'sent' });
    expect(await log()).toMatchObject([
      {
        company_id: harbourGuard.id,
        created_by: chidi,
        channel: 'email',
        provider: 'resend',
        provider_message_id: 'email-1',
        to_address: email.to,
        status: 'sent',
        segments: null,
        cost_minor: null,
      },
    ]);
  });

  it('R0-21.AC2 a message that belongs to a person is logged with no company', async () => {
    await withPerson({ personId: chidi }, (tx) => sendEmail(tx, email));
    await withPerson({ personId: chidi }, (tx) => sendSms(tx, sms));
    expect((await log()).map(({ company_id, channel }) => [company_id, channel])).toEqual([
      [null, 'email'],
      [null, 'sms'],
    ]);
  });

  it('R0-21.AC2 an SMS is logged with its segments and cost', async () => {
    reply = { status: 201, body: { messageId: 1511882900176220 } };
    await inHarbour((tx) => viaBrevo()(tx, sms));
    reply = { status: 201, body: { messageId: 1511882900176221 } };
    await inHarbour((tx) => viaBrevo()(tx, { ...sms, to: irish }));
    const sent = {
      channel: 'sms',
      provider: 'brevo',
      status: 'sent',
      segments: 1,
      currency: 'USD',
    };
    expect(await log()).toMatchObject([
      { ...sent, provider_message_id: '1511882900176220', cost_minor: 5 },
      { ...sent, provider_message_id: '1511882900176221', cost_minor: 6 },
    ]);
  });

  it('the same email key twice is one email and one row', async () => {
    await inHarbour((tx) => sendEmail(tx, email));
    expect(await inHarbour((tx) => sendEmail(tx, email))).toEqual({ status: 'sent' });
    expect(fakeMessages.emails).toHaveLength(1);
    expect(await log()).toHaveLength(1);
  });

  it('R0-21.AC3 text that does not fit never reaches Brevo, and costs nothing', async () => {
    for (const [text, reason] of [
      ['Zieliński', 'not_gsm7'],
      ['a'.repeat(161), 'longer_than_one_segment'],
    ] as const) {
      expect(await inHarbour((tx) => viaBrevo()(tx, { ...sms, text }))).toEqual({
        status: 'refused',
        reason,
      });
    }
    expect(calls).toEqual([]);
    expect(await log()).toEqual([]);
  });

  it('R0-21.AC4 the 101st SMS of a company in 24 hours is refused, and nothing reaches Brevo', async () => {
    const earlier = (count: number, hours: number) =>
      admin.query(
        `insert into message_log (id, company_id, channel, provider, status, segments, cost_minor, currency, created_at)
         select gen_random_uuid(), $1, 'sms', 'brevo', 'sent', 1, 5, 'USD', now() - make_interval(hours => $3)
         from generate_series(1, $2)`,
        [harbourGuard.id, count, hours],
      );
    await earlier(50, 25);
    await earlier(98, 23);
    // Two at once: the cap must hold when both ask before either has sent.
    reply = { status: 201, body: { messageId: 1 } };
    expect(await inHarbour((tx) => viaBrevo()(tx, sms))).toEqual({ status: 'sent' });
    const both = await Promise.all([1, 2].map(() => inHarbour((tx) => sendSms(tx, sms))));
    expect(both.map(({ status }) => status).toSorted()).toEqual(['refused', 'sent']);

    calls.length = 0;
    expect(await inHarbour((tx) => viaBrevo()(tx, sms))).toEqual({
      status: 'refused',
      reason: 'daily_cap_reached',
    });
    expect(calls).toEqual([]);
    // Emails and other companies are not held back.
    expect(await inHarbour((tx) => sendEmail(tx, email))).toEqual({ status: 'sent' });
    const other = { companyId: meadowbrookCare.id, personId: null };
    expect(await withCompany(other, (tx) => sendSms(tx, sms))).toEqual({ status: 'sent' });
  });

  it('R0-21.AC5 a permanent refusal is returned and logged as failed, at no cost', async () => {
    reply = { status: 422, body: { name: 'validation_error' } };
    expect(await inHarbour((tx) => viaResend()(tx, email))).toEqual({ status: 'failed' });
    reply = { status: 400, body: { code: 'invalid_parameter' } };
    expect(await inHarbour((tx) => viaBrevo()(tx, sms))).toEqual({ status: 'failed' });
    expect(await log()).toMatchObject([
      { status: 'failed', provider_message_id: null },
      { status: 'failed', provider_message_id: null, segments: 1, cost_minor: 0 },
    ]);
  });

  it('R0-21.AC5 a problem that may pass throws and logs nothing', async () => {
    reply = { status: 503, body: {} };
    await expect(inHarbour((tx) => viaResend()(tx, email))).rejects.toThrow('Resend answered 503');
    await expect(inHarbour((tx) => viaBrevo()(tx, sms))).rejects.toThrow('Brevo answered 503');
    expect(await log()).toEqual([]);
  });
});
