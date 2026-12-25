import { isPersonalField } from '@app/contracts';
import { newId, type Transaction } from '@app/db';
import { z } from 'zod';
import type { DefineJob, Retry } from './job.js';

/** A job with its payload type left out, as the worker keeps it. */
export interface DefinedJob {
  name: string;
  scope: 'company' | 'platform';
  payload: z.ZodObject;
  key: (payload: unknown) => string;
  retry: Retry;
  schedule?: string;
  run: (payload: unknown, tx?: Transaction) => Promise<void>;
  onLastFailure?: (payload: unknown, tx: Transaction) => Promise<void>;
}

/** Every job of this process, by name. */
export const definedJobs = new Map<string, DefinedJob>();

/** See `DefineJob`. Import the file that calls it in `all-jobs.ts`, or the worker misses the job. */
export const defineJob: DefineJob = (job: unknown) => {
  const defined = job as DefinedJob;
  const { name, scope, payload, schedule } = defined;
  const refuse = (why: string) => new Error(`Job "${name}" ${why}.`);

  if (!/^[a-z][a-z0-9-]*$/.test(name)) {
    throw refuse('must be named in lower case letters, digits and hyphens');
  }
  if (definedJobs.has(name)) throw refuse('is defined twice');

  let fields: string[];
  try {
    fields = payloadFields(payload);
  } catch (error) {
    throw new Error(`Job "${name}" has a payload that is not a closed list of JSON fields.`, {
      cause: error,
    });
  }
  const personal = fields.find(isPersonalField);
  if (personal) throw refuse(`has a payload field, "${personal}", named like personal data`);

  const scheduled = scope === 'company' ? { companyId: newId() } : {};
  if (schedule !== undefined && !payload.safeParse(scheduled).success) {
    throw refuse('has a schedule, so its payload cannot need more than the schedule gives');
  }

  definedJobs.set(name, defined);
  return job as never;
};

interface JsonSchema {
  properties?: Record<string, JsonSchema>;
  additionalProperties?: JsonSchema | boolean;
  items?: JsonSchema;
  prefixItems?: JsonSchema[];
  anyOf?: JsonSchema[];
  oneOf?: JsonSchema[];
  allOf?: JsonSchema[];
  $defs?: Record<string, JsonSchema>;
}

const describesAValue = ['type', 'enum', 'const', 'anyOf', 'oneOf', 'allOf', '$ref'];

/**
 * The name of every field in a payload, at any depth. Throws for a payload that can hold fields it
 * does not name, or values that do not survive being stored as JSON, such as dates.
 */
export function payloadFields(payload: z.ZodObject): string[] {
  const fields: string[] = [];
  const visit = (schema: JsonSchema) => {
    if (!describesAValue.some((key) => key in schema) || schema.additionalProperties) {
      throw new Error('A part of the payload accepts anything.');
    }
    fields.push(...Object.keys(schema.properties ?? {}));
    for (const part of [
      ...Object.values(schema.properties ?? {}),
      ...Object.values(schema.$defs ?? {}),
      ...(schema.items ? [schema.items] : []),
      ...(schema.prefixItems ?? []),
      ...(schema.anyOf ?? []),
      ...(schema.oneOf ?? []),
      ...(schema.allOf ?? []),
    ]) {
      visit(part);
    }
  };
  visit(z.toJSONSchema(payload) as JsonSchema);
  return fields;
}
