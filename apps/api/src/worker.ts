import { InvalidEnv, readEnv, workerEnvSchema } from './env.js';
import './jobs/all-jobs.js';
import { startWorker } from './jobs/start-worker.js';

// The worker process: the API's image, started with `node dist/worker.js`. It serves no calls.
try {
  readEnv(workerEnvSchema, process.env);
  const worker = await startWorker();
  // The host stops it on every deploy: finish the jobs in progress, then exit.
  process.once('SIGTERM', () => void worker.stop().then(() => process.exit()));
} catch (error) {
  if (!(error instanceof InvalidEnv)) throw error;
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
}
