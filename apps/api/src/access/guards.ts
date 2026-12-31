import type { IncomingMessage, ServerResponse } from 'node:http';
import { type PermissionScope, idSchema, scopeOf } from '@app/contracts';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { ApiProblem } from '../http/problem.js';
import type { Route } from '../http/routes.js';
import { logContext } from '../logging/logger.js';
import { messages } from '../resources/messages.js';
import { callFrom, passCookies } from '../sign-in/http-call.js';
import type { SignIn } from '../sign-in/sign-in.js';
import { accessOf } from './access.js';
import { callerOf, setCaller } from './caller.js';
import type { FindMember, SitesOf } from './members.js';
import type { RefusedAccess } from './refused-access.js';

export const COMPANY_HEADER = 'X-Company-Id';

/**
 * Finds the signed-in person, which renews their session. It refuses nobody: the rate limit comes
 * next and has to count a call with no session too, before `AccessGuard` answers it with `401`.
 */
export class PersonGuard implements CanActivate {
  constructor(
    private readonly signIns: SignIn,
    private readonly clientIp: (req: IncomingMessage) => string,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (accessOf(context.getHandler(), context.getClass())?.kind === 'public') return true;
    const http = context.switchToHttp();
    const req = http.getRequest<IncomingMessage>();
    try {
      const { body, headers } = await this.signIns.session(callFrom(req, this.clientIp));
      passCookies(http.getResponse<ServerResponse>(), headers);
      setCaller(req, { person: { personId: body.personId, email: body.email } });
    } catch (error) {
      if (!(error instanceof ApiProblem && error.code === 'not_signed_in')) throw error;
    }
    return true;
  }
}

/**
 * Scopes that need something no release has yet: the grants of ACC-07 (Release 2), and holding a
 * position (R1-03). Whoever has a permission only that far is refused until then.
 */
const notYet: ReadonlySet<PermissionScope> = new Set(['own_sites_if_granted', 'own_if_position']);

/**
 * The three questions of API-CONVENTIONS.md, in order: is somebody signed in, are they a member of
 * the company they name, and may their role do this.
 */
export class AccessGuard implements CanActivate {
  constructor(
    private readonly findMember: FindMember,
    private readonly sitesOf: SitesOf,
    private readonly refused: RefusedAccess,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const access = accessOf(context.getHandler(), context.getClass());
    if (access?.kind === 'public') return true;
    const req = context.switchToHttp().getRequest<IncomingMessage>();
    const { person } = callerOf(req);
    if (!person) throw new ApiProblem('not_signed_in');
    if (access?.kind === 'signed_in') return true;
    // `refuseUndecided` stops an app with such a route from starting.
    if (!access) throw new ApiProblem('forbidden');

    const asked = idSchema.safeParse(req.headers[COMPANY_HEADER.toLowerCase()]);
    if (!asked.success) {
      throw new ApiProblem('bad_request', {
        issues: [{ field: COMPANY_HEADER, message: messages.validation.company }],
      });
    }
    const companyId = asked.data.toLowerCase();
    const member = await this.findMember({ companyId, personId: person.personId });
    if (!member) {
      await this.refused.record(req, companyId);
      throw new ApiProblem('not_found');
    }
    const log = logContext.getStore();
    if (log) log.companyCode = member.companyCode;

    const scope = scopeOf(access.permission, member.accessRole);
    if (scope === null || notYet.has(scope)) throw new ApiProblem('forbidden');
    setCaller(req, { member: { ...member, scope, siteIds: await this.sites(member, scope) } });
    return true;
  }

  private async sites(member: Parameters<SitesOf>[0], scope: PermissionScope) {
    if (scope === 'company') return null;
    return scope === 'own_sites' ? this.sitesOf(member) : [];
  }
}

/** Deny by default: throws when a route does not say, exactly once, who may call it. */
export function refuseUndecided(routes: readonly Route[]): void {
  const undecided = routes.filter(({ access }) => !access);
  if (undecided.length === 0) return;
  const names = undecided.map(({ method, path }) => `${method} ${path}`).join(', ');
  throw new Error(`Each route needs exactly one of @Requires, @SignedIn and @Public: ${names}`);
}
