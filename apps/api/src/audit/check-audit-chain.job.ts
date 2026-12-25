import { idSchema } from '@app/contracts';
import { company, firstBrokenAuditEvent } from '@app/db';
import { raiseAlert } from '@app/vendors';
import { z } from 'zod';
import { defineJob } from '../jobs/define-job.js';

/** Checks that nobody changed or removed an entry of the company's audit log (SEC-11). */
export const checkAuditChain = defineJob({
  name: 'check-audit-chain',
  scope: 'company',
  payload: z.object({ companyId: idSchema }),
  key: () => 'all',
  retry: { limit: 5, delaySeconds: 60 },
  schedule: '0 3 * * *',
  run: async (_payload, tx) => {
    const broken = await firstBrokenAuditEvent(tx);
    if (!broken) return;
    // The policy leaves only the job's own company.
    const [found] = await tx.select({ code: company.code }).from(company);
    raiseAlert({
      alert: 'audit-chain',
      what: `The audit log of company ${found?.code} was changed: its first broken entry is ${broken}. The threshold is 1 broken entry.`,
    });
  },
});
