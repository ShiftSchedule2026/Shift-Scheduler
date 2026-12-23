import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakePageErrors, reportPageError } from './browser-errors.js';

const context = { key: 'phc_x', environment: 'staging', release: 'fa3ce4d', route: '/people/[id]' };
const page = 'https://app.example.com/people/42?search=Niamh';

function thrown(stack: string) {
  const error = new TypeError('Could not save "Feeling unwell"');
  error.stack = stack;
  return error;
}

interface Body {
  properties: {
    $exception_list: { stacktrace: { frames: Record<string, unknown>[] } }[];
  };
}

/** Reports the error, and gives what PostHog would have got. */
async function sent(error: unknown) {
  const fetched = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}'));
  await reportPageError(error, context);
  const [url, options] = fetched.mock.calls[0] ?? [];
  const text = options?.body as string;
  const body = JSON.parse(text) as Body;
  return {
    url,
    options,
    text,
    body,
    frames: body.properties.$exception_list[0]?.stacktrace.frames,
  };
}

afterEach(() => {
  vi.restoreAllMocks();
  fakePageErrors.length = 0;
});

describe('R0-25 page errors', () => {
  it('R0-25.AC3 holds the route, the version and the script, and nothing of the page', async () => {
    const chrome = `TypeError: Could not save "Feeling unwell"
    at save (https://app.example.com/_next/static/chunks/a1.js?dpl=1:1:200)
    at async Object.onSubmit (https://app.example.com/_next/static/chunks/b2.js:3:4)
    at ${page}:12:3`;
    const { url, options, text, body, frames } = await sent(thrown(chrome));
    expect(url).toBe('https://eu.i.posthog.com/i/v0/e/');
    expect(options).toMatchObject({ credentials: 'omit', referrerPolicy: 'no-referrer' });
    expect(body).toMatchObject({
      api_key: 'phc_x',
      event: '$exception',
      properties: {
        app: 'web',
        environment: 'staging',
        release: 'fa3ce4d',
        route: '/people/[id]',
        $issue_name: '[staging] web: TypeError',
        $process_person_profile: false,
      },
    });
    expect(text).not.toMatch(/Niamh|unwell|example\.com|\/42/);
    expect(frames).toMatchObject([
      { function: 'Object.onSubmit', filename: 'chunks/b2.js', lineno: 3, colno: 4 },
      { function: 'save', filename: 'chunks/a1.js', lineno: 1, colno: 200 },
    ]);
  });

  it('R0-25.AC3 reads the stack of Safari and Firefox', async () => {
    const { frames, text } = await sent(
      thrown(`save@https://app.example.com/_next/static/chunks/a1.js:1:200
https://app.example.com/_next/static/chunks/b2.js:3:4
global code@${page}:12:3`),
    );
    expect(frames).toMatchObject([
      { function: '?', filename: 'chunks/b2.js' },
      { function: 'save', filename: 'chunks/a1.js' },
    ]);
    expect(text).not.toContain('Niamh');
  });

  it('R0-25.AC3 takes anything thrown, and never fails itself', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));
    for (const thing of ['Feeling unwell', undefined, new Error('x')]) {
      await expect(reportPageError(thing, context)).resolves.toBeUndefined();
    }
  });

  it('R0-25.AC3 with no key, a report stays in memory', async () => {
    const fetched = vi.spyOn(globalThis, 'fetch');
    await reportPageError(new Error('x'), { ...context, key: undefined });
    expect(fakePageErrors).toHaveLength(1);
    expect(fetched).not.toHaveBeenCalled();
  });
});
