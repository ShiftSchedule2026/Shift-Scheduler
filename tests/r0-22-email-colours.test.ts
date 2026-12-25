import { expect, it } from 'vitest';
import { emailColours } from '../apps/api/src/notifications/email-colours.js';
import { type Colour, hex, loadTokens } from '../packages/ui/scripts/tokens.js';

it('R0-22.AC8 the colours of an email are the design tokens', () => {
  const tokens = loadTokens();
  const wanted = Object.keys(emailColours).map((name) => {
    const token = tokens.get(name);
    if (token?.type !== 'color') throw new Error(`${name} is not a colour token`);
    return [name, hex(token.value as Colour)];
  });
  expect(emailColours).toEqual(Object.fromEntries(wanted));
});
