interface Limit {
  /** Calls allowed in each window. */
  hits: number;
  /** Length of the window. */
  seconds: number;
}

const minute = 60;
const hour = 60 * minute;
const day = 24 * hour;

/**
 * Every rate-limit class, for one person when signed in and one IP address otherwise. An
 * endpoint names its class with `@RateLimit('auth')`; without one it is `default`.
 */
export const rateLimits = {
  /** R0-09.AC4. */
  auth: { hits: 20, seconds: minute },
  /** Emailed codes for one email address, whether or not it has a login, and for one IP address (R0-10.AC4). */
  codes: { hits: 3, seconds: 15 * minute },
  'codes-day': { hits: 10, seconds: day },
  'codes-ip': { hits: 20, seconds: hour },
  sms: { hits: 30, seconds: hour },
  /** Enough for an owner to invite a 200-person company in one go. */
  invite: { hits: 300, seconds: hour },
  export: { hits: 20, seconds: hour },
  claim: { hits: 20, seconds: minute },
  default: { hits: 300, seconds: minute },
} satisfies Record<string, Limit>;

export type RateLimitClass = keyof typeof rateLimits;
