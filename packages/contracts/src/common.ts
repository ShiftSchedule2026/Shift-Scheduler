import { z } from 'zod';

// The building blocks every resource schema is made from (API-CONVENTIONS.md, Requests and
// responses).

/** A record's id. Never the readable code, which is for display only. */
export const idSchema = z.uuid();

/** A moment in UTC with a `Z`: `2027-03-28T00:30:00Z`. Local times and offsets are refused. */
export const instantSchema = z.iso.datetime();

/** A calendar day that exists: `2027-03-28`. */
export const daySchema = z.iso.date();

/** Money in whole minor units: `{ amountMinor: 1550, currency: 'EUR' }` is 15.50 euro. */
export const moneySchema = z.object({
  amountMinor: z.int(),
  currency: z.string().regex(/^[A-Z]{3}$/),
});
export type Money = z.infer<typeof moneySchema>;

/** The paging part of every list's query. A list adds its own filters with `.extend`. */
export const listQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(50),
  cursor: z.string().optional(),
});
export type ListQuery = z.infer<typeof listQuerySchema>;

/**
 * The response of every list. A field with no value is `null`, never missing or `""`, so a
 * record schema with an optional field is refused here, and an empty string when it is checked.
 */
export function listResponseSchema<Shape extends z.ZodRawShape>(record: z.ZodObject<Shape>) {
  for (const [field, schema] of Object.entries(record.shape)) {
    if ((schema as z.ZodType).safeParse(undefined).success) {
      throw new Error(`List field "${field}" may be missing. Make it nullable, not optional.`);
    }
  }
  const filled = record.superRefine((value, context) => {
    for (const [field, item] of Object.entries(value)) {
      if (item === '') {
        context.addIssue({ code: 'too_small', origin: 'string', minimum: 1, path: [field] });
      }
    }
  });
  return z.object({ data: z.array(filled), nextCursor: z.string().min(1).nullable() });
}
