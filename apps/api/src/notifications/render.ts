import {
  type CompanySettings,
  type EmailParts,
  formatDateTime,
  formatDay,
  formatRange,
  formatTime,
  type HourCycle,
  label,
  type TimeZoneId,
} from '@app/contracts';
import { gsm7Length, smsLimit } from '@app/vendors/messages';
import { messages } from '../resources/messages.js';
import {
  type AccountWords,
  accountWords,
  type DataToken,
  dataTokens,
  type Detail,
  labelToken,
  type MessageDefinition,
} from './define-message.js';
import type { MessageData } from './notification.js';
import { plainSms } from './plain-sms.js';

export interface RenderCompany {
  name: string;
  settings: Pick<CompanySettings, 'labels'>;
  timeZone: TimeZoneId;
}

export interface RenderContext {
  /** Null for a message that belongs to a person. */
  company: RenderCompany | null;
  /** The recipient's, as the company knows them. */
  firstName?: string;
  data: MessageData;
  /** Only for a message that belongs to a person: `notify` never carries a code. */
  code?: string | undefined;
  /** The address of the login, for a message that belongs to a person. */
  email?: string | undefined;
  /** The whole address behind `data.link`, for an SMS. In an account email, what its link opens. */
  url?: string | undefined;
}

/** A message's words with everything filled in, as plain text. */
export interface RenderedMessage {
  push?: { title: string; body: string };
  sms?: string;
  email?: AccountWords & { subject: string; firstLine: string; code?: string; parts: EmailParts };
}

type Values = Partial<Record<DataToken, string>>;

/** Until people can choose one (NOTIFICATIONS.md rule 3). */
const hourCycle: HourCycle = '24h';

/** NOTIFICATIONS.md rule 6. */
const limits = { pushTitle: 30, pushBody: 150, subject: 78 };
const shortest = 12;
const shortenedInOrder = [
  'site',
  'position',
  'person',
  'person2',
  'actor',
  'qualification',
  'client',
] as const satisfies readonly DataToken[];
const names: readonly DataToken[] = ['person', 'person2', 'actor'];

/** Fills a message's words. The same input always gives the same words. */
export function render(message: MessageDefinition, context: RenderContext): RenderedMessage {
  const { company, data, code, url } = context;
  const values = valuesOf(context);
  const fill = (words: string, given = values) => fillTokens(message.id, words, given, context);
  const fit = (words: string, limit: number) =>
    shorten(
      values,
      (given) => fill(words, given),
      limit,
      '…',
      (text) => text.length,
    );

  const { push, sms, email } = message;
  const rendered: RenderedMessage = {};
  if (push) {
    rendered.push = {
      title: fit(push.title, limits.pushTitle),
      body: fit(push.body, limits.pushBody),
    };
  }
  if (sms) {
    // Made plain before it is measured: "ß" becomes two letters.
    rendered.sms = shorten(
      mapValues(values, plainSms),
      (given) => plainSms(fill(sms, given)),
      smsLimit,
      '...',
      (text) => gsm7Length(text) ?? Infinity,
    );
  }
  if (email) {
    const { from, partOf, contact, noReply, details } = messages.email;
    if ((email.button || email.safetyLink) && !(data.link ?? url)) {
      throw new Error(`Message ${message.id} needs {link}.`);
    }
    const shown = (email.details ?? []).filter((detail: Detail) => values[detail] !== undefined);
    const account: AccountWords = {};
    for (const name of accountWords) {
      const words = email[name];
      if (words !== undefined) account[name] = fill(words);
    }
    rendered.email = {
      ...account,
      ...(code === undefined ? {} : { code }),
      subject: fit(email.subject, limits.subject),
      // An email has room, so nothing in it is cut.
      firstLine: fill(email.firstLine ?? push?.body ?? ''),
      parts: {
        fromName: company ? fill(from) : messages.product,
        header: company?.name ?? messages.product,
        details: shown.map((detail: Detail) => ({
          label: fill(details[detail]),
          value: values[detail] ?? '',
        })),
        button: email.button ? fill(email.button) : null,
        footer: company
          ? [fill(partOf), fill(email.footer), fill(contact)]
          : [fill(email.footer), noReply],
      },
    };
  }
  return rendered;
}

function valuesOf({ company, firstName, data, code, email, url }: RenderContext): Values {
  const zone = data.timeZone ?? company?.timeZone ?? 'UTC';
  const given: Partial<Record<DataToken, string | undefined>> = {
    company: company?.name,
    company_short: company ? shortName(company.name) : undefined,
    product: messages.product,
    first_name: firstName,
    person: data.person,
    person2: data.person2,
    actor: data.actor,
    site: data.site,
    client: data.client,
    position: data.position,
    qualification: data.qualification,
    distance: data.distance,
    count: data.count?.toString(),
    when: data.when && formatRange(data.when.start, data.when.end, zone, hourCycle),
    time: data.time && formatTime(data.time, zone, hourCycle),
    deadline: data.deadline && formatDateTime(data.deadline, zone, hourCycle),
    date: data.date && formatDay(data.date),
    expiry: data.expiry && formatDay(data.expiry),
    range: data.range && days(data.range, true),
    period: data.period && days(data.period, false),
    code,
    email,
    link: url,
  };
  return Object.fromEntries(Object.entries(given).filter(([, value]) => value !== undefined));
}

const days = ({ from, to }: NonNullable<MessageData['range']>, weekday: boolean) =>
  messages.days
    .replace('{from}', formatDay(from, { weekday }))
    .replace('{to}', formatDay(to, { weekday }));

/** The company's name cut at a word to 15 characters, until it can set a short name of its own. */
function shortName(name: string): string {
  if (name.length <= 15) return name;
  const cut = name.slice(0, 16);
  return cut.includes(' ') ? cut.slice(0, cut.lastIndexOf(' ')).trimEnd() : name.slice(0, 15);
}

/** Replaces each token once, so braces inside a value stay as they are. */
function fillTokens(id: string, words: string, values: Values, context: RenderContext): string {
  const settings = context.company?.settings ?? { labels: {} };
  const labelFor = (name: string, count?: number): string => {
    const token = labelToken(name);
    if (!token) throw new Error(`Message ${id} has {L:${name}}, which no message may use.`);
    const { term, sentence, plural } = token;
    if (!sentence) {
      const form = plural ? 'plural' : 'lower';
      return label(settings, term, count === undefined ? { form } : { form, count });
    }
    // The sentence form is singular on its own, and plural for any count but 1.
    return label(settings, term, { form: 'sentence', count: count ?? (plural ? 2 : 1) });
  };
  return words.replace(
    /\{count\} \{L:(\w+)\}|\{L:(\w+)\}|\{([^{}]*)\}/g,
    (_token, counted?: string, labelled?: string, name = '') => {
      if (counted) {
        if (context.data.count === undefined) throw new Error(`Message ${id} needs {count}.`);
        return `${context.data.count} ${labelFor(counted, context.data.count)}`;
      }
      if (labelled) return labelFor(labelled);
      const token = dataTokens.find((each) => each === name);
      if (!token) throw new Error(`Message ${id} has {${name}}, which no message may use.`);
      const value = values[token];
      if (value === undefined) throw new Error(`Message ${id} needs {${name}}.`);
      return value;
    },
  );
}

/**
 * Fills a text, cutting values one character at a time in rule 6's order until it fits. When all are
 * at their shortest and it is still too long, the text itself is cut.
 */
function shorten(
  values: Values,
  fill: (values: Values) => string,
  limit: number,
  dots: string,
  lengthOf: (text: string) => number,
): string {
  const given = { ...values };
  let text = fill(given);
  for (const token of shortenedInOrder) {
    for (const shorter of shorterForms(given[token] ?? '', dots, names.includes(token))) {
      if (lengthOf(text) <= limit) return text;
      given[token] = shorter;
      text = fill(given);
    }
  }
  while (lengthOf(text) > limit) {
    const kept = [...text.slice(0, text.endsWith(dots) ? -dots.length : undefined)];
    text = kept.slice(0, -1).join('') + dots;
  }
  return text;
}

/** Each shorter way to write a value, longest first. A name first loses all but its initial. */
function* shorterForms(value: string, dots: string, isName: boolean): Generator<string> {
  let start = value;
  if (isName) {
    const [first = '', ...rest] = value.split(/\s+/);
    const initial = [...(rest.at(-1) ?? '')][0];
    if (initial) yield (start = `${first} ${initial}`);
  }
  for (let length = start.length - 1; length >= shortest; length--) {
    const cut = start.slice(0, length - dots.length).trimEnd() + dots;
    if (cut.length >= shortest) yield cut;
  }
}

const mapValues = (values: Values, change: (value: string) => string): Values =>
  Object.fromEntries(Object.entries(values).map(([token, value]) => [token, change(value)]));
