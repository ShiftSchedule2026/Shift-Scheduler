import type { SavedVersion } from '@app/db';
import { ApiProblem } from '../http/problem.js';

/**
 * The record `saveVersion` saved. Answers `409 version_conflict` when somebody else changed it
 * first, and `404` when it is not there.
 *
 * `toResponse` turns the row into what the endpoint returns, so a conflict shows the caller no other
 * column. Somebody may have moved the record out of the caller's sites: then it throws `not_found`.
 */
export function savedOrConflict<Row>(
  result: SavedVersion<Row> | undefined,
  toResponse: (row: Row) => Record<string, unknown>,
): Row {
  if (!result) throw new ApiProblem('not_found');
  if (!result.saved) {
    throw new ApiProblem('version_conflict', { current: toResponse(result.record) });
  }
  return result.record;
}
