import { messages } from '../resources/messages.js';
import { defineMessage } from './define-message.js';

// Every message the product sends, word for word from docs/NOTIFICATIONS.md. The ticket that builds
// a feature adds its messages here, and their words to the resource file.

const { TEST: test } = messages.notifications;

// The emails around signing in. They belong to a person: sign-in.ts sends them with `accountEmail`.
for (const id of ['MSG-03', 'MSG-61', 'MSG-62', 'MSG-63'] as const) {
  defineMessage({ id, eventType: null, channels: ['email'], email: messages.notifications[id] });
}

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
