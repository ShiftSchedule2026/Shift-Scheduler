import { apiUrl } from './api-url';

// PostHog in the EU: where it takes events, and where it keeps its scripts and settings.
const analytics = 'https://eu.i.posthog.com';
const analyticsAssets = 'https://eu-assets.i.posthog.com';

/**
 * The page's Content Security Policy (NFR-SEC-08). Scripts come from this app and PostHog
 * only: Next.js's own inline ones carry the nonce, which is new on every request.
 * React and the toasts write style attributes and a style element, so styles can't be as strict.
 */
export function contentSecurityPolicy(nonce: string, development: boolean): string {
  return [
    "default-src 'self'",
    // Only `next dev` runs code from text.
    `script-src 'self' 'nonce-${nonce}' ${analyticsAssets}${development ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    `connect-src 'self' ${new URL(apiUrl).origin} ${analytics} ${analyticsAssets}`,
    "img-src 'self' data:",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}
