import { isDeepStrictEqual } from 'node:util';

type Fields = Readonly<Record<string, unknown>>;

/** Columns that say nothing the entry does not already say, or that change with every save. */
const bookkeeping = new Set(['id', 'companyId', 'createdAt', 'updatedAt', 'createdBy', 'version']);

const fieldsOf = (record: Fields) => Object.keys(record).filter((field) => !bookkeeping.has(field));

/** The value as `jsonb` keeps it, so a date is compared by its time and not as an object. */
const stored = (value: unknown): unknown => JSON.parse(JSON.stringify(value ?? null));

const pick = (record: Fields, fields: string[]) =>
  Object.fromEntries(fields.map((field) => [field, stored(record[field])]));

/**
 * The two sides of an audit entry: only the fields that differ, or every field when the record is
 * new or deleted. A nested value, such as a company's settings, is one field.
 */
export function changedFields(before: Fields | null, after: Fields | null) {
  if (!before || !after) {
    return {
      before: before && pick(before, fieldsOf(before)),
      after: after && pick(after, fieldsOf(after)),
    };
  }
  // A field on one side only would read as added or removed, when it was just not given.
  const oneSided = [
    ...fieldsOf(before).filter((field) => !(field in after)),
    ...fieldsOf(after).filter((field) => !(field in before)),
  ];
  if (oneSided.length > 0) {
    throw new Error(`An audit entry needs these fields before and after: ${oneSided.join(', ')}.`);
  }
  const changed = fieldsOf(after).filter(
    (field) => !isDeepStrictEqual(stored(before[field]), stored(after[field])),
  );
  return { before: pick(before, changed), after: pick(after, changed) };
}
