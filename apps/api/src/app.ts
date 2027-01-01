import 'reflect-metadata';
import { type CountHit, countHit, findMember } from '@app/db';
import { type DynamicModule, Module, type Type } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AccessGuard, PersonGuard, refuseUndecided } from './access/guards.js';
import { type FindMember, type SitesOf, cachedMembers } from './access/members.js';
import { RefusedAccess } from './access/refused-access.js';
import { TestErrorController, testErrorsAllowed } from './alerts/test-error.controller.js';
import { AppModule } from './app.module.js';
import { envSchema, readEnv } from './env.js';
import { clientIpReader } from './http/client-ip.js';
import { corsFor } from './http/cors.js';
import { ProblemFilter } from './http/problem.filter.js';
import { requestContext } from './http/request-context.js';
import { ResponseCheck } from './http/response-check.js';
import { API_PREFIX, UNPREFIXED, listRoutes } from './http/routes.js';
import { securityHeaders } from './http/security-headers.js';
import { JsonLogger, type LogSink } from './logging/logger.js';
import { RateLimitGuard, rateLimiter } from './rate-limit/rate-limit.js';
import { refuseUnkeepable } from './safe-writes/idempotent.js';
import { SafeWrites } from './safe-writes/safe-writes.js';
import { OriginGuard } from './sign-in/origin.guard.js';
import { SignInModule } from './sign-in/sign-in.module.js';
import { SignIn } from './sign-in/sign-in.js';

type Env = Readonly<Record<string, string | undefined>>;

/** Request bodies above this answer 413; uploads use signed links, never the API body. */
export const BODY_LIMIT = '1mb';

export interface CreateAppOptions {
  /** Extra modules to mount, for tests. */
  imports?: (Type | DynamicModule)[];
  /** Where log lines go; stdout by default. */
  logSink?: LogSink;
  /** Counts calls for the rate limits; in the database by default. */
  countHit?: CountHit | undefined;
  /** Finds a membership; in the database by default. */
  findMember?: FindMember;
  /** A manager's sites. None by default: the Release 1 ticket that adds `site_manager` reads them. */
  sitesOf?: SitesOf;
}

/**
 * Builds the API with the conventions every endpoint inherits: request ids and
 * JSON logs, security headers, CORS for the web app, a JSON body limit, the
 * `/v1` prefix, the origin check, who may call, a rate limit on every endpoint, one Problem
 * Details filter and one response check. Does not listen, and refuses to start with a route that
 * does not say who may call it, or that cannot keep the idempotency keys it asks for.
 */
export async function createApp(
  env: Env,
  options: CreateAppOptions = {},
): Promise<NestExpressApplication> {
  const { WEB_ORIGINS: origins } = readEnv(envSchema.pick({ WEB_ORIGINS: true }), env);
  const logger = new JsonLogger(options.logSink);

  @Module({
    imports: [
      SignInModule.with(env, { origins, logger, countHit: options.countHit }),
      AppModule,
      ...(options.imports ?? []),
    ],
    controllers: testErrorsAllowed(env['RAILWAY_ENVIRONMENT_NAME']) ? [TestErrorController] : [],
  })
  class RootModule {}

  const app = await NestFactory.create<NestExpressApplication>(RootModule, {
    bodyParser: false,
    // Keeps each body as it came too: a webhook's signature covers its bytes.
    rawBody: true,
    logger,
  });

  const routes = listRoutes(app);
  refuseUndecided(routes);
  refuseUnkeepable(routes);

  app.disable('x-powered-by');
  app.use(requestContext(logger));
  app.use(securityHeaders);
  app.enableCors(corsFor(origins));
  // Every body is read as JSON, whatever its Content-Type: the API speaks only JSON.
  app.useBodyParser('json', { limit: BODY_LIMIT, type: () => true });
  app.setGlobalPrefix(API_PREFIX, { exclude: [...UNPREFIXED] });
  app.useGlobalFilters(new ProblemFilter(logger));
  const signIns = app.get(SignIn);
  const clientIp = clientIpReader(env);
  const refused = new RefusedAccess(signIns, clientIp, logger);
  // In this order: the limit counts by person, and counts a call before it is refused.
  app.useGlobalGuards(
    new OriginGuard(origins),
    new PersonGuard(signIns, clientIp),
    new RateLimitGuard(rateLimiter(options.countHit ?? countHit), clientIp),
    new AccessGuard(
      cachedMembers(options.findMember ?? findMember),
      options.sitesOf ?? (() => Promise.resolve([])),
      refused,
    ),
  );
  // The transaction of a write is inside the log of refused access, which has to outlive it.
  app.useGlobalInterceptors(refused, new SafeWrites(), new ResponseCheck(logger));
  return app;
}
