import { countRecentSms, logMessage } from '@app/db';
import type { Deliver } from './call-provider.js';
import type { EmailMessage, SendEmail, SendSms, SmsMessage } from './messages.js';
import { checkSms, dailySmsCap, smsCurrency } from './sms-rules.js';

// The rules and the log around each provider. The fakes go through them too, so a test meets the
// same refusals and finds the same rows.

export function emailSender(deliver: Deliver<EmailMessage>): SendEmail {
  return async (tx, message) => {
    const answer = await deliver(message);
    const status = 'id' in answer ? 'sent' : 'failed';
    await logMessage(tx, {
      channel: 'email',
      provider: 'resend',
      providerMessageId: 'id' in answer ? answer.id : null,
      notificationId: message.notificationId ?? null,
      toAddress: message.to,
      status,
    });
    return { status };
  };
}

export function smsSender(deliver: Deliver<SmsMessage>): SendSms {
  return async (tx, message) => {
    const checked = checkSms(message.to, message.text);
    if (typeof checked === 'string') return { status: 'refused', reason: checked };
    if ((await countRecentSms(tx)) >= dailySmsCap) {
      return { status: 'refused', reason: 'daily_cap_reached' };
    }

    const answer = await deliver(message);
    const status = 'id' in answer ? 'sent' : 'failed';
    await logMessage(tx, {
      channel: 'sms',
      provider: 'brevo',
      providerMessageId: 'id' in answer ? answer.id : null,
      notificationId: message.notificationId ?? null,
      toAddress: message.to,
      status,
      segments: 1,
      // Brevo takes no credit for an SMS it refuses.
      costMinor: status === 'sent' ? checked.costMinor : 0,
      currency: smsCurrency,
    });
    return { status };
  };
}
