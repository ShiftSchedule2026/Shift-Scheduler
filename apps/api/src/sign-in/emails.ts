import type { EmailMessage } from '@app/vendors/messages';
import { escaped } from '../messages/outbox-page.js';
import { messages } from '../resources/messages.js';

type Content = Pick<EmailMessage, 'fromName' | 'subject' | 'html' | 'text'>;

const { product, emails, email: everyEmail } = messages;

/** Fills `{name}` in a text of the resource file. */
const fill = (text: string, values: Record<string, string> = {}) =>
  text.replace(/\{(\w+)\}/g, (token, name: string) => ({ product, ...values })[name] ?? token);

const paragraph = (text: string) => `<p>${escaped(text)}</p>`;

/** The words of docs/NOTIFICATIONS.md, plainly set. R0-10 gives them the layout of the others. */
function page(subject: string, preview: string, body: string[]): string {
  return [
    '<!doctype html><html lang="en-GB"><head><meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light">',
    `<title>${escaped(subject)}</title></head>`,
    '<body style="font-family:sans-serif;font-size:16px;line-height:1.5;overflow-wrap:anywhere">',
    `<div style="display:none">${escaped(preview)}</div>`,
    ...body,
    '</body></html>',
  ].join('\n');
}

/** An email with a code to type in on the page that is already open. */
export function codeEmail(kind: 'signUpCode' | 'resetCode', code: string): Content {
  const words = emails[kind];
  const subject = fill(words.subject, { code });
  const firstLine = fill(words.firstLine, { code });
  const footer = `${fill(words.footer)} ${everyEmail.noReply}`;
  return {
    fromName: product,
    subject,
    html: page(subject, words.preview, [
      paragraph(firstLine),
      `<p style="font-size:32px;font-weight:600">${escaped(code)}</p>`,
      paragraph(words.safety),
      paragraph(footer),
    ]),
    text: [firstLine, code, words.safety, footer].join('\n\n'),
  };
}

/** For a sign-up with an address that already has a login (R0-09.AC3). */
export function registeredEmail(email: string, signInUrl: string): Content {
  const words = emails.registered;
  const subject = fill(words.subject);
  const what = fill(words.text, { email });
  const footer = `${fill(words.footer)} ${everyEmail.noReply}`;
  const link = (label: string) => `<a href="${escaped(signInUrl)}">${escaped(label)}</a>`;
  return {
    fromName: product,
    subject,
    html: page(subject, words.preview, [
      `<h1 style="font-size:20px">${escaped(words.title)}</h1>`,
      paragraph(what),
      paragraph(words.ifYou),
      `<p>${link(words.button)}</p>`,
      `<p>${escaped(everyEmail.linkLine)}<br>${link(signInUrl)}</p>`,
      paragraph(words.safety),
      paragraph(footer),
    ]),
    text: [words.title, what, `${words.ifYouPlain}\n${signInUrl}`, words.safety, footer].join(
      '\n\n',
    ),
  };
}
