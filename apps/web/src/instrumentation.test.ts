import { fakeMonitoring } from '@app/vendors';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { onRequestError } from '../instrumentation';

afterEach(() => vi.unstubAllEnvs());

describe('R0-25 errors while the server makes a page', () => {
  it('R0-25.AC3 are reported with the route, not the address', async () => {
    vi.stubEnv('NEXT_RUNTIME', 'nodejs');
    await onRequestError(
      new Error('Could not show "Feeling unwell"'),
      { path: '/people/42?search=Niamh', method: 'GET', headers: { cookie: 'session=abc' } },
      {
        routerKind: 'App Router',
        routePath: '/people/[id]',
        routeType: 'render',
        revalidateReason: undefined,
      },
    );
    await fakeMonitoring.flush();
    expect(fakeMonitoring.errors).toHaveLength(1);
    expect(fakeMonitoring.errors[0]).toMatchObject({ app: 'web', route: '/people/[id]' });
    const [exception] = fakeMonitoring.errors[0]?.['$exception_list'] as { value: string }[];
    expect(exception?.value).toMatch(/^Message left out/);
    // Without the source code around the error, which here is this test.
    const report = JSON.stringify(fakeMonitoring.errors, (key, value: unknown) =>
      key.endsWith('context') || key === 'context_line' ? undefined : value,
    );
    expect(report).not.toMatch(/Niamh|session=abc/);
  });
});
