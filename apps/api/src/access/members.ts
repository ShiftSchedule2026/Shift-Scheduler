import type { findMember } from '@app/db';

/** An active membership. */
export type Member = NonNullable<Awaited<ReturnType<typeof findMember>>>;

export type FindMember = (asked: {
  companyId: string;
  personId: string;
}) => Promise<Member | undefined>;

/** The ids of the sites a manager looks after. */
export type SitesOf = (member: Member) => Promise<readonly string[]>;

/** So somebody deactivated, or given another role, is noticed within a minute (R0-15.AC7). */
const keptMs = 60_000;

/**
 * Keeps each membership found for at most 60 seconds, counted from before it was read. That
 * somebody is not a member is never kept, so joining a company works at once.
 */
export function cachedMembers(find: FindMember, now = () => performance.now()): FindMember {
  const kept = new Map<string, { member: Member; readAt: number }>();
  return async (asked) => {
    const readAt = now();
    // The oldest come first.
    for (const [key, one] of kept) {
      if (readAt - one.readAt < keptMs) break;
      kept.delete(key);
    }
    const key = `${asked.companyId} ${asked.personId}`;
    const known = kept.get(key);
    if (known && readAt - known.readAt < keptMs) return known.member;

    const member = await find(asked);
    kept.delete(key);
    if (member) kept.set(key, { member, readAt });
    return member;
  };
}
