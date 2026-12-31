import type { IncomingMessage } from 'node:http';
import { idSchema } from '@app/contracts';
import type { CallHandler, ExecutionContext, NestInterceptor } from '@nestjs/common';
import { type Observable, catchError } from 'rxjs';
import { ApiProblem } from '../http/problem.js';
import type { JsonLogger } from '../logging/logger.js';
import { callFrom } from '../sign-in/http-call.js';
import type { SignIn } from '../sign-in/sign-in.js';
import { accessOf } from './access.js';
import { callerOf } from './caller.js';

/** What Express adds to a request once it has found the route. */
interface RoutedRequest extends IncomingMessage {
  route: { path: string };
  params: Record<string, string>;
}

/**
 * Writes every try for a company or record out of the caller's reach to the security log (PRD 3).
 * The guard calls `record` for a company. For a record, this notices the `404` of a company
 * endpoint. The API cannot tell another company's record from one that never existed: the database
 * hides both. So it logs both.
 */
export class RefusedAccess implements NestInterceptor {
  constructor(
    private readonly signIns: SignIn,
    private readonly clientIp: (req: IncomingMessage) => string,
    private readonly logger: JsonLogger,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (accessOf(context.getHandler(), context.getClass())?.kind !== 'company') {
      return next.handle();
    }
    return next.handle().pipe(
      catchError(async (error: unknown) => {
        if (error instanceof ApiProblem && error.code === 'not_found') {
          const req = context.switchToHttp().getRequest<RoutedRequest>();
          // In `/sites/:siteId/posts/:id`, the record asked for is the last.
          await this.record(req, Object.values(req.params).at(-1));
        }
        throw error;
      }),
    );
  }

  /** A log that cannot be written is our problem: the caller still gets the same answer. */
  async record(req: IncomingMessage, target: string | undefined): Promise<void> {
    const { person } = callerOf(req);
    if (!person) return;
    const { method, route } = req as RoutedRequest;
    try {
      await this.signIns.recordRefusedAccess(
        {
          personId: person.personId,
          route: `${method} ${route.path}`,
          targetId: idSchema.safeParse(target).data ?? null,
        },
        callFrom(req, this.clientIp),
      );
    } catch (error) {
      this.logger.failure('recording a refused access failed', error);
    }
  }
}
