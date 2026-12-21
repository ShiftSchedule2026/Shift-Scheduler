import type { ServerResponse } from 'node:http';
import { type ArgumentsHost, Catch, type ExceptionFilter, HttpException } from '@nestjs/common';
import type { JsonLogger } from '../logging/logger.js';
import { ApiProblem, codeForStatus } from './problem.js';
import { requestIdOf } from './request-context.js';

/** Turns an HttpException raised by Nest or Express into an ApiProblem, keeping no detail. */
function fromHttpException(exception: HttpException): ApiProblem {
  return new ApiProblem(codeForStatus(exception.getStatus()));
}

/**
 * The one exception filter: every error leaves as `application/problem+json`.
 * Anything unexpected is `500 internal` with no detail; its message and stack
 * go to the log (scrubbed), never to the client.
 */
@Catch()
export class ProblemFilter implements ExceptionFilter {
  constructor(private readonly logger: JsonLogger) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<ServerResponse>();

    let problem: ApiProblem;
    if (exception instanceof ApiProblem) {
      problem = exception;
    } else if (exception instanceof HttpException) {
      problem = fromHttpException(exception);
    } else {
      problem = new ApiProblem('internal');
    }
    if (problem.code === 'internal') {
      this.logger.failure('unexpected error', exception);
    }

    if (res.headersSent) {
      res.destroy();
      return;
    }
    const body = JSON.stringify(problem.toBody(requestIdOf(res)));
    res.statusCode = problem.status;
    res.setHeader('Content-Type', 'application/problem+json; charset=utf-8');
    res.setHeader('Content-Length', Buffer.byteLength(body));
    const { retryAfterSeconds } = problem.options;
    if (retryAfterSeconds !== undefined) res.setHeader('Retry-After', retryAfterSeconds);
    res.end(body);
  }
}
