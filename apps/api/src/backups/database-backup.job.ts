import { deployment } from '@app/vendors';
import { deleteOldBackups, storeBackup } from '@app/vendors/backups';
import { z } from 'zod';
import { backupEnvSchema, readEnv } from '../env.js';
import { defineJob } from '../jobs/define-job.js';
import { JsonLogger } from '../logging/logger.js';
import { postgresTool } from './postgres-tool.js';

const logger = new JsonLogger(undefined, 'worker');

/**
 * Stores an encrypted copy of the whole database away from Neon every hour, then deletes those no longer
 * kept (NFR-REL-02, NFR-REL-03). Getting one back: docs/runbooks/restore.md.
 */
export const databaseBackup = defineJob({
  name: 'database-backup',
  scope: 'platform',
  payload: z.object({}),
  key: () => 'all',
  // Done before the next hour, whose backup makes up for one that failed.
  retry: { limit: 2, delaySeconds: 300 },
  schedule: '0 * * * *',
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

// For one that was missed, or a first try: docs/runbooks/restore.md.
if (import.meta.main) await databaseBackup.run({});
