import { describe, expect, it } from 'vitest';
import { contentSecurityPolicy } from './csp';

const directives = (policy: string) =>
  new Map(
    policy.split('; ').map((directive): [string, string[]] => {
      const [name = '', ...sources] = directive.split(' ');
      return [name, sources];
    }),
  );

describe('R0-18 Content Security Policy', () => {
  it('R0-18.AC6 allows scripts only from this app and PostHog, and no eval', () => {
    const policy = contentSecurityPolicy('abc', false);
    expect(directives(policy).get('script-src')).toEqual([
      "'self'",
      "'nonce-abc'",
      'https://eu-assets.i.posthog.com',
    ]);
    expect(policy).not.toContain('unsafe-eval');
    expect(policy).not.toContain('*');
  });

  it('R0-18.AC6 refuses frames, plugins and a changed base address, and calls only the API and PostHog', () => {
    const policy = directives(contentSecurityPolicy('abc', false));
    expect(policy.get('default-src')).toEqual(["'self'"]);
    expect(policy.get('frame-ancestors')).toEqual(["'none'"]);
    expect(policy.get('object-src')).toEqual(["'none'"]);
    expect(policy.get('base-uri')).toEqual(["'none'"]);
    expect(policy.get('connect-src')).toEqual([
      "'self'",
      'http://localhost:3001',
      'https://eu.i.posthog.com',
      'https://eu-assets.i.posthog.com',
    ]);
  });

  it('R0-18.AC6 allows eval only in `next dev`, which needs it', () => {
    expect(contentSecurityPolicy('abc', true)).toContain("'unsafe-eval'");
  });
});
