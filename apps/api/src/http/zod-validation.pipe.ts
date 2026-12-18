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
 * Validates a body, query or params with its Zod schema. A body that fails
 * answers `422 validation_failed`; a query or path parameter of the wrong
 * shape answers `400 bad_request`. Either way `issues` has one entry per field,
 * and unknown fields are rejected, never dropped (PRD 22).
 */
export class ZodValidationPipe<S extends z.ZodType> implements PipeTransform<unknown, z.output<S>> {
  constructor(private readonly schema: S) {}

  transform(value: unknown, metadata: ArgumentMetadata): z.output<S> {
    const result = this.schema.safeParse(value);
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
      if (issues.length === 0) return result.data;
    } else {
      for (const issue of result.error.issues) {
        if (issue.code === 'unrecognized_keys') {
          for (const key of issue.keys)
            add(fieldOf([...issue.path, key]), messages.validation.unknownField);
        } else {
          add(fieldOf(issue.path), issue.message);
        }
      }
    }

    throw new ApiProblem(metadata.type === 'body' ? 'validation_failed' : 'bad_request', {
      issues,
    });
  }
}
