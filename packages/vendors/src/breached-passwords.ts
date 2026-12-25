import { createHash } from 'node:crypto';

// Passwords that have leaked before, from Have I Been Pwned's range API (PRD 18.1, NFR-SEC-03).
// Only the first 5 characters of the password's SHA-1 leave the server, and every answer lists
// hundreds of hashes, so the service cannot tell which password was asked about.

/** Whether a password is in a known breach. Throws when the list cannot be read. */
export type IsBreachedPassword = (password: string) => Promise<boolean>;

interface Options {
  /** Only tests change these. */
  host?: string;
  waitMs?: number;
}

const sha1 = (text: string) => createHash('sha1').update(text).digest('hex').toUpperCase();

/** The live list. Its errors never name the password or any part of its hash. */
export function livePasswordCheck({
  host = 'https://api.pwnedpasswords.com',
  waitMs = 3_000,
}: Options = {}): IsBreachedPassword {
  return async (password) => {
    const hash = sha1(password);
    let lines: string[];
    try {
      const response = await fetch(`${host}/range/${hash.slice(0, 5)}`, {
        // Padding hides how long the real answer is. The padded lines have a count of 0.
        headers: { 'Add-Padding': 'true', 'User-Agent': 'password-check' },
        signal: AbortSignal.timeout(waitMs),
      });
      if (!response.ok) throw new Error(String(response.status));
      lines = (await response.text()).split('\n');
    } catch (error) {
      const why = error instanceof Error ? `${error.name} ${error.message}` : 'unknown';
      throw new Error(`The breached password list could not be read (${why.slice(0, 60)}).`, {
        cause: error,
      });
    }
    return lines.some((line) => {
      const [suffix, count] = line.trim().split(':');
      return suffix === hash.slice(5) && count !== '0';
    });
  };
}

/** For tests and local runs: knows one breached password, and never calls the network. */
export function createFakePasswordCheck(): IsBreachedPassword {
  return (password) => Promise.resolve(password === 'password1234');
}
