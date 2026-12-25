import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { icons } from './icons.js';

const require = createRequire(import.meta.url);
const drawing = (file: string) =>
  readFileSync(require.resolve(`@material-symbols/svg-400/rounded/${file}.svg`), 'utf8');

describe('R0-29 icons of the menu', () => {
  it('R0-29.AC4 an icon that can be current looks different outlined and filled', () => {
    const selectable = Object.entries<{ regular: string; filled?: string }>(icons).flatMap(
      ([name, icon]) => (icon.filled ? [{ name, regular: icon.regular, filled: icon.filled }] : []),
    );
    expect(selectable.map(({ name }) => name)).toEqual([
      'badge',
      'calendar_month',
      'group',
      'inbox',
      'location_on',
      'settings',
    ]);
    expect(selectable.filter(({ regular, filled }) => regular === filled)).toEqual([]);
    // The check would have caught the icon decision 89 replaced: its two files are the same.
    expect(drawing('apartment')).toBe(drawing('apartment-fill'));
  });
});
