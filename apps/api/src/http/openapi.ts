import { STATUS_CODES } from 'node:http';
import { idSchema, problemSchema } from '@app/contracts';
import { z } from 'zod';
import { IDEMPOTENCY_KEY } from '../safe-writes/idempotent.js';
import { VALIDATE_ONLY } from '../safe-writes/safe-writes.js';
import type { Route } from './routes.js';

type JsonSchema = z.core.JSONSchema.BaseSchema;

/** The parts of an OpenAPI 3.1 document we write. */
export interface OpenApiDocument {
  openapi: string;
  info: { title: string; version: string };
  paths: Record<string, Record<string, Operation>>;
}

interface Operation {
  parameters?: {
    name: string;
    in: 'path' | 'query' | 'header';
    required: boolean;
    schema: JsonSchema;
  }[];
  requestBody?: { required: true; content: Content };
  responses: Record<string, { description: string; content: Content }>;
}

type Content = Record<string, { schema: JsonSchema }>;

/** Zod's own JSON Schema 2020-12, the dialect of OpenAPI 3.1. */
function jsonSchema(schema: z.ZodType, io: 'input' | 'output'): JsonSchema {
  const json: JsonSchema = z.toJSONSchema(schema, {
    io,
    cycles: 'throw',
    override: ({ jsonSchema: object }) => {
      // A request with an unknown field is refused. A response may gain fields within /v1.
      if (object.type !== 'object' || typeof object.additionalProperties === 'object') return;
      if (io === 'input') object.additionalProperties = false;
      else delete object.additionalProperties;
    },
  });
  delete json.$schema; // OpenAPI 3.1 already implies it.
  return json;
}

function parameters(schema: z.ZodObject | undefined, location: 'path' | 'query') {
  if (schema === undefined) return [];
  const { properties = {}, required = [] } = jsonSchema(schema, 'input');
  return Object.entries(properties).map(([name, property]) => ({
    name,
    in: location,
    required: required.includes(name),
    schema: property as JsonSchema,
  }));
}

/** What `SafeWrites` reads, so that no endpoint declares it. */
function safeWriteParameters({ method, access, idempotent }: Route): Operation['parameters'] & {} {
  return [
    ...(access?.kind === 'company' && method !== 'GET'
      ? [
          {
            name: VALIDATE_ONLY,
            in: 'query' as const,
            required: false,
            schema: jsonSchema(z.enum(['true', 'false']), 'input'),
          },
        ]
      : []),
    ...(idempotent
      ? [
          {
            name: IDEMPOTENCY_KEY,
            in: 'header' as const,
            required: true,
            schema: jsonSchema(idSchema, 'input'),
          },
        ]
      : []),
  ];
}

function operation(route: Route): Operation {
  const { status, schemas } = route;
  if (schemas === undefined) return { responses: {} };
  const inputs = [
    ...parameters(schemas.params, 'path'),
    ...parameters(schemas.query, 'query'),
    ...safeWriteParameters(route),
  ];
  return {
    ...(inputs.length === 0 ? {} : { parameters: inputs }),
    ...(schemas.body === undefined
      ? {}
      : {
          requestBody: {
            required: true,
            content: { 'application/json': { schema: jsonSchema(schemas.body, 'input') } },
          },
        }),
    responses: {
      [status]: {
        description: STATUS_CODES[status] ?? '',
        content: { 'application/json': { schema: jsonSchema(schemas.response, 'output') } },
      },
      default: {
        description: 'Problem Details (RFC 9457)',
        content: { 'application/problem+json': { schema: jsonSchema(problemSchema, 'output') } },
      },
    },
  };
}

/** The API's OpenAPI document, made only from the schemas its endpoints declare. */
export function openApiDocument(routes: readonly Route[]): OpenApiDocument {
  const paths: OpenApiDocument['paths'] = {};
  for (const route of routes) {
    const path = route.path.replace(/:(\w+)/g, '{$1}');
    (paths[path] ??= {})[route.method.toLowerCase()] = operation(route);
  }
  return { openapi: '3.1.1', info: { title: 'Okwa API', version: 'v1' }, paths };
}
