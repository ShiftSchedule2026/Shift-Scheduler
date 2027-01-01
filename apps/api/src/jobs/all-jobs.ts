// The worker runs the jobs of every file imported here. A ticket that defines a job adds its file.
import '../audit/check-audit-chain.job.js';
import '../backups/database-backup.job.js';
import '../messages/clear-addresses.job.js';
import '../notifications/send-notification.job.js';
