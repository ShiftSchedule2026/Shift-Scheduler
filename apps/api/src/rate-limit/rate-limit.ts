import type { IncomingMessage } from 'node:http';
import type { CountHit } from '@app/db';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { callerOf } from '../access/caller.js';
import { ApiProblem } from '../http/problem.js';
import { type RateLimitClass, rateLimits } from './limits.js';

/**
 * Who a call counts against: the person when signed in, their IP address otherwise. Before signing
 * in, an emailed code counts against a keyed hash of the address it was asked for.
 */
export type Caller = { personId: string } | { ip: string } | { emailHash: string };

function subjectOf(caller: Caller): string {
  if ('personId' in caller) return `person:${caller.personId}`;
  return 'ip' in caller ? `ip:${caller.ip}` : `email:${caller.emailHash}`;
}

/** Counts one call, and throws `429 rate_limited` once the caller is over the class's limit. */
export type LimitRate = (name: RateLimitClass, caller: Caller) => Promise<void>;

export function rateLimiter(countHit: CountHit): LimitRate {
  return async (name, caller) => {
    const limit = rateLimits[name];
    const { hits, secondsLeft } = await countHit({
      class: name,
      subject: subjectOf(caller),
      windowSeconds: limit.seconds,
    });
    if (hits > limit.hits) throw new ApiProblem('rate_limited', { retryAfterSeconds: secondsLeft });
  };
}

/**
 * The rate-limit class of an endpoint, or of a whole controller; `default` without one. `none`
 * is only for `/health` and `/health/ready`: monitors call them all the time, and both must answer
 * without the database, where the limits are counted.
 */
export const RateLimit = Reflector.createDecorator<RateLimitClass | 'none'>();

/** Limits every endpoint by its class. `PersonGuard` runs first, so it knows who is signed in. */
export class RateLimitGuard implements CanActivate {
  private readonly reflector = new Reflector();

  constructor(
    private readonly limitRate: LimitRate,
    private readonly clientIp: (req: IncomingMessage) => string,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const name =
      this.reflector.getAllAndOverride(RateLimit, [context.getHandler(), context.getClass()]) ??
      'default';
    if (name !== 'none') {
      const req = context.switchToHttp().getRequest<IncomingMessage>();
      await this.limitRate(name, callerOf(req).person ?? { ip: this.clientIp(req) });
    }
    return true;
  }
}
