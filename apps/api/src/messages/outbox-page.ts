import { createServer, type Server } from 'node:http';
import { fakeMessages } from '@app/vendors/messages';

/** Text as it goes into HTML, between tags or in a double-quoted attribute. */
export const escaped = (text: string) =>
  text.replace(/[&<>"]/g, (character) => `&#${character.charCodeAt(0)};`);

/** What the fake wrappers kept, newest first. */
export function outboxPage(): string {
  const emails = fakeMessages.emails.map(({ at, to, fromName, subject, text, html }) => ({
    at,
    html: `<h2>Email: ${escaped(subject)}</h2>
      <p>From ${escaped(fromName)} to ${escaped(to)}</p>
      <iframe sandbox srcdoc="${escaped(html)}" width="640" height="400"></iframe>
      <pre>${escaped(text)}</pre>`,
  }));
  const sms = fakeMessages.sms.map(({ at, to, text }) => ({
    at,
    html: `<h2>SMS to ${escaped(to)}</h2><pre>${escaped(text)}</pre>`,
  }));
  const all = [...emails, ...sms].sort((a, b) => b.at.getTime() - a.at.getTime());
  const items = all.map(({ at, html }) => `<article>${html}<p>${at.toISOString()}</p></article>`);
  return `<!doctype html><html lang="en"><meta charset="utf-8"><title>Outbox</title>
    <h1>Outbox: ${all.length} not really sent</h1>${items.join('<hr>')}</html>`;
}

/**
 * For local runs: a page with every message this process sent since it started. Only this machine
 * can open it, because it shows sign-in codes.
 */
export function serveOutbox(port: number): Server {
  return createServer((_request, response) => {
    response.setHeader('Content-Type', 'text/html; charset=utf-8').end(outboxPage());
  }).listen(port, '127.0.0.1');
}
