import { createHash } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { type CompanyContext, findAnswer, storeAnswer, withCompany } from '@app/db';
import type {
  CallHandler,
  ExecutionContext,
  NestInterceptor,
  RawBodyRequest,
} from '@nestjs/common';
import { type Observable, from, lastValueFrom } from 'rxjs';
import { z } from 'zod';
import { callerOf } from '../access/caller.js';
import { ApiProblem } from '../http/problem.js';
import { messages } from '../resources/messages.js';
import { idempotencyKeyOf, isIdempotent, newCompanyIdOf } from './idempotent.js';

/** The query parameter of every write in a company. `EndpointPipe` keeps it from the handler. */
export const VALIDATE_ONLY = 'validateOnly';

const validateOnlySchema = z.enum(['true', 'false']).default('false');

/** What Express adds to a request. */
interface Call extends RawBodyRequest<IncomingMessage> {
  method: string;
  originalUrl: string;
  query: Record<string, unknown>;
}

/**
 * Two promises of API-CONVENTIONS.md, kept by a transaction around the handler, which the handler's
 * own `withCompany` joins:
 *
 * - `?validateOnly=true` on any write in a company: the handler makes every check and gives its
 *   answer, and then all it wrote and queued is undone.
 * - `@Idempotent`: the answer is stored with the work, and a repeated call gets it back.
 */
export class SafeWrites implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const req = http.getRequest<Call>();
    const { person, member } = callerOf(req);
    const handle = () => lastValueFrom(next.handle());

    const asked = validateOnlySchema.safeParse(req.query[VALIDATE_ONLY]);
    if (asked.data !== 'false') {
      // Refused, never ignored: the caller believes that nothing is saved.
      if (!asked.success || !member || req.method === 'GET') {
        throw new ApiProblem('bad_request', {
          issues: [{ field: VALIDATE_ONLY, message: messages.validation.validateOnly }],
        });
      }
      // Nothing is kept, so there is no key to ask for.
      return from(undone(member, handle));
    }

    if (!isIdempotent(context.getHandler())) return next.handle();
    if (!person) throw new Error('@Idempotent needs @Requires or @SignedIn.');
    const company = member ?? { companyId: newCompanyIdOf(req), personId: person.personId };
    return from(once(company, req, http.getResponse<ServerResponse>(), handle));
  }
}

/** What `work` answers, or throws, with everything it did in the database undone. */
async function undone(company: CompanyContext, work: () => Promise<unknown>): Promise<unknown> {
  const undo = new Error('Checked without saving.');
  let answer: unknown;
  try {
    await withCompany(company, async () => {
      answer = await work();
      throw undo;
    });
  } catch (error) {
    if (error !== undo) throw error;
  }
  return answer;
}

/**
 * What `work` answers the first time this key is used, and that same answer every time after. When
 * `work` throws, nothing was done and nothing is stored: the same key can be tried again.
 */
async function once(
  company: CompanyContext,
  req: Call,
  res: ServerResponse,
  work: () => Promise<unknown>,
): Promise<unknown> {
  const key = idempotencyKeyOf(req);
  // The address counts too: an action such as `/invites/{id}/resend` names its record only there.
  const requestHash = createHash('sha256')
    .update(`${req.method} ${req.originalUrl}\n`)
    .update(req.rawBody ?? '')
    .digest('hex');

  return withCompany(company, async (tx) => {
    const stored = await findAnswer(tx, key);
    if (stored) {
      if (stored.requestHash !== requestHash) throw new ApiProblem('idempotency_conflict');
      res.statusCode = stored.status;
      return stored.response;
    }
    const response = await work();
    await storeAnswer(tx, { key, requestHash, status: res.statusCode, response });
    return response;
  });
}
