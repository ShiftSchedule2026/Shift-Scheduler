import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import manifest from '../package.json' with { type: 'json' };
import {
  daySchema,
  idSchema,
  instantSchema,
  listQuerySchema,
  listResponseSchema,
  moneySchema,
  problemCodes,
} from './index.js';

const accepts = (schema: z.ZodType, value: unknown) => schema.safeParse(value).success;

describe('R0-14 shared types', () => {
  it.each([
    ['2027-03-28T00:30:00Z', true],
    ['2027-03-28T00:30:00.123Z', true],
    ['2027-03-28T00:30:00', false],
    ['2027-03-28T00:30:00+01:00', false],
    ['2027-03-28T00:30:00+00:00', false],
    ['2027-02-29T00:30:00Z', false],
    ['2027-03-28', false],
  ])('R0-14.AC3 instant %s: accepted is %s', (value, accepted) => {
    expect(accepts(instantSchema, value)).toBe(accepted);
  });

  it.each([
    ['2027-03-28', true],
    ['2028-02-29', true],
    ['2027-02-29', false],
    ['2027-3-28', false],
    ['28-03-2027', false],
    ['2027-03-28T00:00:00Z', false],
  ])('R0-14.AC3 day %s: accepted is %s', (value, accepted) => {
    expect(accepts(daySchema, value)).toBe(accepted);
  });

  it.each([
    [{ amountMinor: 1550, currency: 'EUR' }, true],
    [{ amountMinor: -1550, currency: 'GBP' }, true],
    [{ amountMinor: 15.5, currency: 'EUR' }, false],
    [{ amountMinor: '1550', currency: 'EUR' }, false],
    [{ amountMinor: 1550, currency: 'EURO' }, false],
    [{ amountMinor: 1550, currency: 'E1R' }, false],
    [{ amountMinor: 1550 }, false],
  ])('R0-14.AC3 money %j: accepted is %s', (value, accepted) => {
    expect(accepts(moneySchema, value)).toBe(accepted);
  });

  it('R0-14.AC3 ids are UUIDs, not readable codes', () => {
    expect(accepts(idSchema, '0190a8c0-1111-7000-8000-000000000001')).toBe(true);
    expect(accepts(idSchema, 'K7QX3M-SH-000482')).toBe(false);
    expect(accepts(idSchema, 482)).toBe(false);
  });
});

describe('R0-14 lists', () => {
  const thingSchema = z.object({ id: idSchema, notes: z.string().nullable() });
  const thingsSchema = listResponseSchema(thingSchema);
  const id = '0190a8c0-1111-7000-8000-000000000001';

  it('R0-14.AC4 the envelope is data and nextCursor', () => {
    expect(accepts(thingsSchema, { data: [{ id, notes: 'x' }], nextCursor: 'abc' })).toBe(true);
    expect(accepts(thingsSchema, { data: [], nextCursor: null })).toBe(true);
    expect(accepts(thingsSchema, [{ id, notes: 'x' }])).toBe(false);
  });

  it('R0-14.AC4 limit defaults to 50 and is refused above 200', () => {
    expect(listQuerySchema.parse({})).toEqual({ limit: 50 });
    expect(listQuerySchema.parse({ limit: '200', cursor: 'abc' })).toEqual({
      limit: 200,
      cursor: 'abc',
    });
    for (const limit of ['201', '0', '-1', '1.5', 'many', '']) {
      expect(accepts(listQuerySchema, { limit }), `limit=${limit}`).toBe(false);
    }
  });

  it('R0-14.AC5 an empty field is null, never missing or an empty string', () => {
    const list = (thing: object) => ({ data: [thing], nextCursor: null });
    expect(accepts(thingsSchema, list({ id, notes: null }))).toBe(true);
    expect(accepts(thingsSchema, list({ id }))).toBe(false);

    const empty = thingsSchema.safeParse(list({ id, notes: '' }));
    expect(empty.error?.issues.map((issue) => issue.path)).toEqual([['data', 0, 'notes']]);
  });

  it('R0-14.AC5 nextCursor is null on the last page, never missing or an empty string', () => {
    expect(accepts(thingsSchema, { data: [] })).toBe(false);
    expect(accepts(thingsSchema, { data: [], nextCursor: '' })).toBe(false);
  });

  it('R0-14.AC5 a list refuses a record schema with a field that may be missing', () => {
    expect(() => listResponseSchema(z.object({ notes: z.string().optional() }))).toThrow(/notes/);
  });
});

describe('R0-14 contracts package', () => {
  it('R0-14.AC7 the error codes are exactly those in API-CONVENTIONS.md', () => {
    const conventions = readFileSync(
      new URL('../../../docs/API-CONVENTIONS.md', import.meta.url),
      'utf8',
    );
    const documented = [...conventions.matchAll(/^\| \d{3} \| `([a-z_]+)` \|/gm)].map(
      (match) => match[1],
    );
    expect(documented.length).toBeGreaterThan(0);
    expect([...problemCodes].sort()).toEqual(documented.sort());
  });

  it('R0-14.AC8 the only runtime dependencies are Zod and the Temporal polyfill', () => {
    expect(Object.keys(manifest.dependencies).sort()).toEqual(['temporal-polyfill', 'zod']);
    expect(manifest).not.toHaveProperty('peerDependencies');
    expect(manifest).not.toHaveProperty('optionalDependencies');
  });
});
