import type { IncomingHttpHeaders } from 'node:http';

/**
 * Redaction for structured logs (PRD 18.9 OPS-01, SEC-12, PRD 22). Request headers are logged
 * from an allow-list. Every logged field then passes two layers:
 * - by key: any value under a sensitive key is replaced, at any depth;
 * - by pattern: free text (error messages, stacks, paths) is scrubbed of
 *   emails, bearer tokens, IP addresses, phone numbers, coordinates and `key: value`
 *   pairs for sensitive keys, because thrown errors often quote the data they failed on.
 */

export const REDACTED = '[redacted]';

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

/** Keys whose values never reach a log, compared lower-case without `_` or `-`. */
const sensitiveKeys = new Set([
  'password',
  'code',
  'otp',
  'cookie',
  'setcookie',
  'authorization',
  'proxyauthorization',
  'email',
  'phone',
  'mobile',
  'latitude',
  'longitude',
  'lat',
  'lng',
  'lon',
  'coordinates',
  'location',
  'note',
  'notes',
  'reason',
]);

/** Key fragments that mark a key as sensitive wherever they appear in it. */
const sensitiveFragments = [
  'password',
  'token',
  'secret',
  'cookie',
  'apikey',
  'email',
  'phone',
  'latitude',
  'longitude',
  'absence',
  'timeoff',
];

function normalise(key: string): string {
  return key.toLowerCase().replace(/[-_]/g, '');
}

export function isSensitiveKey(key: string): boolean {
  const k = normalise(key);
  return sensitiveKeys.has(k) || sensitiveFragments.some((fragment) => k.includes(fragment));
}

const keyAlternatives = [
  'password',
  '[a-z_-]*token',
  '[a-z_-]*secret',
  'code',
  'otp',
  'cookie',
  'authorization',
  'email',
  'phone',
  'latitude',
  'longitude',
  'lat',
  'lng',
  'lon',
  'absence[a-z_-]*',
  'note',
  'notes',
  'reason',
].join('|');

const textPatterns: readonly (readonly [RegExp, string])[] = [
  // "password":"x", password=x, token: x …
  [
    new RegExp(
      `((["']?)\\b(?:${keyAlternatives})\\2\\s*[:=]\\s*)("(?:[^"\\\\]|\\\\.)*"|'[^']*'|[^\\s,;&}\\]]+)`,
      'gi',
    ),
    `$1${REDACTED}`,
  ],
  [/\b(Bearer|Basic)\s{1,10}[\w.~+/=-]{1,4096}/gi, `$1 ${REDACTED}`],
  // Quantifiers are bounded and matches start only at a boundary, so scrubbing stays linear.
  [/(?<![\w.+-])[\w.+-]{1,64}@[\w-]{1,63}\.[\w.-]{1,190}/g, REDACTED],
  // IPv4 addresses. 126.0.0.0 is a browser version: no caller's address ends in .0.0.0.
  [
    /(?<![a-z\d]|\d\.)(?!\d{1,3}(?:\.0){3}(?!\d))\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}(?!\.?\d)/gi,
    REDACTED,
  ],
  // Phone numbers: 9+ digits, optionally with + and separators, not part of an id
  // or a browser version such as 126.0.6478.127.
  [
    /(?<![\w-]|\d\.)(?!\d{1,3}\.0\.\d{1,4}\.\d{1,3}(?![\d.]))\+?\d[\d ().-]{7,24}\d(?![\w-])/g,
    REDACTED,
  ],
  // Coordinates: decimals with 4 or more places.
  [/(?<![\w.])-?\d{1,3}\.\d{4,}(?![\w.])/g, REDACTED],
];

/** Hides IPv6 addresses, with a port if one follows. Times such as 10:00:00 have too few colons. */
function scrubIpv6(text: string): string {
  return text.replace(/(?<!\w)[\da-f:.]{3,60}(?!\w)/gi, (run) => {
    const shortened = run.includes('::') && /[\da-f]/i.test(run);
    return shortened || run.split(':').length >= 8 ? REDACTED : run;
  });
}

export function scrubText(text: string): string {
  return textPatterns.reduce(
    (out, [pattern, replacement]) => out.replace(pattern, replacement),
    scrubIpv6(text),
  );
}

/** A copy of `value` that is safe to log. */
export function redact(value: unknown, depth = 0): unknown {
  if (typeof value === 'string') return scrubText(value);
  if (value === null || typeof value !== 'object') return value;
  if (depth > 8) return REDACTED;
  if (Array.isArray(value)) return value.map((item) => redact(item, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value)) {
    out[key] = isSensitiveKey(key) ? REDACTED : redact(item, depth + 1);
  }
  return out;
}
