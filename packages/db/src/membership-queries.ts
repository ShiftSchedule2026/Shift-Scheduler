import { and, eq } from 'drizzle-orm';
import { company } from './company.js';
import { withCompany, withPerson } from './company-context.js';
import { membership } from './membership.js';

/** A person's active memberships, in one company or in all. No company need be set to read them. */
const activeMemberships = (personId: string, companyId?: string) =>
  withPerson({ personId }, (tx) =>
    tx
      .select({
        companyId: membership.companyId,
        membershipId: membership.id,
        accessRole: membership.accessRole,
        clientId: membership.clientId,
        givenName: membership.givenName,
        familyName: membership.familyName,
      })
      .from(membership)
      .where(
        and(
          eq(membership.personId, personId),
          eq(membership.status, 'active'),
          companyId === undefined ? undefined : eq(membership.companyId, companyId),
        ),
      ),
  );

/** A company's name and code. Its row can only be read with that company set, so one at a time. */
async function nameAndCode(companyId: string, personId: string) {
  const [found] = await withCompany({ companyId, personId }, (tx) =>
    tx.select({ name: company.name, code: company.code }).from(company),
  );
  if (!found) throw new Error('A membership has no company.');
  return found;
}

/** Someone's active membership of this company, with the company's code, or undefined. */
export async function findMember(asked: { companyId: string; personId: string }) {
  const { personId } = asked;
  const [found] = await activeMemberships(personId, asked.companyId);
  if (!found) return undefined;
  const { companyId, membershipId, accessRole, clientId } = found;
  const { code } = await nameAndCode(companyId, personId);
  return { companyId, personId, membershipId, companyCode: code, accessRole, clientId };
}

/** The companies this person can open, by name. */
export async function listMyMemberships(personId: string) {
  const mine = [];
  for (const found of await activeMemberships(personId)) {
    const { companyId, accessRole, givenName, familyName } = found;
    const { name, code } = await nameAndCode(companyId, personId);
    mine.push({
      companyId,
      companyName: name,
      companyCode: code,
      accessRole,
      givenName,
      familyName,
    });
  }
  return mine.sort((a, b) => a.companyName.localeCompare(b.companyName));
}
