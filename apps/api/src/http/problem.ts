import type { Problem, ProblemCode, ProblemIssue } from '@app/contracts';
import { messages } from '../resources/messages.js';

/** HTTP status for each stable code (API-CONVENTIONS.md, Errors). */
export const problemStatus: Readonly<Record<ProblemCode, number>> = {
  bad_request: 400,
  not_signed_in: 401,
  forbidden: 403,
  not_found: 404,
  version_conflict: 409,
  idempotency_conflict: 409,
  invite_expired: 410,
  payload_too_large: 413,
  validation_failed: 422,
  code_stopped: 422,
  not_eligible: 422,
  rule_breach: 422,
  app_upgrade_required: 426,
  rate_limited: 429,
  internal: 500,
  service_unavailable: 503,
};

/** The code for an HTTP status that was raised without one (e.g. by Nest or Express). */
export function codeForStatus(status: number): ProblemCode {
  switch (status) {
    case 401:
      return 'not_signed_in';
    case 403:
      return 'forbidden';
    case 404:
      return 'not_found';
    case 413:
      return 'payload_too_large';
    case 422:
      return 'validation_failed';
    case 429:
      return 'rate_limited';
    default:
      return status >= 400 && status < 500 ? 'bad_request' : 'internal';
  }
}

/** `type` URI for a code: stable, one per code. */
export function problemType(code: ProblemCode): string {
  return `urn:shift-scheduler:problem:${code}`;
}

export interface ApiProblemOptions {
  detail?: string;
  issues?: ProblemIssue[];
  /** With `version_conflict`: the record as it is now, as the endpoint returns it. */
  current?: Record<string, unknown>;
  /** Sent as the `Retry-After` header. */
  retryAfterSeconds?: number;
}

/** Throw this from any endpoint to answer with a Problem Details body. */
export class ApiProblem extends Error {
  readonly status: number;

  constructor(
    readonly code: ProblemCode,
    readonly options: ApiProblemOptions = {},
  ) {
    super(code);
    this.name = 'ApiProblem';
    this.status = problemStatus[code];
  }

  toBody(requestId: string): Problem {
    return {
      type: problemType(this.code),
      title: messages.problems[this.code],
      status: this.status,
      code: this.code,
      ...(this.options.detail === undefined ? {} : { detail: this.options.detail }),
      requestId,
      ...(this.options.issues === undefined ? {} : { issues: this.options.issues }),
      ...(this.options.current === undefined ? {} : { current: this.options.current }),
    };
  }
}
