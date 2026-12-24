import { createHmac } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readBrevoWebhook, readResendWebhook } from './webhooks.js';

// The example that the signing standard publishes (standardwebhooks), so our code is not its own judge.
const secret = 'whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw'; // gitleaks:allow -- public example
const published = {
  id: 'msg_p5jXN8AQM9LWM0D4loKWxJek',
  timestamp: '1614265330',
  body: '{"test": 2432232314}',
  signature: 'v1,g0hM9SsE+OTPJTGt/tmIKtSyZlE3uFJELVlNIOLJ1OE=',
};
const now = Number(published.timestamp) * 1000;

function call({ id, timestamp, body, signature }: typeof published) {
  return {
    headers: { 'svix-id': id, 'svix-timestamp': timestamp, 'svix-signature': signature },
    rawBody: Buffer.from(body),
  };
}

function signed(event: object) {
  const body = JSON.stringify(event);
  const { id, timestamp } = published;
  const digest = createHmac('sha256', Buffer.from(secret.slice(6), 'base64'))
    .update(`${id}.${timestamp}.${body}`)
    .digest('base64');
  return call({ id, timestamp, body, signature: `v1,${digest}` });
}

beforeEach(() => {
  vi.useFakeTimers({ now });
  vi.stubEnv('RESEND_WEBHOOK_SECRET', secret);
  vi.stubEnv('BREVO_WEBHOOK_TOKEN', 'a-long-token');
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe('R0-21 webhooks from Resend', () => {
  it('R0-21.AC6 accepts the published example, alone or among other signatures', () => {
    const ok = { verified: true, delivery: null };
    expect(readResendWebhook(call(published))).toEqual(ok);
    const signature = `v1,AAAA v2,BBBB ${published.signature}`;
    expect(readResendWebhook(call({ ...published, signature }))).toEqual(ok);
  });

  it.each([
    ['another body', { body: '{"test": 2432232315}' }],
    ['another id', { id: 'msg_other' }],
    ['another signature', { signature: 'v1,h0hM9SsE+OTPJTGt/tmIKtSyZlE3uFJELVlNIOLJ1OE=' }],
    ['another version', { signature: published.signature.replace('v1', 'v1a') }],
    ['no signature', { signature: '' }],
    ['no time', { timestamp: '' }],
    ['a time that is not one', { timestamp: 'soon' }],
  ])('R0-21.AC6 refuses %s', (_what, change) => {
    expect(readResendWebhook(call({ ...published, ...change }))).toEqual({ verified: false });
  });

  it('R0-21.AC6 refuses a call more than 5 minutes old, one with no body, and all without the secret', () => {
    vi.setSystemTime(now + 299_000);
    expect(readResendWebhook(call(published)).verified).toBe(true);
    vi.setSystemTime(now + 301_000);
    expect(readResendWebhook(call(published)).verified).toBe(false);
    vi.setSystemTime(now);
    expect(readResendWebhook({ ...call(published), rawBody: undefined }).verified).toBe(false);
    vi.stubEnv('RESEND_WEBHOOK_SECRET', '');
    expect(readResendWebhook(call(published)).verified).toBe(false);
  });

  it.each([
    ['email.delivered', {}, { status: 'delivered', hard: false }],
    ['email.bounced', { bounce: { type: 'Permanent' } }, { status: 'failed', hard: true }],
    ['email.bounced', { bounce: { type: 'Transient' } }, { status: 'failed', hard: false }],
    ['email.failed', { failed: { reason: 'x' } }, { status: 'failed', hard: false }],
    ['email.suppressed', {}, { status: 'failed', hard: true }],
  ])('R0-21.AC6 reads %s %o', (type, data, outcome) => {
    expect(readResendWebhook(signed({ type, data: { email_id: 'e-1', ...data } }))).toEqual({
      verified: true,
      delivery: { provider: 'resend', providerMessageId: 'e-1', ...outcome },
    });
  });

  it('keeps nothing of an event that says neither delivered nor failed', () => {
    for (const type of ['email.sent', 'email.delivery_delayed', 'domain.updated', 'toString']) {
      expect(readResendWebhook(signed({ type, data: { email_id: 'e-1' } }))).toEqual({
        verified: true,
        delivery: null,
      });
    }
  });
});

describe('R0-21 webhooks from Brevo', () => {
  const read = (event: object, authorization: string | undefined = 'Bearer a-long-token') =>
    readBrevoWebhook({
      headers: { authorization },
      rawBody: Buffer.from(JSON.stringify(event)),
    });

  it('R0-21.AC6 refuses a missing or wrong token, and all without one of our own', () => {
    const event = { msg_status: 'hard_bounce', messageId: 123 };
    for (const authorization of ['', 'Bearer ', 'Bearer a-long-tokem', 'a-long-token']) {
      expect(read(event, authorization)).toEqual({ verified: false });
    }
    vi.stubEnv('BREVO_WEBHOOK_TOKEN', '');
    expect(read(event)).toEqual({ verified: false });
    expect(read(event, 'Bearer ')).toEqual({ verified: false });
  });

  it.each([
    ['delivered', { status: 'delivered', hard: false }],
    ['soft_bounce', { status: 'failed', hard: false }],
    ['hard_bounce', { status: 'failed', hard: true }],
    ['rej', { status: 'failed', hard: false }],
    ['bl', { status: 'failed', hard: false }],
  ])('R0-21.AC6 reads %s', (msg_status, outcome) => {
    expect(read({ msg_status, status: 'OK', messageId: 1511882900176220 })).toEqual({
      verified: true,
      delivery: { provider: 'brevo', providerMessageId: '1511882900176220', ...outcome },
    });
  });

  it('keeps nothing of an event about no message, or one still on its way', () => {
    for (const event of [
      { msg_status: 'accepted', messageId: 123 },
      { msg_status: 'skip', messageId: 0 },
      { msg_status: 'delivered' },
    ]) {
      expect(read(event)).toEqual({ verified: true, delivery: null });
    }
  });
});
