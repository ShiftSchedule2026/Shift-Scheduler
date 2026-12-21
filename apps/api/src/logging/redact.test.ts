import { describe, expect, it } from 'vitest';
import { REDACTED, scrubText } from './redact.js';

describe('R0-13 log redaction', () => {
  it.each([
    ['caller 10.1.2.3 refused', `caller ${REDACTED} refused`],
    ['connect ECONNREFUSED 203.0.113.7:5432', `connect ECONNREFUSED ${REDACTED}:5432`],
    ['It was 10.1.2.3.', `It was ${REDACTED}.`],
    ['GET /v1/callers/10.1.2.3', `GET /v1/callers/${REDACTED}`],
    ['params: export,ip:10.1.2.3,1', `params: export,ip:${REDACTED},1`],
    ['params: export,ip:2001:db8:0:7::/64,1', `params: export,ip:${REDACTED}/64,1`],
    ['for="[2001:DB8::7]:4711"', `for="[${REDACTED}]:4711"`],
    ['from ::ffff:10.1.2.3 today', `from ${REDACTED} today`],
    ['from fe80::1%en0', `from ${REDACTED}%en0`],
    ['connect ::1:5432', `connect ${REDACTED}`],
    ['connect 2001:0db8:85a3:1234:5678:8a2e:0370:7334:5432 failed', `connect ${REDACTED} failed`],
  ])('R0-13.AC5 hides the IP address in "%s"', (text, expected) => {
    expect(scrubText(text)).toBe(expected);
  });

  it.each([
    'at 10:00:00 and 2026-12-21T10:00:00.000Z, 2026-03-29T01:30:00+01:00',
    'Node 26.15.1, pnpm 12.30.1, zod ^4.6.7',
    'Chrome/126.0.0.0 Safari/537.36, Chrome/126.0.6478.127',
    'id 0190a8c0-1111-7000-8000-000000000001',
    'select $1::date, id::text, now()::date from shift',
    'at save (/srv/app/dist/db/client.js:42:10) std::add',
  ])('R0-13.AC5 leaves "%s" as it is', (text) => {
    expect(scrubText(text)).toBe(text);
  });

  it('R0-13.AC5 scrubs a long hostile text in linear time', () => {
    const started = performance.now();
    for (const piece of ['1.', 'a:', '::', '1:1.', '1.1.1.', 'f']) {
      scrubText(piece.repeat(200_000 / piece.length));
    }
    expect(performance.now() - started).toBeLessThan(2000);
  });
});
