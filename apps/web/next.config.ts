import type { NextConfig } from 'next';

// The same as the API's (apps/api/src/http/security-headers.ts). The Content Security Policy
// changes with every request, so proxy.ts sets it.
const headers = {
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'Cross-Origin-Opener-Policy': 'same-origin',
};

const nextConfig: NextConfig = {
  poweredByHeader: false,
  headers: () =>
    Promise.resolve([
      {
        source: '/:path*',
        headers: Object.entries(headers).map(([key, value]) => ({ key, value })),
      },
    ]),
};

export default nextConfig;
