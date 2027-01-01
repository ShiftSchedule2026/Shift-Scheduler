import { deployment } from '@app/vendors';
import { deleteOldBackups, storeBackup } from '@app/vendors/backups';
import { z } from 'zod';
import { backupEnvSchema, readEnv } from '../env.js';
import { defineJob } from '../jobs/define-job.js';
import { JsonLogger } from '../logging/logger.js';
import { postgresTool } from './postgres-tool.js';

const logger = new JsonLogger(undefined, 'worker');

/**
 * Stores an encrypted copy of the whole database away from Neon, then deletes those over 35 days old
 * (NFR-REL-03). Getting one back: docs/runbooks/restore.md.
 */
export const nightlyBackup = defineJob({
  name: 'nightly-backup',
  scope: 'platform',
  payload: z.object({}),
  key: () => 'all',
  // Waits of 10 minutes up to 80: R2 or Neon may be down for an hour or two.
  retry: { limit: 4, delaySeconds: 600 },
  schedule: '0 2 * * *',
  run: async () => {
    if (deployment(process.env).environment === 'local') {
      logger.info('Backup skipped: not on a host');
      return;
    }
    const { BACKUP_DATABASE_URL } = readEnv(backupEnvSchema, process.env);
    const start = new Date();
    // The custom format is compressed, and pg_restore can restore parts of it.
    const dump = postgresTool('pg_dump', BACKUP_DATABASE_URL, ['--format=custom']);
    const { name, bytes } = await storeBackup(dump.output(), start);
    const seconds = Math.round((Date.now() - start.getTime()) / 1000);
    // Only now: while backups fail, the old ones are all there is.
    const deleted = await deleteOldBackups(start);
    logger.info('Backup stored', { object: name, bytes, seconds, deleted: deleted.length });
  },
});

// For a night that was missed, or a first try: docs/runbooks/restore.md.
if (import.meta.main) await nightlyBackup.run({});
