import { createHmac } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import { idSchema, localToInstant } from '@app/contracts';
import { membership, newId, withCompany } from '@app/db';
import { createTestDatabase, noDatabase, rows } from '@app/db/test/test-database';
import {
  createTwoCompanies,
  harbourGuard,
  meadowbrookCare,
  person,
} from '@app/db/test/two-companies';
import { fakeMessages } from '@app/vendors/messages';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { createApp } from '../app.js';
import { defineJob } from '../jobs/define-job.js';
import { enqueue } from '../jobs/enqueue.js';
import { startWorker, type Worker } from '../jobs/start-worker.js';
import { JsonLogger } from '../logging/logger.js';
import { neverLimited } from '../test-setup.js';
import { defineMessage } from './define-message.js';
import type { NotifyEvent } from './notification.js';
import { notify } from './notify.js';
import { sendNotification } from './send-notification.job.js';
import { sendTestMessage } from './send-test-message.js';
import { webAddress } from './web-address.js';

const companyId = harbourGuard.id;
const harbour = { companyId, personId: null };
const secret = `whsec_${Buffer.from('a secret for tests only').toString('base64')}`;

function at(date: string, time: string) {
  const local = localToInstant(date, time, 'Europe/Dublin');
  if (local.kind !== 'exact') throw new Error(`${date} ${time} is not one moment.`);
  return local.instant;
}

/** A message on both channels, as the urgent ones of Release 1 will be. */
defineMessage({
  id: 'TEST-BOTH',
  eventType: 'test.both',
  channels: ['email', 'sms'],
  push: { title: '{company_short}', body: 'You have a new {L:shift} at {site}, {when}.' },
  sms: '{company_short}: new {L:shift} at {site}, {when}. {link}',
  email: {
    subject: 'New {L:shift} at {site}',
    details: ['site', 'when'],
    button: 'View {L:shift}',
    footer: 'For tests only.',
  },
});

/** Fails until its last try, and then says so. */
const lastFailures: string[] = [];
const givesUp = defineJob({
  name: 'test-gives-up',
  scope: 'company',
  payload: z.object({ companyId: idSchema, recordId: idSchema }),
  key: ({ recordId }) => recordId,
  retry: { limit: 1, delaySeconds: 1 },
  run: ({ recordId }) => {
    lastFailures.push(`try ${recordId}`);
    return Promise.reject(new Error('Never works.'));
  },
  onLastFailure: async ({ recordId }, tx) => {
    // The policy leaves only the job's own company.
    const found = await tx.selectDistinct({ company: membership.companyId }).from(membership);
    lastFailures.push(`gave up ${recordId} in ${found.map(({ company }) => company).join()}`);
  },
});

beforeEach(() => {
  fakeMessages.emails.length = 0;
  fakeMessages.sms.length = 0;
  fakeMessages.failing = undefined;
  lastFailures.length = 0;
});

describe('R0-22 the web address in a message', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('is the first web origin with the path after it', () => {
    vi.stubEnv('WEB_ORIGINS', 'https://app.example.test, https://other.example.test');
    expect(webAddress('/schedule?week=2027-02-08')).toBe(
      'https://app.example.test/schedule?week=2027-02-08',
    );
  });

  it.each(['//evil.example', '/\\evil.example', 'https://evil.example', 'schedule', ''])(
    'refuses "%s", which could lead to another site',
    (path) => {
      vi.stubEnv('WEB_ORIGINS', 'https://app.example.test');
      expect(() => webAddress(path)).toThrow('A link must be a path');
    },
  );

  it('fails when the address is not set', () => {
    vi.stubEnv('WEB_ORIGINS', undefined);
    expect(() => webAddress('/')).toThrow('WEB_ORIGINS is not set');
  });
});

describe('R0-22 the staging test message', () => {
  it.each([undefined, 'production', 'development'])('is refused on %s', async (name) => {
    const env = { RAILWAY_ENVIRONMENT_NAME: name };
    await expect(sendTestMessage(env, 'aoife.byrne@example.com')).rejects.toThrow('staging only');
  });

  it('needs an address', async () => {
    const env = { RAILWAY_ENVIRONMENT_NAME: 'staging' };
    await expect(sendTestMessage(env, undefined)).rejects.toThrow('Give the address');
  });
});

describe.skipIf(noDatabase)('R0-22 the pipeline', { timeout: 40_000 }, () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let admin: Awaited<ReturnType<(typeof database)['connect']>>;
  let app: NestExpressApplication;
  let url: string;
  let worker: Worker | undefined;

  /** Sean Murphy has both addresses, Tomasz Zieliński none. */
  const [sean, tomasz] = [newId(), newId()];

  beforeAll(async () => {
    database = await createTestDatabase('r0_22_api');
    // `@app/db` reads it on first use, which is after this.
    vi.stubEnv('DATABASE_URL', database.env['DATABASE_URL']);
    vi.stubEnv('WEB_ORIGINS', 'https://app.example.test');
    vi.stubEnv('RESEND_WEBHOOK_SECRET', secret);
    admin = await database.connect(database.env['DATABASE_ADMIN_URL']);
    await createTwoCompanies(withCompany);
    await withCompany(harbour, (tx) =>
      tx
        .insert(membership)
        .values([
          person({ id: sean, email: 'sean.murphy@example.com', phone: '+447700900123' }),
          person({ id: tomasz, givenName: 'Tomasz', familyName: 'Zieliński' }),
        ]),
    );
    app = await createApp(
      { WEB_ORIGINS: 'https://app.example.test' },
      { logSink: () => undefined, countHit: neverLimited },
    );
    await app.listen(0);
    url = await app.getUrl();
  }, 60_000);

  beforeEach(async () => {
    await admin.query(`
      delete from pgboss.job;
      delete from message_log;
      delete from notification`);
  });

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
  const both = (values: Partial<NotifyEvent> = {}): NotifyEvent => ({
    eventType: 'test.both',
    eventKey: 'one',
    recipients: [sean],
    data: {
      site: 'Docklands Main Gate',
      // Across the night the clocks go forward (28 March 2027).
      when: { start: at('2027-03-27', '18:00'), end: at('2027-03-28', '06:00') },
      link: '/shifts/1',
    },
    ...values,
  });
  /** The internal test message goes by email only. */
  const emailOnly = (values: Partial<NotifyEvent> = {}) =>
    both({
      eventType: 'internal.test',
      data: {
        ...both().data,
        date: at('2027-03-27', '18:00').toZonedDateTimeISO('UTC').toPlainDate(),
      },
      ...values,
    });
  const tell = (event: NotifyEvent) => withCompany(harbour, (tx) => notify(tx, event));

  interface Saved {
    id: string;
    channel: string;
    state: string;
    error: string | null;
    event_key: string;
    membership_id: string;
    title: string;
    body: string;
    sent: boolean;
  }
  const saved = () =>
    rows<Saved>(
      admin,
      `select id, channel, state, error, event_key, membership_id, title, body,
         sent_at is not null as sent
       from notification order by channel, membership_id`,
    );
  const count = async (table: string) =>
    (await rows<{ n: number }>(admin, `select count(*)::int as n from ${table}`))[0]?.n;
  /** The id of the one notification there is. */
  const only = async () => {
    const [row, ...others] = await saved();
    if (!row || others.length > 0) throw new Error('Expected one notification.');
    return row.id;
  };
  const run = (notificationId: string) =>
    withCompany(harbour, (tx) => sendNotification.run({ companyId, notificationId }, tx));

  it('R0-22.AC1 a job whose first run crashed after the send sends one message, not two', async () => {
    await tell(emailOnly());
    const id = await only();
    await expect(
      withCompany(harbour, async (tx) => {
        await sendNotification.run({ companyId, notificationId: id }, tx);
        throw new Error('The worker died here.');
      }),
    ).rejects.toThrow('The worker died here.');
    // It went out, but nothing here knows.
    expect(fakeMessages.emails.map(({ key }) => key)).toEqual([id]);
    expect(await saved()).toMatchObject([{ state: 'queued', sent: false }]);
    expect(await count('message_log')).toBe(0);

    // The real provider refuses a known key with other content, so a retry must not differ.
    const [first] = fakeMessages.emails.splice(0);
    await admin.query(`update company set name = 'Harbour Guard Ireland' where id = $1`, [
      companyId,
    ]);
    try {
      await run(id);
      const [again] = fakeMessages.emails;
      expect({ ...again, id: first?.id, at: first?.at }).toEqual(first);
    } finally {
      await admin.query(`update company set name = $2 where id = $1`, [
        companyId,
        harbourGuard.name,
      ]);
    }
    await run(id);
    expect(fakeMessages.emails).toHaveLength(1);
    expect(await saved()).toMatchObject([{ state: 'sent', sent: true, error: null }]);
    expect(await count('message_log')).toBe(1);
  });

  it('R0-22.AC1 two runs at the same time send one message, by email and by SMS', async () => {
    await tell(both());
    const ids = (await saved()).map(({ id }) => id);
    expect(ids).toHaveLength(2);
    await Promise.all(ids.flatMap((id) => [run(id), run(id)]));
    expect(fakeMessages.emails).toHaveLength(1);
    expect(fakeMessages.sms).toHaveLength(1);
    expect(await count('message_log')).toBe(2);
  });

  it('R0-22.AC1 the same event told twice is one message to each person on each channel', async () => {
    await tell(both({ recipients: [sean, sean] }));
    await tell(both({ recipients: [sean, tomasz] }));
    expect(await saved()).toHaveLength(4);
    expect(await count(`pgboss.job where name = 'send-notification'`)).toBe(4);
    // Another kind of message with the same key is not the same event.
    await tell(emailOnly());
    const keys = (await saved()).map(({ event_key }) => event_key);
    expect(new Set(keys)).toEqual(new Set(['test.both/one', 'internal.test/one']));
  });

  it('R0-22.AC2 a transaction that rolls back sends nothing, and one that commits does', async () => {
    await start();
    await expect(
      withCompany(harbour, async (tx) => {
        await notify(tx, both({ eventKey: 'undone' }));
        throw new Error('Changed my mind');
      }),
    ).rejects.toThrow('Changed my mind');
    await tell(both({ eventKey: 'kept' }));
    await vi.waitFor(
      async () => expect((await saved()).map(({ state }) => state)).toEqual(['sent', 'sent']),
      { timeout: 15_000, interval: 100 },
    );
    // Time for the worker to look again.
    await sleep(1200);
    expect(fakeMessages.emails).toHaveLength(1);
    expect(fakeMessages.sms).toHaveLength(1);
    expect((await saved()).map(({ event_key }) => event_key)).toEqual([
      'test.both/kept',
      'test.both/kept',
    ]);
  });

  it('sends the saved words to the address the company has, across a clock change', async () => {
    await tell(both());
    for (const { id } of await saved()) await run(id);
    const [email] = fakeMessages.emails;
    expect(email).toMatchObject({
      to: 'sean.murphy@example.com',
      fromName: 'Harbour Guard Security via Shift Scheduler',
      subject: 'New shift at Docklands Main Gate',
    });
    for (const content of [email?.html, email?.text]) {
      expect(content).toContain('https://app.example.test/shifts/1');
      expect(content).toContain('Sat 27 Mar, 18:00 GMT-06:00 IST');
    }
    expect(fakeMessages.sms).toMatchObject([
      {
        to: '+447700900123',
        text: expect.stringMatching(
          /^Harbour Guard: new shift at Docklands Main Gate, .*https:\/\/app\.example\.test\/shifts\/1$/,
        ) as string,
      },
    ]);
  });

  it('refuses a recipient of another company, an unknown event and no company', async () => {
    const [stranger] = await rows<{ id: string }>(
      admin,
      `select id from membership where company_id = '${meadowbrookCare.id}' limit 1`,
    );
    await expect(tell(both({ recipients: [sean, stranger?.id ?? ''] }))).rejects.toThrow(
      'not a member of this company',
    );
    await expect(tell(both({ eventType: 'shift.unknown' }))).rejects.toThrow('shift.unknown');
    await tell(both({ recipients: [] }));
    expect(await saved()).toEqual([]);
  });

  it('marks a message that can never arrive as failed, with the reason', async () => {
    await tell(both({ recipients: [tomasz] }));
    for (const { id } of await saved()) await run(id);
    expect(await saved()).toMatchObject([
      { channel: 'email', state: 'failed', error: 'no_address', sent: false },
      { channel: 'sms', state: 'failed', error: 'no_address', sent: false },
    ]);

    fakeMessages.failing = 'permanent';
    await tell(emailOnly({ eventKey: 'refused' }));
    const refused = (await saved()).find(({ event_key }) => event_key === 'internal.test/refused');
    await run(refused?.id ?? '');
    expect(await saved()).toContainEqual(
      expect.objectContaining({ id: refused?.id, state: 'failed', error: 'refused_by_provider' }),
    );
  });

  it('keeps a message queued while the provider is down, and marks it failed after the last try', async () => {
    fakeMessages.failing = 'retryable';
    await tell(emailOnly());
    const id = await only();
    await expect(run(id)).rejects.toThrow();
    expect(await saved()).toMatchObject([{ state: 'queued', sent: false }]);

    const giveUp = () =>
      withCompany(harbour, async (tx) =>
        sendNotification.onLastFailure?.({ companyId, notificationId: id }, tx),
      );
    await giveUp();
    expect(await saved()).toMatchObject([{ state: 'failed', error: 'gave_up', sent: false }]);

    // One that was sent after all stays sent.
    await admin.query(`update notification set state = 'sent', error = null`);
    await giveUp();
    expect(await saved()).toMatchObject([{ state: 'sent', error: null }]);
  });

  it('the worker tells a job once that its last try failed, in its own company', async () => {
    const recordId = newId();
    await withCompany(harbour, (tx) => enqueue(tx, givesUp, { companyId, recordId }));
    await start();
    await vi.waitFor(
      async () =>
        expect(
          await rows(admin, `select state from pgboss.job where name = 'test-gives-up'`),
        ).toEqual([{ state: 'failed' }]),
      { timeout: 20_000, interval: 100 },
    );
    expect(lastFailures).toEqual([
      `try ${recordId}`,
      `try ${recordId}`,
      `gave up ${recordId} in ${companyId}`,
    ]);
  });

  // The half of AC10 that needs no staging: the real message, worker and webhook, with the fake
  // provider. The other half is by hand: docs/runbooks/environments.md, Check the whole pipeline.
  it('R0-22.AC10 the test message is sent, and moves to delivered from the Resend webhook', async () => {
    await start();
    const env = { RAILWAY_ENVIRONMENT_NAME: 'staging' };
    await sendTestMessage(env, 'aoife.byrne@example.com');
    await vi.waitFor(() => expect(fakeMessages.emails).toHaveLength(1), 15_000);
    await vi.waitFor(async () => expect(await saved()).toMatchObject([{ state: 'sent' }]), 15_000);
    const [email] = fakeMessages.emails;
    expect(email?.to).toBe('aoife.byrne@example.com');

    const payload = JSON.stringify({
      type: 'email.delivered',
      created_at: '2026-12-25T10:00:00.000Z',
      data: { email_id: email?.id, to: [email?.to] },
    });
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = createHmac('sha256', Buffer.from(secret.slice(6), 'base64'))
      .update(`msg_1.${timestamp}.${payload}`)
      .digest('base64');
    const response = await fetch(`${url}/v1/webhooks/resend`, {
      method: 'POST',
      headers: {
        'svix-id': 'msg_1',
        'svix-timestamp': timestamp,
        'svix-signature': `v1,${signature}`,
      },
      body: payload,
    });
    expect(response.status).toBe(200);
    expect(await saved()).toMatchObject([{ state: 'delivered', error: null }]);

    // A second check uses the same company and person, and is a new message.
    await sendTestMessage(env, 'Aoife.Byrne@example.com');
    expect(await saved()).toHaveLength(2);
    expect(await count(`membership where email = 'aoife.byrne@example.com'`)).toBe(1);
  });
});
