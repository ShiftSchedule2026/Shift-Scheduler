import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Call } from './sign-in.js';

/** The parts of a request that signing in needs, and no more. */
export function callFrom(req: IncomingMessage, clientIp: (req: IncomingMessage) => string): Call {
  const { cookie, authorization, 'user-agent': userAgent } = req.headers;
  const headers = new Headers();
  if (cookie !== undefined) headers.set('cookie', cookie);
  if (authorization !== undefined) headers.set('authorization', authorization);
  return { headers, ipAddress: clientIp(req), userAgent: userAgent?.slice(0, 500) ?? null };
}

/** Sets or clears the caller's cookies, in place of any set earlier in the same call. */
export function passCookies(res: ServerResponse, headers: Headers): void {
  const cookies = headers.getSetCookie();
  if (cookies.length > 0) res.setHeader('Set-Cookie', cookies);
}
