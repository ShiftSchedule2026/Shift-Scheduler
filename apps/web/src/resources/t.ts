import en from './en.json' with { type: 'json' };

export type MessageKey = keyof typeof en;

/**
 * Every user-facing word in the web app comes through here, from the resource file (CLAUDE.md
 * rule 8). `{name}` in a message takes the value with that name.
 */
export function t(key: MessageKey, values: Record<string, string> = {}): string {
  return en[key].replace(/\{(\w+)\}/g, (placeholder, name: string) => values[name] ?? placeholder);
}
