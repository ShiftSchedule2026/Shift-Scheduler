import type { IncomingMessage } from 'node:http';
import { idSchema } from '@app/contracts';
import { idFrom } from '@app/db';
import { type ExecutionContext, createParamDecorator } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { callerOf } from '../access/caller.js';
import { ApiProblem } from '../http/problem.js';
import type { Route } from '../http/routes.js';
import { messages } from '../resources/messages.js';

export const IDEMPOTENCY_KEY = 'Idempotency-Key';

const Marked = Reflector.createDecorator<true>();
const reflector = new Reflector();

/**
 * For every `POST` that creates, sends, publishes or runs a bulk action: it needs an
 * `Idempotency-Key`, and a repeated call gets the first answer back (API-CONVENTIONS.md, Safe
 * writes). The handler does its work inside `withCompany` for the caller, and nowhere else.
 *
 * With `@SignedIn` it is for the one call that creates a company: see `NewCompanyId`.
 */
export const Idempotent = () => Marked(true);

export const isIdempotent = (handler: Parameters<Reflector['get']>[1]): boolean =>
  reflector.get(Marked, handler) === true;

/** The call's key. Answers `400` when there is none, or it is not a UUID. */
export function idempotencyKeyOf(req: IncomingMessage): string {
  const key = idSchema.safeParse(req.headers[IDEMPOTENCY_KEY.toLowerCase()]);
  if (key.success) return key.data.toLowerCase();
  throw new ApiProblem('bad_request', {
    issues: [{ field: IDEMPOTENCY_KEY, message: messages.validation.idempotencyKey }],
  });
}

/** The id of the company this call creates. A retry has the same key, so it gets the same id. */
export function newCompanyIdOf(req: IncomingMessage): string {
  const { person } = callerOf(req);
  if (!person) throw new Error('Creating a company needs @SignedIn.');
  return idFrom('company', person.personId, idempotencyKeyOf(req));
}

/**
 * For an endpoint with `@SignedIn` and `@Idempotent` that creates a company: the id the company must
 * get. The stored answer belongs to that company, like every other, so a retry knows where to look.
 */
export const NewCompanyId = createParamDecorator((_: unknown, context: ExecutionContext) =>
  newCompanyIdOf(context.switchToHttp().getRequest<IncomingMessage>()),
);

/** Throws when a route is `@Idempotent` and cannot be: a key needs a person, and a `POST`. */
export function refuseUnkeepable(routes: readonly Route[]): void {
  const wrong = routes.filter(
    ({ idempotent, method, access }) =>
      idempotent && (method !== 'POST' || access?.kind === 'public'),
  );
  if (wrong.length === 0) return;
  const names = wrong.map(({ method, path }) => `${method} ${path}`).join(', ');
  throw new Error(`@Idempotent is for a POST with @Requires or @SignedIn: ${names}`);
}
