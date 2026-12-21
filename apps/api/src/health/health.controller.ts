import { type HealthResponse, healthResponseSchema } from '@app/contracts';
import { Controller, Get } from '@nestjs/common';
import { Endpoint } from '../http/endpoint.js';

@Controller('health')
export class HealthController {
  @Get()
  @Endpoint({ response: healthResponseSchema })
  check(): HealthResponse {
    return { status: 'ok' };
  }
}
