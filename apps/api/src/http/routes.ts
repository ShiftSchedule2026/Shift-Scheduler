import { type INestApplicationContext, RequestMethod } from '@nestjs/common';
import { HTTP_CODE_METADATA, METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants.js';
import { MetadataScanner, ModulesContainer } from '@nestjs/core';
import { type Access, accessOf } from '../access/access.js';
import { isIdempotent } from '../safe-writes/idempotent.js';
import { type EndpointSchemas, schemasOf } from './endpoint.js';

/** Every endpoint lives under this prefix, except the ones in `UNPREFIXED`. */
export const API_PREFIX = 'v1';
export const UNPREFIXED: readonly string[] = ['health', 'health/ready'];

export interface Route {
  method: string;
  /** As the router has it: `/v1/shifts/:id`. */
  path: string;
  /** The status of a successful answer. */
  status: number;
  /** Undefined when the handler has no `@Endpoint`. */
  schemas: EndpointSchemas | undefined;
  /** Undefined when neither the handler nor its controller says it once. No such app starts. */
  access: Access | undefined;
  /** Whether it needs an `Idempotency-Key`. */
  idempotent: boolean;
}

function pathsOf(target: object): string[] {
  const path = Reflect.getMetadata(PATH_METADATA, target) as string | string[] | undefined;
  return path === undefined ? [] : [path].flat();
}

/** Every route the app serves, in the order of its path and method. */
export function listRoutes(app: INestApplicationContext): Route[] {
  const scanner = new MetadataScanner();
  const controllers = [...app.get(ModulesContainer).values()].flatMap((module) =>
    [...module.controllers.values()].flatMap(({ metatype }) => metatype ?? []),
  );

  const routes = controllers.flatMap((controller) => {
    const prototype = controller.prototype as Record<string, () => unknown>;
    return scanner.getAllMethodNames(prototype).flatMap((name) => {
      const handler = prototype[name];
      if (handler === undefined) return [];
      const method = RequestMethod[Reflect.getMetadata(METHOD_METADATA, handler) as number] ?? '';
      const status =
        (Reflect.getMetadata(HTTP_CODE_METADATA, handler) as number | undefined) ??
        (method === 'POST' ? 201 : 200);

      return pathsOf(controller).flatMap((base) =>
        pathsOf(handler).map((path) => {
          const parts = [base, path].flatMap((part) => part.split('/')).filter(Boolean);
          const prefix = UNPREFIXED.includes(parts.join('/')) ? [] : [API_PREFIX];
          return {
            method,
            path: `/${[...prefix, ...parts].join('/')}`,
            status,
            schemas: schemasOf(handler),
            access: accessOf(handler, controller),
            idempotent: isIdempotent(handler),
          };
        }),
      );
    });
  });
  const key = (route: Route) => `${route.path} ${route.method}`;
  return routes.sort((a, b) => (key(a) < key(b) ? -1 : 1));
}
