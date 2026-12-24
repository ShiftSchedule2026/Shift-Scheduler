import { type Deliver, callProvider } from './call-provider.js';
import type { SmsMessage } from './messages.js';

interface Options {
  key: string;
  /** Who the SMS is from: at most 11 letters and digits. */
  sender: string | undefined;
  /** Only tests change these. */
  host?: string;
  waitMs?: number;
}

// Brevo answers every error with 400. These are about the message; the rest, such as
// `not_enough_credits`, are about our account and can be mended.
const permanent = new Set(['invalid_parameter', 'missing_parameter', 'out_of_range']);

/** Brevo's SMS, over HTTP. Its account settings for webhooks: docs/runbooks/environments.md. */
export function brevo({
  key,
  sender,
  host = 'https://api.brevo.com',
  waitMs,
}: Options): Deliver<SmsMessage> {
  return ({ to, text }) => {
    if (!sender) throw new Error('SMS_SENDER_NAME is not set.');
    return callProvider({
      provider: 'Brevo',
      url: `${host}/v3/transactionalSMS/send`,
      headers: { 'api-key': key },
      body: { sender, recipient: to, content: text, type: 'transactional', unicodeEnabled: false },
      idOf: (answer) => answer['messageId'],
      isPermanent: (status, code) => status === 400 && permanent.has(code),
      waitMs,
    });
  };
}
