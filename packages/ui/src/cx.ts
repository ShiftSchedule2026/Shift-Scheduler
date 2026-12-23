/** Joins class names. Every class a component uses goes through here, so a test can check each one. */
export function cx(...names: (string | false | undefined)[]): string {
  return names.filter(Boolean).join(' ');
}
