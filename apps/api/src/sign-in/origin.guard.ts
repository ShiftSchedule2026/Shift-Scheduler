import type { IncomingMessage } from 'node:http';
import { type CanActivate, type ExecutionContext, Inject, Injectable } from '@nestjs/common';
import { ApiProblem } from '../http/problem.js';

export const WEB_ORIGINS = Symbol('WEB_ORIGINS');

/**
 * Refuses a call that changes something when it comes from another website (NFR-SEC-08). A browser
 * names the page's origin on every such call, and sends our cookies by itself. So cookies with no
 * origin are refused too. A client without cookies, such as the later apps, needs no origin.
 */
@Injectable()
export class OriginGuard implements CanActivate {
  constructor(@Inject(WEB_ORIGINS) private readonly origins: readonly string[]) {}

  canActivate(context: ExecutionContext): boolean {
    const { method, headers } = context.switchToHttp().getRequest<IncomingMessage>();
    if (method === 'GET') return true;
    const { origin, cookie } = headers;
    if (origin === undefined ? cookie === undefined : this.origins.includes(origin)) return true;
    throw new ApiProblem('forbidden');
  }
}
