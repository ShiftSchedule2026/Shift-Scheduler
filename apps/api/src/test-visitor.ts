import type { SeedMember } from '@app/db/seed';
import { fakeMessages } from '@app/vendors/messages';
import { expect, vi } from 'vitest';

// For the tests of signing in (R0-09, R0-10, R0-11), and of whoever is signed in (R0-15).

export const webOrigin = 'https://app.example.test';
export const stepCookie = '__Secure-sign_in_step';
export const deviceCookie = '__Secure-device';
export const sessionCookie = '__Secure-better-auth.session_token';

export type Body = Record<string, unknown> & { issues?: { field: string; message: string }[] };

export interface Reply {
  status: number;
  body: Body;
  headers: Headers;
}

/** The answer without what differs on every call. */
export const answer = ({ status, body }: Reply) => ({
  status,
  body: { ...body, requestId: undefined },
});

/** One browser, or with `origin: null` a client that is not one. It keeps its cookies. */
export function visitor(url: string, origin: string | null = webOrigin) {
  const cookies = new Map<string, string>();
  async function call(method: string, path: string, body?: object, extra = {}): Promise<Reply> {
    const cookie = [...cookies].map(([name, value]) => `${name}=${value}`).join('; ');
    const response = await fetch(`${url}/v1/${path}`, {
      method,
      headers: {
        'User-Agent': 'Test browser',
        ...(origin === null ? {} : { Origin: origin }),
        ...(cookie ? { Cookie: cookie } : {}),
        ...extra,
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    for (const line of response.headers.getSetCookie()) {
      const [, name = '', value = ''] = /^([^=]+)=([^;]*)/.exec(line) ?? [];
      if (/max-age=0/i.test(line)) cookies.delete(name);
      else cookies.set(name, value);
    }
    return {
      status: response.status,
      body: (await response.json()) as Body,
      headers: response.headers,
    };
  }
  return {
    cookies,
    /** Any call under `/v1/`. */
    call,
    post: (path: string, body?: object, extra?: object) =>
      call('POST', `auth/${path}`, body, extra),
    session: (extra?: object) => call('GET', 'auth/session', undefined, extra),
  };
}

/** Signs a seed person in on a new device: their password, then the emailed code. */
export async function signInAs({ email }: SeedMember, password: string, url: string) {
  const browser = visitor(url);
  const sent = () => fakeMessages.emails.filter(({ to }) => to === email);
  const before = sent().length;
  const asked = await browser.post('sign-in', { email, password });
  expect(asked.body).toMatchObject({ status: 'code_needed' });
  await vi.waitFor(() => expect(sent()).toHaveLength(before + 1), { timeout: 5000 });
  const code = /^\d{6}/.exec(sent().at(-1)?.subject ?? '')?.[0] ?? '';
  const entered = await browser.post('sign-in/code', { code });
  expect(entered.body).toMatchObject({ status: 'signed_in' });
  return browser;
}
