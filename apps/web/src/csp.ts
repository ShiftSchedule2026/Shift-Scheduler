import { apiUrl } from './api-url';

/**
 * The page's Content Security Policy (NFR-SEC-08). Scripts come from this app only: Next.js's own
 * inline ones carry the nonce, which is new on every request. R0-28 adds PostHog's hosts by name.
 * React and the toasts write style attributes and a style element, so styles can't be as strict.
 */
export function contentSecurityPolicy(nonce: string, development: boolean): string {
  return [
    "default-src 'self'",
    // Only `next dev` runs code from text.
    `script-src 'self' 'nonce-${nonce}'${development ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    `connect-src 'self' ${new URL(apiUrl).origin}`,
    "img-src 'self' data:",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}
