import {
  type ArgumentMetadata,
  type PipeTransform,
  UsePipes,
  applyDecorators,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { z } from 'zod';
import { VALIDATE_ONLY } from '../safe-writes/safe-writes.js';
import { ZodValidationPipe } from './zod-validation.pipe.js';

/** An endpoint's contract. Every schema comes from `@app/contracts`. */
export interface EndpointSchemas {
  /** Path parameters, by name. */
  params?: z.ZodObject;
  /** Query parameters, by name. */
  query?: z.ZodObject;
  body?: z.ZodType;
  response: z.ZodType;
}

const Schemas = Reflector.createDecorator<EndpointSchemas>();
const reflector = new Reflector();

/** Validates each input of a handler with the schema its endpoint declares for it. */
class EndpointPipe implements PipeTransform {
  constructor(
    private readonly schemas: EndpointSchemas,
    private readonly handler: string,
  ) {}

  transform(value: unknown, metadata: ArgumentMetadata): unknown {
    // A value the API itself puts on the request, through a decorator of our own.
    if (metadata.type === 'custom') return value;

    const schema = this.schemas[metadata.type === 'param' ? 'params' : metadata.type];
    if (schema === undefined || metadata.data !== undefined) {
      throw new Error(
        `${this.handler} reads a ${metadata.type} that @Endpoint cannot check: declare its schema, and take the whole object, not one field.`,
      );
    }
    return new ZodValidationPipe(schema).transform(
      metadata.type === 'query' ? withoutValidateOnly(value) : value,
      metadata,
    );
  }
}

/** `SafeWrites` has dealt with it, so no endpoint has to declare it. */
function withoutValidateOnly(query: unknown): unknown {
  const fields = Object.entries(query as Record<string, unknown>);
  return Object.fromEntries(fields.filter(([name]) => name !== VALIDATE_ONLY));
}

/**
 * Declares an endpoint's request and response schemas, once. The validation pipe, the response
 * check and the OpenAPI document all read them from here.
 */
export function Endpoint(schemas: EndpointSchemas): MethodDecorator {
  return (target, name, descriptor) => {
    const handler = `${target.constructor.name}.${String(name)}`;
    applyDecorators(Schemas(schemas), UsePipes(new EndpointPipe(schemas, handler)))(
      target,
      name,
      descriptor,
    );
  };
}

/** The schemas a handler declares, if it has any. */
export function schemasOf(handler: Parameters<Reflector['get']>[1]): EndpointSchemas | undefined {
  return reflector.get(Schemas, handler);
}
