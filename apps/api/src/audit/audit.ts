import { type AuditRecordType, auditedRecords } from '@app/contracts';
import { addAuditEvent, type Transaction } from '@app/db';
import { logContext } from '../logging/logger.js';
import { changedFields } from './changed-fields.js';

export interface AuditChange {
  /** The record and what happened to it: `membership.updated`, `shift.published`. */
  action: `${string}.${string}`;
  recordType: AuditRecordType;
  recordId: string;
  /** Its readable code or, when it has none, that of the record it belongs to. */
  recordCode: string;
  /** The record as it was, or some of its fields. Null when it is new. */
  before: Readonly<Record<string, unknown>> | null;
  /** The record as it is now, or the same fields. Null when it was deleted. */
  after: Readonly<Record<string, unknown>> | null;
}

export interface Audit {
  /**
   * Writes one audit entry in the caller's `withCompany` transaction, so the change and its entry
   * commit together or not at all. Give whole records: only the fields that differ are stored.
   *
   * Who did it, when, and in which request or job come from the server, so there is no parameter
   * for them. Call it last in the transaction: until that ends, every other change in the company
   * waits here.
   */
  record: (tx: Transaction, change: AuditChange) => Promise<void>;
}

export const audit: Audit = {
  record: async (tx, { action, recordType, recordId, recordCode, ...change }) => {
    const requestId = logContext.getStore()?.requestId;
    if (!requestId) throw new Error('audit.record must run inside an API request or job.');
    const { before, after } = changedFields(change.before, change.after);
    const sensitive: readonly string[] = auditedRecords[recordType].sensitive;
    await addAuditEvent(tx, {
      action,
      recordType,
      recordId,
      recordCode,
      before,
      after,
      sensitiveFields: Object.keys({ ...before, ...after }).filter((field) =>
        sensitive.includes(field),
      ),
      requestId,
    });
  },
};
