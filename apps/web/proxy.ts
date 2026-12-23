import { type NextRequest, NextResponse } from 'next/server';
import { contentSecurityPolicy } from './src/csp';

/** Gives every page its own Content Security Policy. Next.js reads the nonce from the request. */
export function proxy(request: NextRequest) {
  const policy = contentSecurityPolicy(
    btoa(crypto.randomUUID()),
    process.env.NODE_ENV === 'development',
  );
  const headers = new Headers(request.headers);
  headers.set('Content-Security-Policy', policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set('Content-Security-Policy', policy);
  return response;
}

export const config = { matcher: '/((?!_next/static/).*)' };
