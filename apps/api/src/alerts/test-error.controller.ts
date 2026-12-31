import { Controller, Post } from '@nestjs/common';
import { z } from 'zod';
import { Public } from '../access/access.js';
import { Endpoint } from '../http/endpoint.js';
import { logContext } from '../logging/logger.js';
import { RateLimit } from '../rate-limit/rate-limit.js';

/**
 * Throws on purpose, to see an error arrive in PostHog and alert both founders (R0-25.AC1).
 * `createApp` adds it on staging only: anywhere else the route does not exist.
 */
@Controller('test-error')
@Public()
export class TestErrorController {
  @Post()
  @RateLimit('claim')
  @Endpoint({ response: z.never() })
  fail(): never {
    // The call names no company, so it takes the code of the seed company, Harbour Guard.
    const context = logContext.getStore();
    if (context) context.companyCode = 'K7QX3M';
    throw new Error('A test error, thrown on purpose. Nothing is wrong.');
  }
}

export const testErrorsAllowed = (environment: string | undefined) => environment === 'staging';
