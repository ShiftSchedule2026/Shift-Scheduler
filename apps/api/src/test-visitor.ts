// For the tests of signing in (R0-09, R0-10, R0-11).

export const webOrigin = 'https://app.example.test';
export const stepCookie = '__Secure-sign_in_step';
export const deviceCookie = '__Secure-device';
export const sessionCookie = '__Secure-better-auth.session_token';

export type Body = Record<string, unknown> & { issues?: { field: string; message: string }[] };

interface Reply {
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
    const response = await fetch(`${url}/v1/auth/${path}`, {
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
    post: (path: string, body?: object, extra?: object) => call('POST', path, body, extra),
    session: (extra?: object) => call('GET', 'session', undefined, extra),
  };
}
