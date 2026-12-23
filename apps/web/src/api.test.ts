import { healthResponseSchema, problemCodes } from '@app/contracts';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, request } from './api';
import { connection } from './connection';
import { t } from './resources/t';

const response = healthResponseSchema;
const assign = vi.fn();
const fetched = vi.fn<typeof fetch>();

function answer(status: number, code: string, headers: Record<string, string> = {}) {
  const body = { type: 'x', title: 'Words from the API', status, code, requestId: 'req_7f3a' };
  fetched.mockResolvedValueOnce(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/problem+json', ...headers },
    }),
  );
}

const failure = () =>
  request('/health', { response }).then(
    () => expect.unreachable('the request should fail'),
    (error: unknown) => error as ApiError,
  );

beforeEach(() => {
  vi.stubGlobal('fetch', fetched);
  vi.stubGlobal('window', { location: { pathname: '/sites', search: '?page=2', assign } });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.restoreAllMocks();
  assign.mockReset();
  fetched.mockReset();
});

describe('R0-18 API client', () => {
  it('R0-18.AC4 sends the session cookie and gives back what the contract describes', async () => {
    fetched.mockResolvedValueOnce(Response.json({ status: 'ok', extra: 1 }));
    expect(await request('/health', { response })).toEqual({ status: 'ok' });
    const [url, init] = fetched.mock.calls[0] ?? [];
    expect(url).toBe('http://localhost:3001/health');
    expect(init).toMatchObject({ method: 'GET', credentials: 'include' });
    expect(init?.body).toBeUndefined();
  });

  it('R0-18.AC4 sends a body as JSON, with the caller’s own headers', async () => {
    fetched.mockResolvedValueOnce(Response.json({ status: 'ok' }));
    await request('/v1/sites', {
      response,
      method: 'POST',
      body: { name: 'Westpoint Reception' },
      headers: { 'Idempotency-Key': 'a' },
    });
    expect(fetched.mock.calls[0]?.[1]).toMatchObject({
      method: 'POST',
      body: '{"name":"Westpoint Reception"}',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'a' },
    });
  });

  it('R0-18.AC4 a 401 opens sign-in, with the way back to this page', async () => {
    answer(401, 'not_signed_in');
    expect((await failure()).code).toBe('not_signed_in');
    expect(assign.mock.calls).toEqual([['/sign-in?next=%2Fsites%3Fpage%3D2']]);
  });

  it('R0-18.AC4 a 401 on the sign-in page itself goes nowhere', async () => {
    vi.stubGlobal('window', { location: { pathname: '/sign-in', search: '', assign } });
    answer(401, 'not_signed_in');
    expect((await failure()).code).toBe('not_signed_in');
    expect(assign).not.toHaveBeenCalled();
  });

  it('R0-18.AC4 every code has its own words from the resource file, never the API’s', async () => {
    const words = new Set<string>();
    for (const code of problemCodes) {
      answer(400, code);
      const { message } = await failure();
      expect(message).toBe(t(`problem.${code}`));
      expect(message).not.toBe('Words from the API');
      words.add(message);
    }
    expect(words.size).toBe(problemCodes.length);
  });

  it('R0-18.AC4 keeps the request id, and when to try again from Retry-After', async () => {
    vi.useFakeTimers({ now: Date.UTC(2027, 2, 28, 0, 59) });
    answer(500, 'internal');
    expect(await failure()).toMatchObject({ code: 'internal', requestId: 'req_7f3a' });
    answer(429, 'rate_limited', { 'Retry-After': '90' });
    expect(await failure()).toMatchObject({
      code: 'rate_limited',
      retryAt: Date.UTC(2027, 2, 28, 1, 0, 30),
    });
    for (const header of ['soon', '-5', '']) {
      answer(429, 'rate_limited', { 'Retry-After': header });
      expect((await failure()).retryAt, header).toBeUndefined();
    }
  });

  it.each([
    [401, 'not_signed_in'],
    [403, 'forbidden'],
    [404, 'not_found'],
    [429, 'rate_limited'],
    [502, 'internal'],
  ])('R0-18.AC4 reads a %i that is not Problem Details as %s', async (status, code) => {
    fetched.mockResolvedValueOnce(new Response('<html>Bad gateway</html>', { status }));
    expect(await failure()).toMatchObject({ code, requestId: undefined });
  });

  it('R0-18.AC4 no answer at all is a connection problem, and is reported as one', async () => {
    const lost = vi.spyOn(connection, 'lost').mockImplementation(() => undefined);
    fetched.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    const error = await failure();
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ code: 'network', message: t('problem.network') });
    expect(lost).toHaveBeenCalledOnce();
  });
});
