/**
 * When both founders are alerted (OPS-02). Every threshold is here, so a change is reviewed. The
 * names are those of docs/runbooks/alerts.md, which says what each alert means.
 */
export const thresholds = {
  /** Unexpected errors as a share of one API instance's answers. A quiet API needs `atLeast` too. */
  'error-rate': { overPercent: 5, atLeast: 10, minutes: 5 },
  /** One job name with more than `over` jobs waiting, for `minutes` without a break. */
  'jobs-waiting': { over: 100, minutes: 10 },
  /** Every job that runs out of tries. */
  'job-failed': { atLeast: 1 },
  /** One company's audit log with an entry that no longer fits its chain. */
  'audit-chain': { atLeast: 1 },
} as const;

export type AlertName = keyof typeof thresholds;
