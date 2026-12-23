import { Controller, Post } from '@nestjs/common';
import { z } from 'zod';
import { Endpoint } from '../http/endpoint.js';
import { logContext } from '../logging/logger.js';
import { RateLimit } from '../rate-limit/rate-limit.js';

/**
 * Throws on purpose, to see an error arrive in PostHog and alert both founders (R0-25.AC1).
 * `createApp` adds it on staging only: anywhere else the route does not exist.
 */
@Controller('test-error')
export class TestErrorController {
  @Post()
  @RateLimit('claim')
  @Endpoint({ response: z.never() })
  fail(): never {
    // Until R0-15 sets the request's company: the code of the seed company, Harbour Guard.
    const context = logContext.getStore();
    if (context) context.companyCode = 'K7QX3M';
    throw new Error('A test error, thrown on purpose. Nothing is wrong.');
  }
}

export const testErrorsAllowed = (environment: string | undefined) => environment === 'staging';
