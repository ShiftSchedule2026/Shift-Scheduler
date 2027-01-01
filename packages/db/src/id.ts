import { createHash, randomUUID } from 'node:crypto';

let lastMs = 0;
let sequence = 0;

/**
 * A new UUID version 7. Ids sort by creation time, also within one millisecond in this
 * process: Node's own randomUUIDv7() is random inside a millisecond. The 12 bits after the
 * version count up (RFC 9562, section 6.2, method 1); the last 62 bits stay random.
 */
export function newId(): string {
  const now = Date.now();
  if (now > lastMs) {
    lastMs = now;
    sequence = 0;
  } else if (++sequence > 0xfff) {
    lastMs++;
    sequence = 0;
  }
  const time = lastMs.toString(16).padStart(12, '0');
  const count = sequence.toString(16).padStart(3, '0');
  return `${time.slice(0, 8)}-${time.slice(8)}-7${count}-${randomUUID().slice(19)}`;
}

/**
 * The same UUID (version 8) each time for the same parts, and another for any others. For a record
 * that must get the same id when its work is tried again.
 */
export function idFrom(...parts: string[]): string {
  const hex = createHash('sha256').update(parts.join()).digest('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-8${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}
