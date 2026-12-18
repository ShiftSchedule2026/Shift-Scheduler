/**
 * Redaction for structured logs (PRD 18.9 OPS-01, SEC-12). Two layers:
 * - by key: any value under a sensitive key is replaced, at any depth;
 * - by pattern: free text (error messages, stacks, paths) is scrubbed of
 *   emails, bearer tokens, phone numbers, coordinates and `key: value` pairs
 *   for sensitive keys, because thrown errors often quote the data they failed on.
 */

export const REDACTED = '[redacted]';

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
  // Phone numbers: 9+ digits, optionally with + and separators, not part of an id.
  [/(?<![\w-])\+?\d[\d ().-]{7,24}\d(?![\w-])/g, REDACTED],
  // Coordinates: decimals with 4 or more places.
  [/(?<![\w.])-?\d{1,3}\.\d{4,}(?![\w.])/g, REDACTED],
];

export function scrubText(text: string): string {
  return textPatterns.reduce(
    (out, [pattern, replacement]) => out.replace(pattern, replacement),
    text,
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
