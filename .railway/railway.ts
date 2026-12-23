// Railway's settings for staging. Apply a change with `railway config apply`: Railway does not read
// this file by itself. What it cannot hold is in docs/runbooks/environments.md.
import { defineRailway, github, project, service } from 'railway/iac';

const source = github('ShiftSchedule2026/Shift-Scheduler', { branch: 'main' });
const amsterdam = 'europe-west4-drams3a';

export default defineRailway(({ environment }) => {
  if (environment !== 'staging') throw new Error('This file describes staging only.');

  const api = service('api', {
    source,
    build: { builder: 'DOCKERFILE', dockerfilePath: 'apps/api/Dockerfile' },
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
    // Secrets: set by hand in Railway, never read or changed from here.
    variables: { ignore: ['api/DATABASE_URL', 'api/DATABASE_AUTH_URL'] },
    resources: [api, web],
  });
});
