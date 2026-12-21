import { saveLabelsSchema } from '@app/contracts';
import { describe, expect, it } from 'vitest';
import { ApiProblem } from './http/problem.js';
import { ZodValidationPipe } from './http/zod-validation.pipe.js';

describe('R0-23 saving labels through the API', () => {
  it.each([
    ['a form over 30 characters', { worker: { singular: 'x'.repeat(31) } }, ['worker.singular']],
    [
      'two terms with one name',
      { worker: { singular: 'Guard' }, manager: { singular: 'guard' } },
      ['worker.singular', 'manager.singular'],
    ],
    ['a reserved word', { shift: { plural: 'Published' } }, ['shift.plural']],
    ['a term that cannot be renamed', { owner: { singular: 'Boss' } }, ['owner']],
  ])('R0-23.AC5 answers validation_failed naming the term for %s', (_case, body, fields) => {
    const pipe = new ZodValidationPipe(saveLabelsSchema);
    let refused: unknown;
    try {
      pipe.transform(body, { type: 'body' });
    } catch (error) {
      refused = error;
    }
    expect(refused).toBeInstanceOf(ApiProblem);
    const { code, options } = refused as ApiProblem;
    expect(code).toBe('validation_failed');
    expect(options.issues?.map((issue) => issue.field)).toEqual(fields);
  });
});
