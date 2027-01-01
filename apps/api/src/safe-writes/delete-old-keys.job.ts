import { idSchema } from '@app/contracts';
import { deleteOldAnswers } from '@app/db';
import { z } from 'zod';
import { defineJob } from '../jobs/define-job.js';

/** Deletes the company's idempotency keys, and the answers stored with them, after 24 hours. */
export const deleteOldKeys = defineJob({
  name: 'delete-old-idempotency-keys',
  scope: 'company',
  payload: z.object({ companyId: idSchema }),
  key: () => 'all',
  retry: { limit: 5, delaySeconds: 60 },
  schedule: '30 3 * * *',
  run: (_payload, tx) => deleteOldAnswers(tx),
});
