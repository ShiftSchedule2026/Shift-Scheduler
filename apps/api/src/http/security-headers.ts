import type { IncomingMessage, ServerResponse } from 'node:http';

/** Headers on every response (PRD 18.1). The API serves JSON, so the CSP allows nothing. */
const headers: Readonly<Record<string, string>> = {
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy':
    "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  'X-Frame-Options': 'DENY',
  'Cross-Origin-Opener-Policy': 'same-origin',
};

export function securityHeaders(
  _req: IncomingMessage,
  res: ServerResponse,
  next: () => void,
): void {
  for (const [name, value] of Object.entries(headers)) res.setHeader(name, value);
  next();
}
