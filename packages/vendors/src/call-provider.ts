/** What a provider did with a message: took it under this id, or refused it for good. */
export type Answer = { id: string } | { refused: true };

/** Hands one message to a provider. Throws when trying again later may work. */
export type Deliver<Message> = (message: Message) => Promise<Answer>;

const timeoutMs = 10_000;

interface Call {
  provider: string;
  url: string;
  headers: Record<string, string>;
  body: object;
  /** The provider's id for the message, from its answer. */
  idOf: (answer: Record<string, unknown>) => unknown;
  /** Whether an error is about this message, so that trying again can never work. */
  isPermanent: (status: number, code: string) => boolean;
  /** Only tests change it. */
  waitMs?: number | undefined;
}

/**
 * Sends one message. Anything not known to be permanent throws: a timeout, a busy provider, but
 * also a wrong key or no credit, which a founder can mend before the job runs out of tries.
 * Errors name the provider's code and never its message, which can quote the address.
 */
export async function callProvider(call: Call): Promise<Answer> {
  const { provider, url, headers, body, idOf, isPermanent, waitMs = timeoutMs } = call;
  let status: number;
  let answer: Record<string, unknown>;
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(waitMs),
    });
    status = response.status;
    answer = parsed(await response.text());
  } catch (error) {
    const why = error instanceof Error ? error.name : 'unknown';
    throw new Error(`${provider} could not be reached (${why}).`, { cause: error });
  }

  const id = idOf(answer);
  if (status < 300 && (typeof id === 'string' || typeof id === 'number')) return { id: String(id) };

  const named = answer['name'] ?? answer['code'];
  const code = typeof named === 'string' && /^[\w -]{1,60}$/.test(named) ? named : 'no code';
  const what = `${provider} answered ${status} (${code})`;
  if (!isPermanent(status, code)) throw new Error(`${what}.`);
  console.warn(`${what}: the message is not tried again.`);
  return { refused: true };
}

/** The answer's JSON object, or nothing: a proxy in front of a provider can answer with a page. */
function parsed(text: string): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(text);
    return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}
