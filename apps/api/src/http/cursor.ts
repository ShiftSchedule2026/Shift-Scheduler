import { createHash } from 'node:crypto';
import { idSchema } from '@app/contracts';
import { z } from 'zod';
import { messages } from '../resources/messages.js';
import { ApiProblem } from './problem.js';

/** Where a page of a list ended: the last record's sort value and its id. */
export interface CursorPosition<Key> {
  sortKey: Key;
  id: string;
}

/**
 * Catches a changed or cut cursor. It is not a signature: a cursor only says where to continue,
 * and the query it goes into is still limited to the caller's company and scope.
 */
function checksum(payload: string): string {
  return createHash('sha256').update(payload).digest('base64url').slice(0, 12);
}

/** The opaque `nextCursor` of a page. The sort key is any JSON value. */
export function encodeCursor(position: CursorPosition<unknown>): string {
  const payload = Buffer.from(JSON.stringify([position.sortKey, position.id])).toString(
    'base64url',
  );
  return `${payload}.${checksum(payload)}`;
}

/** Reads a caller's `cursor`. One this API did not make, or made for another sort, is a 400. */
export function decodeCursor<S extends z.ZodType>(
  cursor: string,
  sortKey: S,
): CursorPosition<z.output<S>> {
  const [payload = '', sum] = cursor.split('.', 2);
  if (cursor === `${payload}.${sum}` && sum === checksum(payload)) {
    try {
      const json: unknown = JSON.parse(Buffer.from(payload, 'base64url').toString());
      const [key, id] = z.tuple([sortKey, idSchema]).parse(json);
      return { sortKey: key, id };
    } catch {
      // Falls through: a made-up cursor with a correct checksum, or another list's.
    }
  }
  throw new ApiProblem('bad_request', {
    issues: [{ field: 'cursor', message: messages.validation.cursor }],
  });
}
