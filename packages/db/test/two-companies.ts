import { randomUUID } from 'node:crypto';
import { companySettingsSchema } from '@app/contracts';
import {
  auditEvent,
  idempotencyKey,
  insertCompany,
  membership,
  messageLog,
  newId,
  notification,
  type WithCompany,
} from '../src/index.js';

const settings = companySettingsSchema.parse({ labels: {}, flags: {} });

export const harbourGuard = {
  id: newId(),
  name: 'Harbour Guard Security',
  country: 'IE',
  timeZone: 'Europe/Dublin',
  locale: 'en-IE',
  industryPreset: 'security',
  status: 'active',
  settings,
} as const;

export const meadowbrookCare = {
  id: newId(),
  name: 'Meadowbrook Care',
  country: 'GB',
  timeZone: 'Europe/London',
  locale: 'en-GB',
  industryPreset: 'care',
  status: 'active',
  settings,
} as const;

/** Chidi Okafor's login: he works for both companies. */
export const chidi = newId();

type NewMembership = typeof membership.$inferInsert;

/** A worker at Harbour Guard, unless `values` say otherwise. */
export const person = (values: Partial<NewMembership> = {}): NewMembership => ({
  companyId: harbourGuard.id,
  code: `K7QX3M-PE-${randomUUID()}`,
  status: 'active',
  accessRole: 'worker',
  givenName: 'Sean',
  familyName: 'Murphy',
  language: 'en',
  ...values,
});

/** An email from a company, or from none: one that belongs to a person. */
export const sentEmail = (companyId: string | null) => ({
  companyId,
  channel: 'email' as const,
  provider: 'resend',
  providerMessageId: randomUUID(),
  toAddress: 'chidi.okafor@example.com',
  status: 'sent' as const,
});

/** An audit entry of a background job, unless `values` say otherwise. */
export const auditEntry = (
  companyId: string,
  values: Partial<typeof auditEvent.$inferInsert> = {},
): typeof auditEvent.$inferInsert => ({
  companyId,
  actorKind: 'system',
  action: 'company.created',
  recordType: 'company',
  recordId: companyId,
  recordCode: 'K7QX3M',
  after: { name: 'Harbour Guard Security' },
  sensitiveFields: [],
  requestId: 'job_seed',
  ...values,
});

/** The stored answer to a call Chidi Okafor made in this company. */
export const storedAnswer = (companyId: string): typeof idempotencyKey.$inferInsert => ({
  companyId,
  personId: chidi,
  key: newId(),
  requestHash: '0'.repeat(64),
  status: 201,
  response: { id: newId() },
});

/** An email waiting to be sent to one of the company's people. */
export const queuedEmail = (companyId: string, membershipId: string) => ({
  companyId,
  membershipId,
  eventType: 'shift.assigned',
  eventKey: `shift.assigned/${randomUUID()}`,
  channel: 'email' as const,
  title: 'You have a new duty',
  body: 'You have a new duty at Docklands Main Gate.',
  emailParts: {
    fromName: 'Harbour Guard Security via Example',
    header: 'Harbour Guard Security',
    details: [],
    button: null,
    footer: [],
  },
});

/**
 * Harbour Guard and Meadowbrook, each with at least one row in every company table. A ticket
 * that adds a company table adds rows here: R0-07.AC1 fails until both companies have some.
 */
export async function createTwoCompanies(withCompany: WithCompany): Promise<void> {
  const [atHarbour, atMeadowbrook] = [newId(), newId()];
  const chidiOkafor = { personId: chidi, givenName: 'Chidi', familyName: 'Okafor' };
  await withCompany({ companyId: harbourGuard.id, personId: null }, async (tx) => {
    await insertCompany(tx, harbourGuard, () => 'K7QX3M');
    await tx.insert(membership).values([
      person({
        accessRole: 'owner',
        givenName: 'Niamh',
        familyName: 'Kelly',
        personId: newId(),
        email: 'niamh.kelly@example.com',
      }),
      person({ id: atHarbour, ...chidiOkafor }),
    ]);
    await tx.insert(messageLog).values(sentEmail(harbourGuard.id));
    await tx.insert(auditEvent).values(auditEntry(harbourGuard.id));
    await tx.insert(idempotencyKey).values(storedAnswer(harbourGuard.id));
    await tx.insert(notification).values(queuedEmail(harbourGuard.id, atHarbour));
  });
  await withCompany({ companyId: meadowbrookCare.id, personId: null }, async (tx) => {
    await insertCompany(tx, meadowbrookCare);
    await tx.insert(membership).values([
      person({
        companyId: meadowbrookCare.id,
        accessRole: 'owner',
        givenName: 'Margaret',
        familyName: 'Hughes',
        personId: newId(),
      }),
      person({ id: atMeadowbrook, companyId: meadowbrookCare.id, ...chidiOkafor }),
    ]);
    await tx.insert(messageLog).values(sentEmail(meadowbrookCare.id));
    await tx.insert(auditEvent).values(auditEntry(meadowbrookCare.id));
    await tx.insert(idempotencyKey).values(storedAnswer(meadowbrookCare.id));
    await tx.insert(notification).values(queuedEmail(meadowbrookCare.id, atMeadowbrook));
  });
}
