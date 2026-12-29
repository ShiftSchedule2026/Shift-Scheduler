import type { EmailMessage } from '@app/vendors/messages';
import './catalogue.js';
import { definedMessages } from './define-message.js';
import { layoutEmail } from './email-layout.js';
import { render } from './render.js';

export interface AccountEmailValues {
  code?: string;
  /** The address of the login, which MSG-63 names. */
  email?: string;
  /** The whole address its link opens. It holds no token. */
  url?: string;
}

/**
 * The email of a message that belongs to a person rather than a company, such as MSG-03. The caller
 * adds `to` and `key` and gives it to `sendEmail` inside `withPerson`. It never goes through
 * `notify`, so the code is in the email and nowhere else.
 */
export function accountEmail(
  id: string,
  { code, email: address, url }: AccountEmailValues,
): Pick<EmailMessage, 'fromName' | 'subject' | 'html' | 'text'> {
  const message = definedMessages.get(id);
  if (!message) throw new Error(`Message ${id} is not in the catalogue.`);
  if (message.eventType !== null) throw new Error(`Message ${id} belongs to a company.`);
  const { email } = render(message, { company: null, data: {}, code, email: address, url });
  if (!email) throw new Error(`Message ${id} has no email.`);
  const { subject, parts } = email;
  return { fromName: parts.fromName, subject, ...layoutEmail({ ...email, url: url ?? null }) };
}
