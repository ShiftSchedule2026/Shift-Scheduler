import { createHmac } from 'node:crypto';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { idSchema } from '@app/contracts';
import { newId, withCompany, withPerson } from '@app/db';
import { createTestDatabase, noDatabase, rows } from '@app/db/test/test-database';
import { chidi, createTwoCompanies, harbourGuard } from '@app/db/test/two-companies';
import { fakeMessages, sendEmail, sendSms } from '@app/vendors/messages';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { createApp } from '../app.js';
import { apiEnvSchema, InvalidEnv, readEnv, workerEnvSchema } from '../env.js';
import { defineJob, definedJobs } from '../jobs/define-job.js';
import { enqueue } from '../jobs/enqueue.js';
import { startWorker, type Worker } from '../jobs/start-worker.js';
import { JsonLogger } from '../logging/logger.js';
import { neverLimited } from '../test-setup.js';
import { clearAddresses } from './clear-addresses.job.js';
import { outboxPage, serveOutbox } from './outbox-page.js';

const harbour = { companyId: harbourGuard.id, personId: null };
const email = {
  to: 'sean.murphy@example.com',
  fromName: 'Harbour Guard via Example',
  subject: 'New shifts',
  html: '<p>You have new shifts.</p>',
  text: 'You have new shifts.',
};
const sms = { to: '+447700900123', text: 'Harbour Guard: new shifts & more' };

const secret = `whsec_${Buffer.from('a secret for tests only').toString('base64')}`;
const token = 'a-token-for-tests-only';

const send = defineJob({
  name: 'test-send-email',
  scope: 'company',
  payload: z.object({ companyId: idSchema, messageId: idSchema }),
  key: ({ messageId }) => messageId,
  retry: { limit: 3, delaySeconds: 1 },
  run: async ({ messageId }, tx) => {
    await sendEmail(tx, { ...email, key: messageId });
  },
});

beforeEach(() => {
  fakeMessages.emails.length = 0;
  fakeMessages.sms.length = 0;
  fakeMessages.failing = undefined;
});

describe('R0-21 the environment', () => {
  const DATABASE_URL = 'postgres://app_api@localhost/app';
  const read = (env: Record<string, string>) => readEnv(workerEnvSchema, { DATABASE_URL, ...env });

  it('needs the sender of each provider that has a key', () => {
    const WEB_ORIGINS = 'https://app.example.test';
    expect(() => read({ RESEND_API_KEY: 'k', BREVO_API_KEY: 'k', WEB_ORIGINS })).toThrow(
      new InvalidEnv(
        'EMAIL_FROM_ADDRESS is missing: RESEND_API_KEY needs it.\n' +
          'SMS_SENDER_NAME is missing: BREVO_API_KEY needs it.',
      ),
    );
    expect(() => read({ SMS_SENDER_NAME: 'Twelve chars' })).toThrow(/^SMS_SENDER_NAME must be/);
    const api = {
      DATABASE_URL,
      DATABASE_AUTH_URL: 'postgres://app_auth@localhost/app',
      BETTER_AUTH_SECRET: 'local-local-local-local-local-local',
      PORT: '0',
      WEB_ORIGINS,
    };
    expect(() => readEnv(apiEnvSchema, { ...api, RESEND_API_KEY: 'k' })).toThrow(
      /^EMAIL_FROM_ADDRESS is missing/,
    );
    expect(read({ OUTBOX_PORT: '3002' })).toEqual({ DATABASE_URL, OUTBOX_PORT: 3002 });
  });
});

describe.skipIf(noDatabase)('R0-21 messages', { timeout: 40_000 }, () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let admin: Awaited<ReturnType<(typeof database)['connect']>>;
  let app: NestExpressApplication;
  let url: string;
  let worker: Worker | undefined;

  beforeAll(async () => {
    database = await createTestDatabase('r0_21_api');
    // `@app/db` reads it on first use, which is after this.
    vi.stubEnv('DATABASE_URL', database.env['DATABASE_URL']);
    vi.stubEnv('RESEND_WEBHOOK_SECRET', secret);
    vi.stubEnv('BREVO_WEBHOOK_TOKEN', token);
    admin = await database.connect(database.env['DATABASE_ADMIN_URL']);
    await createTwoCompanies(withCompany);
    app = await createApp(
      { WEB_ORIGINS: 'https://app.example.test' },
      { logSink: () => undefined, countHit: neverLimited },
    );
    await app.listen(0);
    url = await app.getUrl();
  }, 60_000);

  afterEach(async () => {
    await worker?.stop();
    worker = undefined;
  });

  afterAll(async () => {
    await app.close();
    vi.unstubAllEnvs();
    await database.drop();
  });

  const start = async () => {
    worker = await startWorker({
      logger: new JsonLogger(() => undefined),
      pollingIntervalSeconds: 0.5,
      superviseIntervalSeconds: 1,
      cronMonitorIntervalSeconds: 1,
    });
  };
  const job = async (name: string) => {
    const found = await rows<{ state: string; retry_count: number }>(
      admin,
      `select state, retry_count from pgboss.job where name = '${name}'
       order by created_on desc limit 1`,
    );
    return found[0];
  };
  /** The row of one message, by the id the fake provider gave it. */
  const saved = async (id = '') =>
    (
      await rows<Record<string, unknown>>(
        admin,
        `select status, hard_failure as hard, address_undeliverable as undeliverable
         from message_log where provider_message_id = '${id}'`,
      )
    )[0];
  const sendOne = async () => {
    await withCompany(harbour, (tx) => sendEmail(tx, { ...email, key: newId() }));
    return fakeMessages.emails.at(-1)?.id;
  };

  async function fromResend(event: object, key = secret) {
    // Spaces, so a body that was parsed and written again would not match its signature.
    const body = JSON.stringify(event, null, 2);
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = createHmac('sha256', Buffer.from(key.slice(6), 'base64'))
      .update(`msg_1.${timestamp}.${body}`)
      .digest('base64');
    return fetch(`${url}/v1/webhooks/resend`, {
      method: 'POST',
      headers: {
        'svix-id': 'msg_1',
        'svix-timestamp': timestamp,
        'svix-signature': `v1,${signature}`,
      },
      body,
    });
  }
  const bounce = (id: string | undefined) => ({
    type: 'email.bounced',
    created_at: '2026-12-23T10:00:00.000Z',
    data: { email_id: id, to: [email.to], bounce: { type: 'Permanent', subType: 'General' } },
  });
  const fromBrevo = (event: object, authorization = `Bearer ${token}`) =>
    fetch(`${url}/v1/webhooks/brevo`, {
      method: 'POST',
      headers: { authorization },
      body: JSON.stringify(event),
    });

  it('R0-21.AC5 a job tries again after a problem that may pass, and sends once', async () => {
    fakeMessages.failing = 'retryable';
    const messageId = newId();
    await withCompany(harbour, (tx) =>
      enqueue(tx, send, { companyId: harbourGuard.id, messageId }),
    );
    await start();
    await vi.waitFor(async () => expect((await job(send.name))?.state).toBe('retry'), 10_000);
    fakeMessages.failing = undefined;
    await vi.waitFor(async () => expect((await job(send.name))?.state).toBe('completed'), 20_000);
    expect((await job(send.name))?.retry_count).toBeGreaterThan(0);
    expect(fakeMessages.emails.map(({ key }) => key)).toEqual([messageId]);
  });

  it('R0-21.AC5 a job does not try again after a permanent refusal, and its failed row is kept', async () => {
    await admin.query('delete from message_log');
    fakeMessages.failing = 'permanent';
    await withCompany(harbour, (tx) =>
      enqueue(tx, send, { companyId: harbourGuard.id, messageId: newId() }),
    );
    await start();
    await vi.waitFor(async () => expect((await job(send.name))?.state).toBe('completed'), 10_000);
    expect(await job(send.name)).toMatchObject({ retry_count: 0 });
    expect(await rows(admin, 'select status from message_log')).toEqual([{ status: 'failed' }]);
  });

  it('R0-21.AC6 a hard bounce from Resend fails the message and marks the address', async () => {
    const id = await sendOne();
    const response = await fromResend(bounce(id));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: 'ok' });
    expect(await saved(id)).toEqual({ status: 'failed', hard: true, undeliverable: true });
  });

  it('R0-21.AC6 a bounce of a sign-in code, which has no company, is saved too', async () => {
    await withPerson({ personId: chidi }, (tx) => sendEmail(tx, { ...email, key: newId() }));
    const id = fakeMessages.emails.at(-1)?.id;
    await fromResend(bounce(id));
    expect(await saved(id)).toMatchObject({ status: 'failed', undeliverable: true });
  });

  it('R0-21.AC6 a call that is not from Resend answers 401 and changes nothing', async () => {
    const id = await sendOne();
    const forged = await fromResend(bounce(id), `whsec_${Buffer.from('guess').toString('base64')}`);
    const unsigned = await fetch(`${url}/v1/webhooks/resend`, {
      method: 'POST',
      body: JSON.stringify(bounce(id)),
    });
    for (const response of [forged, unsigned]) {
      expect(response.status).toBe(401);
      expect(await response.json()).toMatchObject({ code: 'not_signed_in' });
    }
    expect(await saved(id)).toMatchObject({ status: 'sent' });
  });

  it('R0-21.AC6 Brevo reports an SMS with its token, and answers 401 without it', async () => {
    await withCompany(harbour, (tx) => sendSms(tx, sms));
    const id = fakeMessages.sms.at(-1)?.id;
    const event = { msg_status: 'delivered', status: 'OK', messageId: id, to: sms.to };
    expect((await fromBrevo(event, 'Bearer guess')).status).toBe(401);
    expect(await saved(id)).toMatchObject({ status: 'sent' });
    expect((await fromBrevo(event)).status).toBe(200);
    expect(await saved(id)).toMatchObject({ status: 'delivered' });
  });

  it('R0-21.AC6 a report that comes before its message is saved is not lost', async () => {
    let answer: Promise<Response> | undefined;
    let id: string | undefined;
    await withCompany(harbour, async (tx) => {
      await sendEmail(tx, { ...email, key: newId() });
      id = fakeMessages.emails.at(-1)?.id;
      answer = fromResend(bounce(id));
      await new Promise((resolve) => setTimeout(resolve, 500));
    });
    expect((await answer)?.status).toBe(200);
    expect(await saved(id)).toMatchObject({ status: 'failed' });
  });

  it('a report about a message of another environment is accepted, so it is not repeated', async () => {
    expect((await fromResend(bounce('unknown'))).status).toBe(200);
  });

  it('R0-21.AC8 the worker clears old addresses every day', async () => {
    expect(definedJobs.get(clearAddresses.name)?.schedule).toMatch(/^\d+ \d+ \* \* \*$/);
    const id = await sendOne();
    await admin.query(
      `update message_log set created_at = now() - interval '91 days' where provider_message_id = $1`,
      [id],
    );
    await withCompany(harbour, (tx) => enqueue(tx, clearAddresses, {}));
    await start();
    await vi.waitFor(
      async () => expect((await job(clearAddresses.name))?.state).toBe('completed'),
      10_000,
    );
    const addresses = await rows<{ to_address: string | null }>(
      admin,
      `select to_address from message_log where provider_message_id = '${id}'`,
    );
    expect(addresses).toEqual([{ to_address: null }]);
  });

  it('R0-21.AC1 the local page lists every message, and runs nothing that is in one', async () => {
    const html = '<p title="x">Hello</p><script>alert(1)</script>';
    await withCompany(harbour, async (tx) => {
      await sendEmail(tx, { ...email, html, key: newId() });
      await sendSms(tx, sms);
    });
    const server = serveOutbox(0);
    await once(server, 'listening');
    try {
      const { address, port } = server.address() as AddressInfo;
      expect(address).toBe('127.0.0.1');
      const page = await (await fetch(`http://127.0.0.1:${port}/`)).text();
      expect(page).toBe(outboxPage());
      expect(page).toContain('Email: New shifts');
      expect(page).toContain('sean.murphy@example.com');
      expect(page).toContain('Harbour Guard: new shifts &#38; more');
      expect(page).toContain('<iframe sandbox srcdoc="&#60;p title=&#34;x&#34;&#62;');
      expect(page).not.toContain('<script');
    } finally {
      server.close();
    }
  });
});
