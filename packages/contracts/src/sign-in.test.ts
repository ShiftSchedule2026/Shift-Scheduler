import { describe, expect, it } from 'vitest';
import {
  emailCodeRequestSchema,
  signInRequestSchema,
  signInResponseSchema,
  signUpRequestSchema,
} from './index.js';

const email = 'niamh.kelly@example.com';
const issues = (result: ReturnType<typeof signUpRequestSchema.safeParse>) =>
  result.error?.issues.map(({ path, message }) => [path.join('.'), message]);

describe('R0-09 sign-in contracts', () => {
  it('R0-09.AC2 a new password has 12 to 128 characters, and the message says so', () => {
    const signUp = (password?: string) => signUpRequestSchema.safeParse({ email, password });
    expect(signUp('a'.repeat(12)).success).toBe(true);
    expect(signUp('a'.repeat(128)).success).toBe(true);
    for (const short of [undefined, '', 'a'.repeat(11)]) {
      expect(issues(signUp(short))).toEqual([['password', 'Use at least 12 characters']]);
    }
    expect(issues(signUp('a'.repeat(129)))).toEqual([['password', 'Use 128 characters or fewer']]);
  });

  it('R0-09.AC4 signing in takes a password of any length, so an old rule locks nobody out', () => {
    expect(signInRequestSchema.safeParse({ email, password: 'short' }).success).toBe(true);
  });

  it('R0-09.AC1 a code is exactly six digits', () => {
    expect(emailCodeRequestSchema.safeParse({ code: '048291' }).success).toBe(true);
    for (const code of ['48291', '0482911', '04829a', '٠٤٨٢٩١']) {
      expect(emailCodeRequestSchema.safeParse({ code }).success).toBe(false);
    }
  });

  it('R0-09.AC1 a right password answers either signed in, or that a code comes next', () => {
    const personId = '0190a8c0-1111-7000-8000-000000000001';
    for (const answer of [
      { status: 'signed_in', personId, email },
      { status: 'code_needed', codeFor: 'sign_up' },
      { status: 'code_needed', codeFor: 'sign_in' },
    ]) {
      expect(signInResponseSchema.parse(answer)).toEqual(answer);
    }
  });
});
