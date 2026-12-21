import type { ProblemIssue } from '@app/contracts';
import type { ArgumentMetadata, PipeTransform } from '@nestjs/common';
import type { z } from 'zod';
import { messages } from '../resources/messages.js';
import { ApiProblem } from './problem.js';

function fieldOf(path: readonly PropertyKey[]): string {
  return path.map(String).join('.');
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Fields the caller sent that the schema dropped: anything in the input that
 * is not in the parsed output. Catches unknown fields at any depth, whatever
 * mode the schema's objects use.
 */
function droppedFields(input: unknown, output: unknown, path: PropertyKey[] = []): string[] {
  if (Array.isArray(input) && Array.isArray(output)) {
    return input.flatMap((item, index) => droppedFields(item, output[index], [...path, index]));
  }
  if (!isPlainObject(input) || !isPlainObject(output)) return [];
  return Object.keys(input).flatMap((key) =>
    Object.hasOwn(output, key)
      ? droppedFields(input[key], output[key], [...path, key])
      : [fieldOf([...path, key])],
  );
}

/**
 * Checks a value against its schema: one issue per field, unknown fields included. `data` is the
 * value as the schema gives it back, without the unknown fields; absent when the value fails.
 */
export function checkSchema<S extends z.ZodType>(
  schema: S,
  value: unknown,
): { issues: ProblemIssue[]; data?: z.output<S> } {
  const result = schema.safeParse(value);
  const issues: ProblemIssue[] = [];
  const seen = new Set<string>();
  const add = (field: string, message: string) => {
    if (seen.has(field)) return;
    seen.add(field);
    issues.push({ field, message });
  };

  if (result.success) {
    for (const field of droppedFields(value, result.data)) {
      add(field, messages.validation.unknownField);
    }
    return { issues, data: result.data };
  }
  for (const issue of result.error.issues) {
    if (issue.code === 'unrecognized_keys') {
      for (const key of issue.keys)
        add(fieldOf([...issue.path, key]), messages.validation.unknownField);
    } else {
      add(fieldOf(issue.path), issue.message);
    }
  }
  return { issues };
}

/**
 * Validates a body, query or params with its Zod schema. A body that fails
 * answers `422 validation_failed`; a query or path parameter of the wrong
 * shape answers `400 bad_request`. Either way `issues` has one entry per field,
 * and unknown fields are rejected, never dropped (PRD 22).
 */
export class ZodValidationPipe<S extends z.ZodType> implements PipeTransform<unknown, z.output<S>> {
  constructor(private readonly schema: S) {}

  transform(value: unknown, metadata: ArgumentMetadata): z.output<S> {
    const { issues, data } = checkSchema(this.schema, value);
    if (issues.length > 0) {
      throw new ApiProblem(metadata.type === 'body' ? 'validation_failed' : 'bad_request', {
        issues,
      });
    }
    return data as z.output<S>;
  }
}
