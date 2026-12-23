import { type Problem, type ProblemCode, type ProblemIssue, problemSchema } from '@app/contracts';
import { apiUrl } from './api-url';
import { connection } from './connection';
import { t } from './resources/t';

/** Built by R0-12, which reads `next` to bring the person back to where they were. */
const signInPath = '/sign-in';

/** A request that failed. `message` is ready to show: it comes from the resource file. */
export class ApiError extends Error {
  override readonly name = 'ApiError';
  /** What to quote when asking for help. */
  readonly requestId: string | undefined;
  readonly issues: ProblemIssue[];

  constructor(
    /** The API's stable code, or `network` when nothing answered. */
    readonly code: ProblemCode | 'network',
    problem?: Problem,
    /** After a `429`: the moment to try again, in milliseconds. */
    readonly retryAt?: number,
  ) {
    super(t(`problem.${code}`));
    this.requestId = problem?.requestId;
    this.issues = problem?.issues ?? [];
  }
}

const codes: Partial<Record<number, ProblemCode>> = {
  401: 'not_signed_in',
  403: 'forbidden',
  404: 'not_found',
  429: 'rate_limited',
};

async function errorFrom(response: Response): Promise<ApiError> {
  const body: unknown = await response.json().catch(() => undefined);
  const problem = problemSchema.safeParse(body).data;
  // Something in front of the API may answer without Problem Details.
  const code = problem?.code ?? codes[response.status] ?? 'internal';
  const seconds = Number.parseInt(response.headers.get('Retry-After') ?? '', 10);
  return new ApiError(code, problem, seconds >= 0 ? Date.now() + seconds * 1000 : undefined);
}

export interface RequestOptions<T> {
  /** The response's schema from `@app/contracts`. */
  response: { parse: (body: unknown) => T };
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  /** Sent as JSON. */
  body?: unknown;
  headers?: Record<string, string>;
}

/**
 * The one way the web app calls the API. Sends the session cookie, checks the answer against its
 * contract and throws an `ApiError` for anything else. A `401` also opens the sign-in page.
 */
export async function request<T>(
  path: string,
  { response: schema, method = 'GET', body, headers }: RequestOptions<T>,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${apiUrl}${path}`, {
      method,
      credentials: 'include',
      headers: {
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...headers,
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch {
    connection.lost();
    throw new ApiError('network');
  }
  if (response.ok) return schema.parse(await response.json());

  const error = await errorFrom(response);
  const { pathname, search } = window.location;
  if (error.code === 'not_signed_in' && pathname !== signInPath) {
    window.location.assign(`${signInPath}?next=${encodeURIComponent(pathname + search)}`);
  }
  throw error;
}
