import { addNotifications, company, type NewNotification, recipientsFor } from '@app/db';
import { enqueue } from '../jobs/enqueue.js';
import './catalogue.js';
import { definedMessages, type MessageDefinition } from './define-message.js';
import type { Notify } from './notification.js';
import { render, type RenderedMessage } from './render.js';
import { sendNotification } from './send-notification.job.js';
import { webAddress } from './web-address.js';

/** See `Notify`. */
export const notify: Notify = async (tx, { eventType, eventKey, recipients, data }) => {
  const message = [...definedMessages.values()].find((each) => each.eventType === eventType);
  if (!message) throw new Error(`No message is sent for the event "${eventType}".`);
  if (recipients.length === 0) return;

  const [from] = await tx.select().from(company);
  if (!from) throw new Error('notify must run inside withCompany.');
  const people = await recipientsFor(tx, recipients);
  if (people.length < new Set(recipients).size) {
    throw new Error('A recipient is not a member of this company.');
  }

  const url = data.link === undefined ? undefined : webAddress(data.link);
  const rows = people.flatMap(({ membershipId, givenName }) => {
    const words = render(message, { company: from, firstName: givenName, data, url });
    return message.channels.map((channel) => ({
      membershipId,
      eventType,
      // With its type, so two kinds of message about one record do not count as the same event.
      eventKey: `${eventType}/${eventKey}`,
      link: data.link ?? null,
      channel,
      ...wordsFor(message, channel, words, from.name),
    }));
  });
  for (const notificationId of await addNotifications(tx, rows)) {
    await enqueue(tx, sendNotification, { companyId: from.id, notificationId });
  }
};

function wordsFor(
  { id }: MessageDefinition,
  channel: MessageDefinition['channels'][number],
  { email, sms }: RenderedMessage,
  companyName: string,
): Pick<NewNotification, 'title' | 'body' | 'emailParts'> {
  if (channel === 'email' && email) {
    return { title: email.subject, body: email.firstLine, emailParts: email.parts };
  }
  if (channel === 'sms' && sms) return { title: companyName, body: sms };
  throw new Error(`Message ${id} has no words for ${channel}.`);
}
