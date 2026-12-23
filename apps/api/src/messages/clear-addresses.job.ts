import { clearOldAddresses } from '@app/db';
import { z } from 'zod';
import { defineJob } from '../jobs/define-job.js';

/** Clears the address of each message in `message_log` after 90 days (docs/SCHEMA.md). */
export const clearAddresses = defineJob({
  name: 'clear-message-addresses',
  scope: 'platform',
  payload: z.object({}),
  key: () => 'all',
  retry: { limit: 5, delaySeconds: 60 },
  schedule: '30 2 * * *',
  run: async () => {
    await clearOldAddresses();
  },
});
