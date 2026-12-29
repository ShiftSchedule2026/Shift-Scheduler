import { type LabelTerm, labelTerms } from '@app/contracts';

/**
 * Every data token a template may use (NOTIFICATIONS.md, Placeholders). There is none for an absence
 * reason, a time-off type, a note or pay, and a template with any other token is refused (PRD 11).
 */
export const dataTokens = [
  'company',
  'company_short',
  'product',
  'first_name',
  'person',
  'person2',
  'actor',
  'site',
  'client',
  'position',
  'when',
  'date',
  'time',
  'range',
  'period',
  'count',
  'qualification',
  'expiry',
  'distance',
  'deadline',
  'code',
  'email',
  'link',
] as const;
export type DataToken = (typeof dataTokens)[number];

/** A fact an email lists under its first line, shown when the message has it. */
export type Detail = 'site' | 'position' | 'when' | 'person';

/**
 * The words only an email that belongs to a person has so far (NOTIFICATIONS.md, Sign-in code email).
 * `notification` has no column for them, so a company's message cannot use them yet.
 */
export const accountWords = [
  /** What the inbox shows after the subject. */
  'preview',
  'title',
  /** A second paragraph, which leads to the button. */
  'secondLine',
  /** The same in plain text, where the button's link follows it. */
  'secondLinePlain',
  /** What to do when it was not the person. */
  'safety',
  /** The words in `safety` that are a link. */
  'safetyLink',
  /** `safety` in plain text, where its link follows it. */
  'safetyPlain',
] as const;
export type AccountWords = Partial<Record<(typeof accountWords)[number], string>>;

/** One message of NOTIFICATIONS.md. Its words come from the resource file, with tokens in them. */
export interface MessageDefinition {
  /** Its number in the spec, such as `MSG-08`. */
  id: string;
  /** What `notify` is called with. Null for a message that belongs to a person, not a company. */
  eventType: string | null;
  /** Where it goes now (NOTIFICATIONS.md, Channels by release). The in-app inbox is Release 1's. */
  channels: readonly ('email' | 'sms')[];
  push?: { title: string; body: string };
  sms?: string;
  email?: AccountWords & {
    subject: string;
    /** The push body when left out. */
    firstLine?: string;
    details?: readonly Detail[];
    /** Left out for an email that opens nothing. */
    button?: string;
    /** Why the person cannot turn it off, or how they can. */
    footer: string;
  };
}

/** Every message, by its id. */
export const definedMessages = new Map<string, MessageDefinition>();

/** Registers a message, so that `notify` finds it and the tests check it. Call it in catalogue.ts. */
export function defineMessage(message: MessageDefinition): MessageDefinition {
  const { id, eventType, channels, push, sms, email } = message;
  if (definedMessages.has(id)) throw new Error(`Message ${id} is defined twice.`);
  for (const channel of channels) {
    if (!message[channel]) throw new Error(`Message ${id} has no words for ${channel}.`);
  }
  if (email && !email.firstLine && !push) {
    throw new Error(`Message ${id} has no first line for its email.`);
  }
  if (eventType !== null && accountWords.some((name) => email?.[name] !== undefined)) {
    throw new Error(`Message ${id} has words that only an account email can have.`);
  }
  for (const words of [
    push?.title,
    push?.body,
    sms,
    email?.subject,
    email?.firstLine,
    email?.button,
    email?.footer,
    ...accountWords.map((name) => email?.[name]),
  ]) {
    for (const [token = '', inside = ''] of (words ?? '').matchAll(/\{([^{}]*)\}/g)) {
      const known = inside.startsWith('L:')
        ? labelToken(inside.slice(2))
        : dataTokens.find((name) => name === inside);
      if (!known) throw new Error(`Message ${id} has ${token}, which no message may use.`);
    }
  }
  definedMessages.set(id, message);
  return message;
}

/** What a label token asks for: `Open_shifts` is the plural of `open_shift`, in sentence case. */
export function labelToken(
  name: string,
): { term: LabelTerm; sentence: boolean; plural: boolean } | undefined {
  const lower = name.charAt(0).toLowerCase() + name.slice(1);
  const sentence = lower !== name;
  for (const plural of [false, true]) {
    const wanted = plural ? lower.replace(/s$/, '') : lower;
    const term = labelTerms.find((each) => each === wanted);
    if (term) return { term, sentence, plural };
  }
  return undefined;
}
