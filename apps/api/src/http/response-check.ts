import { channel } from 'node:diagnostics_channel';
import type { ProblemIssue } from '@app/contracts';
import type { CallHandler, ExecutionContext, NestInterceptor } from '@nestjs/common';
import { type Observable, map } from 'rxjs';
import type { JsonLogger } from '../logging/logger.js';
import { schemasOf } from './endpoint.js';
import { checkSchema } from './zod-validation.pipe.js';

export interface ResponseMismatch {
  /** Method and route, such as `GET /v1/shifts/:id`: no ids. */
  route: string;
  issues: ProblemIssue[];
}

/** What Express adds to a request once it has found the route. */
interface RoutedRequest {
  method: string;
  route: { path: string };
}

/** Diagnostics channel that carries each `ResponseMismatch`. The test setup listens to it. */
export const RESPONSE_MISMATCH = 'app:response-mismatch';
const mismatches = channel(RESPONSE_MISMATCH);

/**
 * Checks every response against the schema its endpoint declares. A mismatch is our bug, not the
 * caller's: it is logged as an error and the response is still sent. If its only fault is a field
 * the schema does not know, that field is left out. In tests it fails the test (test-setup.ts).
 */
export class ResponseCheck implements NestInterceptor {
  constructor(private readonly logger: JsonLogger) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const schemas = schemasOf(context.getHandler());
    if (schemas === undefined) return next.handle();

    return next.handle().pipe(
      map((body: unknown) => {
        const checked = checkSchema(schemas.response, body);
        if (checked.issues.length > 0) {
          const { method, route } = context.switchToHttp().getRequest<RoutedRequest>();
          const mismatch = { route: `${method} ${route.path}`, issues: checked.issues };
          this.logger.write('error', 'response does not match its schema', mismatch);
          mismatches.publish(mismatch satisfies ResponseMismatch);
        }
        return 'data' in checked ? checked.data : body;
      }),
    );
  }
}
