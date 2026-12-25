import { createHash } from 'node:crypto';
import {
  countJobs,
  openCompanyIds,
  queueOptions,
  type Transaction,
  withCompany,
  workerQueue,
  type WorkerQueueOptions,
} from '@app/db';
import { jobWatch } from '../alerts/job-watch.js';
import { JsonLogger, logContext } from '../logging/logger.js';
import { type DefinedJob, definedJobs } from './define-job.js';
import { checkPayload, jobOptions, retryOptions } from './enqueue.js';

/** Only tests change the times. */
export interface WorkerOptions extends WorkerQueueOptions {
  logger?: JsonLogger;
  /** How often each queue is asked for its next job. */
  pollingIntervalSeconds?: number;
  /** How often the counts are logged. */
  countIntervalSeconds?: number;
  /** How long a stopping worker waits for its jobs. The host kills it after 30 seconds. */
  stopSeconds?: number;
}

export interface Worker {
  /** Takes no new job and waits for those running. One that is not done in time is tried again. */
  stop: () => Promise<void>;
}

/** Runs every defined job, one at a time for each name, and starts the scheduled ones. */
export async function startWorker(options: WorkerOptions = {}): Promise<Worker> {
  const {
    logger = new JsonLogger(undefined, 'worker'),
    pollingIntervalSeconds = 2,
    countIntervalSeconds = 60,
    stopSeconds = 25,
    ...queueTimes
  } = options;
  const boss = workerQueue(queueTimes);
  boss.on('error', (error) => logger.failure('Job queue error', error));
  boss.on('warning', ({ message }) => logger.warn(message));
  await boss.start();

  async function work(
    queue: string,
    run: (payload: unknown, jobId: string) => Promise<void>,
    onLastFailure?: (payload: unknown) => Promise<void>,
  ) {
    await boss.createQueue(queue, queueOptions);
    // While jobs are waiting, the next one starts at once instead of at the next poll.
    const polling = {
      pollingIntervalSeconds,
      burstWhenBatchFull: true,
      includeMetadata: true as const,
    };
    await boss.work(queue, polling, async ([job]) => {
      if (!job) return;
      // Its log lines and its audit entries name the job, as those of an API call name the request.
      await logContext.run({ requestId: `job_${job.id}` }, async () => {
        try {
          await run(job.data, job.id);
        } catch (error) {
          logger.failure('Job failed', error, { job: queue, jobId: job.id });
          if (onLastFailure && job.retryCount >= job.retryLimit) {
            await onLastFailure(job.data).catch((failure: unknown) =>
              logger.failure('Job failure was not saved', failure, { job: queue, jobId: job.id }),
            );
          }
          throw withoutMessage(error, job.id);
        }
      });
    });
  }

  const schedules = new Set<string>();
  async function schedule(queue: string, cron: string, job: DefinedJob) {
    schedules.add(queue);
    await boss.schedule(
      queue,
      cron,
      {},
      {
        ...retryOptions(job),
        singletonKey: queue,
        tz: 'UTC',
        // After a gap with no worker, such as a deploy, one run makes up for those missed.
        missed: 'once',
      },
    );
  }

  for (const job of definedJobs.values()) {
    const { onLastFailure } = job;
    await work(
      job.name,
      (payload) => runJob(job, payload),
      onLastFailure && ((payload) => inCompany(job, payload, onLastFailure)),
    );
    if (job.schedule === undefined) continue;
    if (job.scope === 'platform') {
      await schedule(job.name, job.schedule, job);
      continue;
    }
    // The schedule starts one job, which adds one for each company. Those run and retry alone.
    const forEachCompany = `${job.name}/companies`;
    await work(forEachCompany, async (_payload, jobId) => {
      const companies = await openCompanyIds();
      await boss.insert(
        job.name,
        companies.map((companyId) => {
          const payload = checkPayload(job, { companyId });
          // Should this run twice, the second adds nothing: the ids are the same.
          return { id: idFrom(jobId, companyId), data: payload, ...jobOptions(job, payload) };
        }),
      );
    });
    await schedule(forEachCompany, job.schedule, job);
  }
  for (const { name, key } of await boss.getSchedules()) {
    if (!schedules.has(name)) await boss.unschedule(name, key);
  }

  const watchJobs = jobWatch();
  const logCounts = async () => {
    try {
      const jobs = await countJobs();
      for (const { queue, waiting, active, failed } of jobs) {
        logger.info('Job counts', { job: queue, waiting, active, failed });
      }
      watchJobs(jobs);
    } catch (error) {
      logger.failure('Job counts are missing', error);
    }
  };
  logger.info('Worker started', { jobs: definedJobs.size });
  await logCounts();
  const counting = setInterval(() => void logCounts(), countIntervalSeconds * 1000);

  return {
    stop: async () => {
      clearInterval(counting);
      await boss.stop({ timeout: stopSeconds * 1000 });
      // A job may have failed since the last count, and the next worker would not know.
      await logCounts();
    },
  };
}

async function runJob(job: DefinedJob, stored: unknown): Promise<void> {
  // Checked again: a release may have changed the schema since the job was queued.
  const payload = checkPayload(job, stored);
  if (job.scope === 'platform') return job.run(payload);
  await inCompany(job, payload, job.run);
}

async function inCompany(
  job: DefinedJob,
  stored: unknown,
  run: (payload: unknown, tx: Transaction) => Promise<void>,
): Promise<void> {
  const payload = checkPayload(job, stored);
  const companyId = String(payload['companyId']);
  await withCompany({ companyId, personId: null }, (tx) => run(payload, tx));
}

/**
 * What the job table keeps of an error: its kind, its code and where it happened. Not the message,
 * which can quote the person the job was about. The log has it, scrubbed.
 */
function withoutMessage(error: unknown, jobId: string): Error {
  const kept = new Error(`See the worker's log for job ${jobId}.`);
  if (!(error instanceof Error)) return kept;
  // Drizzle wraps the database's error, which has the code.
  const { code } = { ...(error.cause as object | undefined), ...error } as { code?: unknown };
  const frames = (error.stack ?? '')
    .replace(error.message, '')
    .split('\n')
    .filter((line) => /^\s+at .*:\d+:\d+\)?$/.test(line));
  kept.name = error.name;
  kept.stack = [`${kept.name}: ${kept.message}`, ...frames].join('\n');
  return typeof code === 'string' && /^\w{1,50}$/.test(code) ? Object.assign(kept, { code }) : kept;
}

/** The same UUID each time for the same two ids. */
function idFrom(...ids: string[]): string {
  const hex = createHash('sha256').update(ids.join()).digest('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-8${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}
