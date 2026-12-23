import { addJob } from '@app/db';
import { type DefinedJob, definedJobs } from './define-job.js';
import type { Enqueue } from './job.js';

/** A worker that dies stops sending heartbeats; its job is tried again after this long. */
const heartbeatSeconds = 60;

/** See `Enqueue`. */
export const enqueue: Enqueue = async (tx, { name }, payload) => {
  const job = definedJobs.get(name);
  if (!job) throw new Error(`Job "${name}" is not defined, so no worker would run it.`);
  const checked = checkPayload(job, payload);
  await addJob(tx, name, checked, jobOptions(job, checked));
};

/** The payload as its schema gives it back: a field the schema does not have is dropped. */
export function checkPayload(job: DefinedJob, payload: unknown): Record<string, unknown> {
  const result = job.payload.safeParse(payload);
  if (result.success) return result.data;
  // Names the fields only: this message can end up in a log.
  const fields = result.error.issues.map(({ path }) => path.join('.') || 'the payload');
  throw new Error(`Job "${job.name}" was given a payload that does not fit: ${fields.join(', ')}.`);
}

/** How pg-boss stores one run of the job. */
export function jobOptions(job: DefinedJob, payload: Record<string, unknown>) {
  const key = job.key(payload);
  return {
    ...retryOptions(job),
    singletonKey: job.scope === 'company' ? `${String(payload['companyId'])}/${key}` : key,
  };
}

export function retryOptions({ retry }: DefinedJob) {
  return {
    retryLimit: retry.limit,
    retryDelay: retry.delaySeconds,
    retryBackoff: true,
    heartbeatSeconds,
  };
}
