import type { idSchema } from '@app/contracts';
import type { Transaction } from '@app/db';
import type { z } from 'zod';

export interface Retry {
  /** Tries after the first one. When all have failed, the job is marked failed. */
  limit: number;
  /** Wait before the first retry. Each later wait is about twice as long. */
  delaySeconds: number;
}

interface JobBase<Payload extends z.ZodObject> {
  /** Unique, and kept once released: jobs already queued are found by it. */
  name: string;
  /**
   * Stored as JSON and checked twice: when queued and before it runs. Ids only, no personal data
   * (R0-20.AC7).
   */
  payload: Payload;
  /**
   * Names this piece of work. While a job waits to start, queuing its key again adds nothing.
   * Include whatever makes the work different, such as the record's version. A company job's key
   * is compared only within its company.
   */
  key: (payload: z.output<Payload>) => string;
  retry: Retry;
  /**
   * A cron expression in UTC. A company job then runs once for each active company with
   * `{ companyId }` as its payload, a platform job once with `{}`, so the schema must accept that.
   */
  schedule?: string;
}

/** What a company job's functions get: `tx` reaches only that company's rows, with no person. */
type InCompany<Payload extends z.ZodObject> = (
  payload: z.output<Payload>,
  tx: Transaction,
) => Promise<void>;

/** What every company job's payload holds; it may add more fields. */
export type CompanyPayload = z.ZodObject<{ companyId: typeof idSchema }>;

export interface CompanyJob<Payload extends CompanyPayload> extends JobBase<Payload> {
  scope: 'company';
  /**
   * Runs inside `withCompany` for the payload's company, with no person: `tx` reaches only that
   * company's rows, and a throw undoes them and counts as a failed try. It can run again after a
   * crash, so anything done outside `tx` must be safe to repeat.
   */
  run: InCompany<Payload>;
  /**
   * Runs once the last try has failed, in a transaction of its own, so a record can say so. Not when
   * the worker itself died on that try.
   */
  onLastFailure?: InCompany<Payload>;
}

/** For work that belongs to no single company, such as the nightly backup. */
export interface PlatformJob<Payload extends z.ZodObject> extends JobBase<Payload> {
  scope: 'platform';
  /** Gets no transaction. It can run again after a crash, so it must be safe to repeat. */
  run: (payload: z.output<Payload>) => Promise<void>;
}

/** Signature of `defineJob`: registers a job, so the worker runs it and `enqueue` accepts it. */
export interface DefineJob {
  <Payload extends CompanyPayload>(job: CompanyJob<Payload>): CompanyJob<Payload>;
  <Payload extends z.ZodObject>(job: PlatformJob<Payload>): PlatformJob<Payload>;
}

/**
 * Signature of `enqueue`: writes the job in the caller's open transaction, so it runs only if
 * that transaction commits. Throws, and writes nothing, when the payload does not fit the job's
 * schema.
 */
export type Enqueue = <Payload extends z.ZodObject>(
  tx: Transaction,
  job: JobBase<Payload>,
  payload: z.input<Payload>,
) => Promise<void>;
