import { subscribe } from 'node:diagnostics_channel';
import { afterEach } from 'vitest';
import { RESPONSE_MISMATCH, type ResponseMismatch } from './http/response-check.js';

const mismatches: ResponseMismatch[] = [];
subscribe(RESPONSE_MISMATCH, (mismatch) => mismatches.push(mismatch as ResponseMismatch));

/** Throws if a response sent since the last call did not match its schema. */
export function failOnMismatch(): void {
  const found = mismatches.splice(0);
  if (found.length === 0) return;
  const lines = found.flatMap(({ route, issues }) =>
    issues.map(({ field, message }) => `${route}: ${field}: ${message}`),
  );
  throw new Error(`A response does not match its schema.\n${lines.join('\n')}`);
}

afterEach(failOnMismatch);
