import { randomUUID } from 'node:crypto';
import type { Answer, Deliver } from './call-provider.js';
import type { EmailMessage, SmsMessage } from './messages.js';

export interface FakeMessages {
  /** The last thousand emails, oldest first. The same `key` twice is one email, as in Resend. */
  readonly emails: (EmailMessage & Sent)[];
  /** The last thousand SMS, oldest first. */
  readonly sms: (SmsMessage & Sent)[];
  /**
   * Set it to act as if the provider refuses every message, for good (`permanent`) or for now
   * (`retryable`).
   */
  failing: 'permanent' | 'retryable' | undefined;
}

interface Sent {
  /** The provider's id for it: what `message_log` holds and a delivery report names. */
  id: string;
  at: Date;
}

/** Keeps messages in memory, for tests and local runs. Never calls the network. */
export function createFakeMessages() {
  const outbox: FakeMessages = { emails: [], sms: [], failing: undefined };

  function keep<Message>(list: (Message & Sent)[], message: Message): Answer {
    const id = `fake-${randomUUID()}`;
    list.push({ ...message, id, at: new Date() });
    if (list.length > 1000) list.shift();
    return { id };
  }
  function whenWorking<Message>(send: (message: Message) => Answer): Deliver<Message> {
    return (message) => {
      if (outbox.failing === 'retryable') throw new Error('The fake provider is down.');
      return Promise.resolve(outbox.failing === 'permanent' ? { refused: true } : send(message));
    };
  }

  return {
    outbox,
    email: whenWorking<EmailMessage>(
      (message) =>
        outbox.emails.find(({ key }) => key === message.key) ?? keep(outbox.emails, message),
    ),
    sms: whenWorking<SmsMessage>((message) => keep(outbox.sms, message)),
  };
}
