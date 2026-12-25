/**
 * The colour tokens an email uses, as hex, because mail apps read neither variables nor OKLCH.
 * `tests/r0-22-email-colours.test.ts` compares them with the designer's files. That test is checked
 * before any package is built, so this file imports none.
 */
export const emailColours = {
  'color-surface-page': '#f5f5f6',
  'color-surface-raised': '#ffffff',
  'color-border-divider': '#d6d7d9',
  'color-text-primary': '#1d1e20',
  'color-text-secondary': '#616366',
  'color-link-default': '#1957d2',
  'color-button-primary-background-default': '#1957d2',
  'color-button-primary-text': '#ffffff',
};
