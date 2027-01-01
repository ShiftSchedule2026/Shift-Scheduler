import type { IncomingMessage } from 'node:http';
import { withCompany } from '@app/db';
import type { CallHandler, ExecutionContext, NestInterceptor } from '@nestjs/common';
import { type Observable, from, lastValueFrom } from 'rxjs';
import { z } from 'zod';
import { type CompanyMember, callerOf } from '../access/caller.js';
import { ApiProblem } from '../http/problem.js';
import { messages } from '../resources/messages.js';

/** The query parameter of every write in a company. `EndpointPipe` keeps it from the handler. */
export const VALIDATE_ONLY = 'validateOnly';

const validateOnlySchema = z.enum(['true', 'false']).default('false');

/**
 * Runs a write in a transaction of its own, which the handler's `withCompany` joins. With
 * `?validateOnly=true` that transaction is undone at the end: the handler makes every check and
 * gives its answer, and nothing it wrote or queued is kept (API-CONVENTIONS.md, Warnings and
 * overrides).
 */
export class SafeWrites implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context
      .switchToHttp()
      .getRequest<IncomingMessage & { query: Record<string, unknown> }>();
    const asked = validateOnlySchema.safeParse(req.query[VALIDATE_ONLY]);
    if (asked.data === 'false') return next.handle();

    const { member } = callerOf(req);
    // Refused, never ignored: the caller believes that nothing is saved.
    if (!asked.success || !member || req.method === 'GET') {
      throw new ApiProblem('bad_request', {
        issues: [{ field: VALIDATE_ONLY, message: messages.validation.validateOnly }],
      });
    }
    return from(undone(member, () => lastValueFrom(next.handle())));
  }
}

/** What `work` answers, or throws, with everything it did in the database undone. */
async function undone(member: CompanyMember, work: () => Promise<unknown>): Promise<unknown> {
  const undo = new Error('Checked without saving.');
  let answer: unknown;
  try {
    await withCompany(member, async () => {
      answer = await work();
      throw undo;
    });
  } catch (error) {
    if (error !== undo) throw error;
  }
  return answer;
}
