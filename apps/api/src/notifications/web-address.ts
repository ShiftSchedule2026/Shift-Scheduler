/** The whole address of a path in the web app: its first origin in WEB_ORIGINS. */
export function webAddress(path: string): string {
  // A second slash would make the rest another site's address.
  if (!/^\/(?![/\\])/.test(path))
    throw new Error('A link must be a path that starts with a slash.');
  const origin = process.env['WEB_ORIGINS']?.split(',')[0]?.trim();
  if (!origin) throw new Error('WEB_ORIGINS is not set, so a message cannot link to the web app.');
  return new URL(path, origin).href;
}
