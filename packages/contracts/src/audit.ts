/** Who made a change. The database check is made from this list, so a change here needs a migration. */
export const auditActorKinds = ['person', 'system', 'support_session'] as const;

/**
 * Every record type the audit log knows, by table name, with its sensitive fields. Those are stored
 * like the rest, but listed on the entry, so the audit screen can hide them from people without the
 * matching grant. A ticket that adds a business table adds it here.
 */
export const auditedRecords = {
  company: { sensitive: [] },
  membership: { sensitive: ['email', 'phone'] },
} as const satisfies Record<string, { sensitive: readonly string[] }>;

export type AuditRecordType = keyof typeof auditedRecords;
