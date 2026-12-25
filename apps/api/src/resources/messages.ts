import type { ProblemCode } from '@app/contracts';
import en from './en.json' with { type: 'json' };

/** User-facing words for the API, from the resource file (CLAUDE.md rule 8). */
export const messages: typeof en & { problems: Record<ProblemCode, string> } = en;
