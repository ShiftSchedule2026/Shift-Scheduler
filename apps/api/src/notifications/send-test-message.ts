import { labelPresets, Temporal } from '@app/contracts';
import { insertCompany, membership, nextRecordCode, newId, withCompany } from '@app/db';
import { notify } from './notify.js';

type Env = Readonly<Record<string, string | undefined>>;

/** A company for this check alone, kept between runs. */
const companyId = '00000000-0000-4000-8000-00000000c022';
const timeZone = 'Europe/Dublin';

/**
 * Sends the internal test message through the whole pipeline to one address, from staging: the exit
 * check of epic 0.6 (R0-22.AC10). Staging's worker must be on. How: docs/runbooks/environments.md.
 */
export async function sendTestMessage(env: Env, email: string | undefined): Promise<void> {
  if (env['RAILWAY_ENVIRONMENT_NAME'] !== 'staging') {
    throw new Error('This script runs on staging only.');
  }
  if (!email?.includes('@')) throw new Error('Give the address to send it to.');

  await withCompany({ companyId, personId: null }, async (tx) => {
    const everyone = await tx.select().from(membership);
    let to = everyone.find((one) => one.email?.toLowerCase() === email.toLowerCase())?.id;
    if (!to) {
      if (everyone.length === 0) {
        await insertCompany(tx, {
          id: companyId,
          name: 'Harbour Guard Security',
          country: 'IE',
          timeZone,
          locale: 'en-IE',
          industryPreset: 'security',
          status: 'trial',
          settings: { labels: labelPresets.security, flags: {} },
        });
      }
      to = newId();
      await tx.insert(membership).values({
        id: to,
        companyId,
        code: await nextRecordCode(tx, companyId, 'PE'),
        status: 'active',
        accessRole: 'admin',
        givenName: 'Aoife',
        familyName: 'Byrne',
        email,
        language: 'en',
      });
    }
    const start = Temporal.Now.instant();
    await notify(tx, {
      eventType: 'internal.test',
      eventKey: newId(),
      recipients: [to],
      data: {
        site: 'Docklands Main Gate',
        position: 'Door Supervisor',
        person: 'Sean Murphy',
        when: { start, end: start.add({ hours: 12 }) },
        date: start.toZonedDateTimeISO(timeZone).toPlainDate(),
        link: '/',
      },
    });
  });
}

if (import.meta.main) {
  await sendTestMessage(process.env, process.argv[2]);
  process.stdout.write('Queued. The worker sends it within a few seconds.\n');
}
