import type { IncomingMessage } from 'node:http';
import type { PermissionScope } from '@app/contracts';
import { type ExecutionContext, createParamDecorator } from '@nestjs/common';
import type { Member } from './members.js';

export interface SignedInPerson {
  personId: string;
  email: string;
}

/** Who is calling, in the company they named. `withCompany` takes it as it is. */
export interface CompanyMember extends Member {
  /** How far the endpoint's permission reaches for them. */
  scope: PermissionScope;
  /**
   * The sites they may reach here. Null is every site, and only for scope `company`. The handler
   * answers `404` for a record of any other site.
   */
  siteIds: readonly string[] | null;
}

interface Caller {
  person?: SignedInPerson;
  member?: CompanyMember;
}

const callers = new WeakMap<IncomingMessage, Caller>();

/** What the guards found out about a request so far. */
export const callerOf = (req: IncomingMessage): Caller => callers.get(req) ?? {};

export const setCaller = (req: IncomingMessage, found: Caller): void =>
  void callers.set(req, { ...callerOf(req), ...found });

const fromCaller = <Key extends keyof Caller>(name: Key, needs: string) =>
  createParamDecorator((_: unknown, context: ExecutionContext) => {
    const found = callerOf(context.switchToHttp().getRequest<IncomingMessage>())[name];
    if (!found) throw new Error(`${context.getHandler().name} needs ${needs}.`);
    return found;
  });

/** The signed-in person: `@CurrentPerson() { personId }: SignedInPerson`. */
export const CurrentPerson = fromCaller('person', '@SignedIn or @Requires');

/** The person in the company they named: `@CurrentMember() member: CompanyMember`. */
export const CurrentMember = fromCaller('member', '@Requires');
