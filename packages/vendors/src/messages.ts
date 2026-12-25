import type { Transaction } from '@app/db';
import { brevo } from './brevo.js';
import { createFakeMessages, type FakeMessages } from './fake-messages.js';
import { resend } from './resend.js';
import { emailSender, smsSender } from './senders.js';

export type { FakeMessages } from './fake-messages.js';
export { gsm7Length, smsLimit } from './sms-rules.js';
export { type DeliveryReport, readBrevoWebhook, readResendWebhook } from './webhooks.js';

/**
 * How a send ended. A send that may work later throws instead, so the calling job is tried again.
 * One that never will is returned: the job finishes, and its row in `message_log` is kept.
 */
export type SendResult =
  | { status: 'sent' }
  /** The provider refused the message for good, such as for an address that cannot exist. */
  | { status: 'failed' };

export interface EmailMessage {
  to: string;
  /** Who it is from, such as "Harbour Guard Security via {product}". The wrapper adds the address. */
  fromName: string;
  subject: string;
  html: string;
  text: string;
  /**
   * Names this message, in 1 to 256 characters with no personal data. For 24 hours the same key
   * sends nothing new, so a job can safely be tried again. It must then carry the same content.
   */
  key: string;
  /** The `notification` row it was sent for, if any. */
  notificationId?: string;
}

/**
 * Signature of `sendEmail`: sends one email and writes its `message_log` row in `tx`.
 *
 * `tx` decides who it belongs to: a company's email is sent inside `withCompany`, and one that
 * belongs to a person, such as a sign-in code, inside `withPerson`.
 */
export type SendEmail = (tx: Transaction, message: EmailMessage) => Promise<SendResult>;

export interface SmsMessage {
  /** With the country code, such as `+353…`. The caller has checked that it may be used. */
  to: string;
  /** Already converted and shortened: one segment, in the GSM-7 character set. */
  text: string;
  /** The `notification` row it was sent for, if any. */
  notificationId?: string;
}

/** Why an SMS was not handed to the provider. */
export type SmsRefusal =
  'not_gsm7' | 'longer_than_one_segment' | 'country_not_allowed' | 'daily_cap_reached';

/** `refused`: the provider was never called, so nothing was paid or written to `message_log`. */
export type SmsResult = SendResult | { status: 'refused'; reason: SmsRefusal };

/**
 * Signature of `sendSms`: sends one SMS and writes its `message_log` row in `tx`, which decides who
 * it belongs to, as for `sendEmail`. A company's SMS counts against its daily cap; one that belongs
 * to a person (MSG-04) has no company to count against, so its caller limits how often it is sent.
 *
 * The provider has no key that stops a repeat. If `tx` fails after the SMS has gone, trying again
 * sends it twice, so do nothing after it in the same job that could fail.
 */
export type SendSms = (tx: Transaction, message: SmsMessage) => Promise<SmsResult>;

const env = process.env;
const live = env['VENDOR_MODE'] !== 'fake';
const fake = createFakeMessages();

/** What `sendEmail` and `sendSms` use while their key is not set, or VENDOR_MODE is `fake`. */
export const fakeMessages: FakeMessages = fake.outbox;

/** See `SendEmail`. Resend's, once RESEND_API_KEY is set. */
export const sendEmail: SendEmail = emailSender(
  live && env['RESEND_API_KEY']
    ? resend({ key: env['RESEND_API_KEY'], from: env['EMAIL_FROM_ADDRESS'] })
    : fake.email,
);

/** See `SendSms`. Brevo's, once BREVO_API_KEY is set. */
export const sendSms: SendSms = smsSender(
  live && env['BREVO_API_KEY']
    ? brevo({ key: env['BREVO_API_KEY'], sender: env['SMS_SENDER_NAME'] })
    : fake.sms,
);
