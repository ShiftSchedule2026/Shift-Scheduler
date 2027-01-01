// Railway's settings for staging. Apply a change with `railway config apply`: Railway does not read
// this file by itself. What it cannot hold is in docs/runbooks/environments.md.
import { defineRailway, github, project, service } from 'railway/iac';

const repository = 'ShiftSchedule2026/Shift-Scheduler';
// Wait for CI, so that nothing deploys before its checks and its migration have passed. Without it
// here, `railway config apply` turns that off (R0-03.AC2).
const source = github(repository, { branch: 'main', checkSuites: true });
const amsterdam = 'europe-west4-drams3a';

export default defineRailway(({ environment }) => {
  if (environment !== 'staging') throw new Error('This file describes staging only.');

  const api = service('api', {
    source,
    build: { builder: 'DOCKERFILE', dockerfilePath: 'apps/api/Dockerfile' },
    // Not /health/ready: Railway goes on asking after the deploy, and restarts what fails. That would
    // keep Neon awake, and restart a working API whenever the database is down (R0-27).
    healthcheck: '/health',
    healthcheckTimeout: 120,
    replicas: { [amsterdam]: 2 },
    // The old version serves 10 seconds longer, then has 30 to finish the calls in progress.
    deploy: { overlapSeconds: 10, drainingSeconds: 30 },
    env: {
      PORT: '8080',
      WEB_ORIGINS: 'https://${{web.RAILWAY_PUBLIC_DOMAIN}}',
      CLIENT_IP_HEADER: 'x-real-ip',
    },
  });

  // Runs the background jobs (R0-20) and serves nothing, so it has no health check. It is off unless
  // jobs are being tested: see docs/runbooks/environments.md, The worker.
  const worker = service('worker', {
    // Deployed by hand only, so it waits for nothing.
    source: github(repository, { branch: 'main' }),
    build: { builder: 'DOCKERFILE', dockerfilePath: 'apps/api/Dockerfile' },
    startCommand: 'node dist/worker.js',
    replicas: { [amsterdam]: 1 },
    // Longer than the 25 seconds the worker waits for its jobs.
    deploy: { drainingSeconds: 30 },
    // Where the links in its messages go (R0-22).
    env: { WEB_ORIGINS: 'https://${{web.RAILWAY_PUBLIC_DOMAIN}}' },
  });

  const web = service('web', {
    source,
    build: { builder: 'DOCKERFILE', dockerfilePath: 'apps/web/Dockerfile' },
    healthcheck: '/',
    healthcheckTimeout: 120,
    replicas: { [amsterdam]: 1 },
    deploy: { overlapSeconds: 10, drainingSeconds: 30 },
    env: {
      PORT: '8080',
      NEXT_PUBLIC_API_URL: 'https://${{api.RAILWAY_PUBLIC_DOMAIN}}',
    },
  });

  return project('shift-scheduler-staging', {
    // Set by hand in Railway, never read or changed from here. The keys, tokens and addresses
    // of databases are secrets; PostHog's key is not.
    variables: {
      ignore: [
        'api/DATABASE_URL',
        'api/DATABASE_AUTH_URL',
        'api/BETTER_AUTH_SECRET',
        'api/POSTHOG_KEY',
        'api/RESEND_API_KEY',
        'api/EMAIL_FROM_ADDRESS',
        'api/RESEND_WEBHOOK_SECRET',
        'api/BREVO_WEBHOOK_TOKEN',
        'web/POSTHOG_KEY',
        'worker/DATABASE_URL',
        'worker/POSTHOG_KEY',
        'worker/RESEND_API_KEY',
        'worker/EMAIL_FROM_ADDRESS',
        'worker/BREVO_API_KEY',
        'worker/SMS_SENDER_NAME',
        'worker/BACKUP_DATABASE_URL',
        'worker/BACKUP_ENCRYPTION_KEY',
        'worker/R2_ENDPOINT',
        'worker/R2_BUCKET',
        'worker/R2_ACCESS_KEY_ID',
        'worker/R2_SECRET_ACCESS_KEY',
      ],
    },
    resources: [api, worker, web],
  });
});
