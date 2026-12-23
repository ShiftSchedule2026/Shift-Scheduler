import type { IncomingHttpHeaders } from 'node:http';

// Error reports use the same redaction (R0-25), so it lives in the shared package.
export { REDACTED, redact, scrubText } from '@app/contracts';

/** The only request headers a log may hold: a proxy can add one nobody thought to hide. */
const loggedHeaders = ['user-agent', 'origin', 'content-type', 'content-length'] as const;

export function headersToLog(headers: IncomingHttpHeaders): Record<string, string> {
  return Object.fromEntries(
    loggedHeaders.flatMap((name) => {
      const value = headers[name];
      return value === undefined ? [] : [[name, value]];
    }),
  );
}
