import { type Deliver, callProvider } from './call-provider.js';
import type { EmailMessage } from './messages.js';

export const resendApi = 'https://api.resend.com';

interface Options {
  key: string;
  /** The address every email comes from, on the domain verified in Resend. */
  from: string | undefined;
  /** Only tests change these. */
  host?: string;
  waitMs?: number;
}

/** Resend, over HTTP. Open and click tracking are its domain's settings: check-email-domain.ts. */
export function resend({ key, from, host = resendApi, waitMs }: Options): Deliver<EmailMessage> {
  return ({ to, fromName, subject, html, text, key: idempotencyKey }) => {
    if (!from) throw new Error('EMAIL_FROM_ADDRESS is not set.');
    // A company's name must not be able to end the quotes and add an address of its own.
    const name = fromName.replace(/["\\<>\p{Cc}\s]+/gu, ' ').trim();
    return callProvider({
      provider: 'Resend',
      url: `${host}/emails`,
      headers: { Authorization: `Bearer ${key}`, 'Idempotency-Key': idempotencyKey },
      body: { from: `"${name}" <${from}>`, to: [to], subject, html, text },
      idOf: (answer) => answer['id'],
      isPermanent: (status) => status === 400 || status === 422,
      waitMs,
    });
  };
}
