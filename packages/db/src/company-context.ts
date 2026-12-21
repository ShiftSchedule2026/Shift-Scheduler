import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

/** An open transaction, given to the work done inside `withCompany` or `withPerson`. */
export type Transaction = Parameters<Parameters<NodePgDatabase['transaction']>[0]>[0];

export interface CompanyContext {
  /** Need not exist yet: to create a company, pass its new id, then call `insertCompany`. */
  companyId: string;
  /** Whoever is signed in; null in a background job, so a request cannot leave it out unnoticed. */
  personId: string | null;
}

export interface PersonContext {
  personId: string;
}

/**
 * Signature of `withCompany`: runs `fn` in one transaction that reaches only `companyId`'s
 * rows. It commits when `fn` resolves, and undoes every write when `fn` throws.
 *
 * It trusts `ctx`: the caller has already checked that the person belongs to the company.
 * Refuses an id that is not a UUID.
 *
 * Inside another `withCompany` for the same company and person it joins that transaction, so
 * both commit or neither does. Any other nesting, `withPerson` included, is refused.
 */
export type WithCompany = <T>(
  ctx: CompanyContext,
  fn: (tx: Transaction) => Promise<T>,
) => Promise<T>;

/**
 * Signature of `withPerson`: as `withCompany`, but with no company set, for the few calls made
 * before one is chosen. `fn` can read the person's own memberships and no other company data.
 */
export type WithPerson = <T>(ctx: PersonContext, fn: (tx: Transaction) => Promise<T>) => Promise<T>;
