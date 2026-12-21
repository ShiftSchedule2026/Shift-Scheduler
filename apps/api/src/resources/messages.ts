import type { ProblemCode } from '@app/contracts';
import en from './en.json' with { type: 'json' };

/** User-facing words for the API, from the resource file (CLAUDE.md rule 8). */
export const messages: {
  problems: Record<ProblemCode, string>;
  validation: { unknownField: string; cursor: string };
} = en;
