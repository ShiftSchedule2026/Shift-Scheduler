import { z } from 'zod';

/**
 * Stable error codes the apps switch on (API-CONVENTIONS.md, Errors).
 * The words in `title` and `detail` may change; these never do.
 */
export const problemCodes = [
  'bad_request',
  'not_signed_in',
  'forbidden',
  'not_found',
  'version_conflict',
  'idempotency_conflict',
  'invite_expired',
  'payload_too_large',
  'validation_failed',
  'code_stopped',
  'not_eligible',
  'rule_breach',
  'app_upgrade_required',
  'rate_limited',
  'internal',
  'service_unavailable',
] as const;

export const problemCodeSchema = z.enum(problemCodes);
export type ProblemCode = z.infer<typeof problemCodeSchema>;

/** One finding in a Problem Details `issues` list. */
export const problemIssueSchema = z.object({
  field: z.string(),
  message: z.string(),
});
export type ProblemIssue = z.infer<typeof problemIssueSchema>;

/** Every error body the API sends, as `application/problem+json` (RFC 9457). */
export const problemSchema = z.object({
  type: z.string(),
  title: z.string(),
  status: z.number().int().min(400).max(599),
  code: problemCodeSchema,
  detail: z.string().optional(),
  requestId: z.string(),
  issues: z.array(problemIssueSchema).optional(),
  /** With `version_conflict` only: the record as it is now, in the shape the endpoint returns it. */
  current: z.record(z.string(), z.unknown()).optional(),
});
export type Problem = z.infer<typeof problemSchema>;
