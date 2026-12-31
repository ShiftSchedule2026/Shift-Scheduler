import { type HealthResponse, healthResponseSchema } from '@app/contracts';
import { checkDatabase } from '@app/db';
import { Controller, Get, Logger } from '@nestjs/common';
import { Public } from '../access/access.js';
import { Endpoint } from '../http/endpoint.js';
import { ApiProblem } from '../http/problem.js';
import { RateLimit } from '../rate-limit/rate-limit.js';

@Controller('health')
@Public()
@RateLimit('none')
export class HealthController {
  private readonly logger = new Logger(HealthController.name);
  /** The check in progress. Everyone who asks meanwhile shares it: nothing else limits this route. */
  private checking: Promise<void> | undefined;

  /** Whether this process runs. It asks nothing else, so it is cheap and never wakes Neon. */
  @Get()
  @Endpoint({ response: healthResponseSchema })
  check(): HealthResponse {
    return { status: 'ok' };
  }

  /** Whether it can do its work: the database answers, and the job queue is in it (R0-27). */
  @Get('ready')
  @Endpoint({ response: healthResponseSchema })
  async ready(): Promise<HealthResponse> {
    this.checking ??= checkDatabase().finally(() => (this.checking = undefined));
    try {
      await this.checking;
    } catch (error) {
      // The answer is public and says nothing of this.
      this.logger.warn(`Not ready: ${error instanceof Error ? error.message : String(error)}`);
      throw new ApiProblem('service_unavailable');
    }
    return { status: 'ok' };
  }
}
