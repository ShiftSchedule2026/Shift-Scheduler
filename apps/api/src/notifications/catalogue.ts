import { messages } from '../resources/messages.js';
import { defineMessage } from './define-message.js';

// Every message the product sends, word for word from docs/NOTIFICATIONS.md. The ticket that builds
// a feature adds its messages here, and their words to the resource file.

const { 'MSG-03': code, TEST: test } = messages.notifications;

/** The sign-in code. It belongs to a person, so R0-10 sends it with `accountEmail`. */
defineMessage({
  id: 'MSG-03',
  eventType: null,
  channels: ['email'],
  email: code,
});

/** For the exit check of epic 0.6 only: send-test-message.ts sends it on staging. */
export const testMessage = defineMessage({
  id: 'TEST',
  eventType: 'internal.test',
  channels: ['email'],
  push: { title: '{company_short}', body: test.push },
  email: {
    subject: test.subject,
    details: ['site', 'position', 'when', 'person'],
    button: test.button,
    footer: test.footer,
  },
});
