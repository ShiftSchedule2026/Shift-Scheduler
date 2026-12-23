import { type HealthResponse, healthResponseSchema } from '@app/contracts';
import { Controller, Get } from '@nestjs/common';
import { Endpoint } from '../http/endpoint.js';
import { RateLimit } from '../rate-limit/rate-limit.js';

@Controller('health')
export class HealthController {
  @Get()
  @RateLimit('none')
  @Endpoint({ response: healthResponseSchema })
  check(): HealthResponse {
    return { status: 'ok' };
  }
}
