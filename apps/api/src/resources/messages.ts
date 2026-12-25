import type { ProblemCode } from '@app/contracts';
import en from './en.json' with { type: 'json' };

/** User-facing words for the API, from the resource file (CLAUDE.md rule 8). */
export const messages: {
  problems: Record<ProblemCode, string>;
  validation: { unknownField: string; cursor: string };
  /** The product's name. The one place it is written. */
  product: string;
  /** A first and a last day. */
  days: string;
  /** What every email says around its own words (NOTIFICATIONS.md, Email layout). */
  email: typeof en.email;
  /** Each message's own words, by its id. */
  notifications: typeof en.notifications;
} = en;
