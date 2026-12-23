import { flushMonitoring } from '@app/vendors';
import { bootstrap } from './bootstrap.js';
import { InvalidEnv } from './env.js';

try {
  const app = await bootstrap(process.env);
  // The host stops an instance on every deploy: finish the calls in progress, then exit.
  process.once('SIGTERM', () => {
    void app
      .close()
      .then(flushMonitoring)
      .then(() => process.exit());
  });
} catch (error) {
  if (!(error instanceof InvalidEnv)) throw error;
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
}
