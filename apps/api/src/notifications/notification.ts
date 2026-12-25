import type { Instant, PlainDate, TimeZoneId } from '@app/contracts';
import type { Transaction } from '@app/db';

/**
 * What fills a message's data tokens (NOTIFICATIONS.md, Placeholders), as raw values: the renderer
 * writes times and dates, and shortens names. The company's names and the recipient's first name are
 * looked up, so they are not here. Absence reasons, time-off types, notes and pay never are: no
 * message may contain them (PRD 11).
 */
export interface MessageData {
  /** Whom the message is about, full name. */
  person?: string;
  /** A second person, in swaps. */
  person2?: string;
  /** Who made the change. */
  actor?: string;
  site?: string;
  client?: string;
  position?: string;
  qualification?: string;
  /** Such as "420 m". */
  distance?: string;
  /** A label right after it is singular for 1 and plural for any other number. */
  count?: number;
  /** A shift. */
  when?: { start: Instant; end: Instant };
  time?: Instant;
  deadline?: Instant;
  date?: PlainDate;
  expiry?: PlainDate;
  /** First and last day, both included. */
  range?: { from: PlainDate; to: PlainDate };
  period?: { from: PlainDate; to: PlainDate };
  /** The site's zone, for every time above. The company's own when left out. */
  timeZone?: TimeZoneId;
  /** The screen it opens: a path in the web app, starting with a slash. */
  link?: string;
}

export interface NotifyEvent {
  /** The message to send, such as `schedule.published`. Each message has a type of its own. */
  eventType: string;
  /**
   * Names this instance of the event, such as the id of the publish. A person gets at most one
   * message on each channel for the same type and key, however often `notify` is called.
   */
  eventKey: string;
  /** Membership ids, all in the company of `tx`. */
  recipients: readonly string[];
  data: MessageData;
}

/**
 * Signature of `notify`: writes one `notification` row for each recipient and channel, and queues
 * one send job for each, all in the caller's open transaction. Nothing is sent unless it commits.
 *
 * Call it inside `withCompany`. A message that belongs to a person rather than a company, such as a
 * sign-in code, does not go through it.
 */
export type Notify = (tx: Transaction, event: NotifyEvent) => Promise<void>;
