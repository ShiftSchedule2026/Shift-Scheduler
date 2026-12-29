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
  /**
   * Sign-ins with a wrong password, unknown address or wrong code on a new device, and those refused
   * for too many tries: more than `over` on the whole platform, or `forOneAddress` for one email
   * address (R0-09.AC12, R0-11.AC5).
   */
  'failed-sign-ins': { over: 20, forOneAddress: 10, minutes: 5 },
  /** One company's audit log with an entry that no longer fits its chain. */
  'audit-chain': { atLeast: 1 },
} as const;

export type AlertName = keyof typeof thresholds;
