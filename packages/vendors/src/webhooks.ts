import { createHmac, timingSafeEqual } from 'node:crypto';
import type { Delivery } from '@app/db';

/**
 * What a delivery webhook says, once it is proven to come from the provider. `delivery` is null for
 * an event we do not keep, such as a message that is on its way.
 */
export type DeliveryReport = { verified: false } | { verified: true; delivery: Delivery | null };

export interface WebhookCall {
  headers: Readonly<Record<string, string | string[] | undefined>>;
  /** The body exactly as it came: a signature covers its bytes. */
  rawBody?: Buffer | undefined;
}

type Outcome = Pick<Delivery, 'status' | 'hard'>;
const delivered: Outcome = { status: 'delivered', hard: false };
const failed: Outcome = { status: 'failed', hard: false };
const hardFailed: Outcome = { status: 'failed', hard: true };

const resendOutcomes = new Map<unknown, Outcome>([
  ['email.delivered', delivered],
  ['email.bounced', failed],
  ['email.failed', failed],
  // Resend sends nothing to an address on its own list of those that bounced or complained.
  ['email.suppressed', hardFailed],
]);

const brevoOutcomes = new Map<unknown, Outcome>([
  ['delivered', delivered],
  ['soft_bounce', failed],
  ['hard_bounce', hardFailed],
  // Rejected, and on Brevo's own list of blocked numbers.
  ['rej', failed],
  ['bl', failed],
]);

/** How old a signed call may be, so that a copied one cannot be sent again later. */
const toleranceSeconds = 5 * 60;

/** Reads a webhook from Resend, signed with RESEND_WEBHOOK_SECRET. Without the secret none passes. */
export function readResendWebhook({ headers, rawBody }: WebhookCall): DeliveryReport {
  const secret = process.env['RESEND_WEBHOOK_SECRET'];
  const [id, timestamp, signatures] = ['svix-id', 'svix-timestamp', 'svix-signature'].map((name) =>
    String(headers[name] ?? ''),
  ) as [string, string, string];
  const age = Math.abs(Date.now() / 1000 - Number(timestamp || NaN));
  if (!secret || !rawBody || !(age <= toleranceSeconds)) return { verified: false };

  const expected = createHmac('sha256', Buffer.from(secret.replace(/^whsec_/, ''), 'base64'))
    .update(`${id}.${timestamp}.`)
    .update(rawBody)
    .digest('base64');
  // More than one while the secret is being changed.
  if (!signatures.split(' ').some((signature) => same(signature, `v1,${expected}`))) {
    return { verified: false };
  }

  const { type, data } = JSON.parse(rawBody.toString()) as {
    type?: string;
    data?: { email_id?: string; bounce?: { type?: string } };
  };
  const hard = type === 'email.bounced' && data?.bounce?.type === 'Permanent';
  return report('resend', data?.email_id, hard ? hardFailed : resendOutcomes.get(type));
}

/** Reads an SMS webhook from Brevo, which signs nothing: it must carry BREVO_WEBHOOK_TOKEN. */
export function readBrevoWebhook({ headers, rawBody }: WebhookCall): DeliveryReport {
  const token = process.env['BREVO_WEBHOOK_TOKEN'];
  if (!token || !rawBody || !same(String(headers['authorization'] ?? ''), `Bearer ${token}`)) {
    return { verified: false };
  }
  const { msg_status: status, messageId } = JSON.parse(rawBody.toString()) as {
    msg_status?: string;
    messageId?: number | string;
  };
  return report('brevo', messageId, brevoOutcomes.get(status));
}

function report(
  provider: string,
  id: string | number | undefined,
  outcome: Outcome | undefined,
): DeliveryReport {
  if (!id || !outcome) return { verified: true, delivery: null };
  return { verified: true, delivery: { provider, providerMessageId: String(id), ...outcome } };
}

/** Compares in the same time whatever differs, so a guess learns nothing from the wait. */
function same(given: string, expected: string): boolean {
  const [a, b] = [Buffer.from(given), Buffer.from(expected)];
  return a.length === b.length && timingSafeEqual(a, b);
}
