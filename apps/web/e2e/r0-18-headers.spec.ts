import { expect, test } from '@playwright/test';

// Against the built app, as CI has no preview to ask yet.
const paths = ['/', '/nowhere', '/catalogue/shell'];

test('R0-18.AC6 every page has the security headers', async ({ request }) => {
  const nonces = new Set<string>();
  for (const path of [...paths, '/']) {
    const headers = (await request.get(path)).headers();
    const policy = new Map(
      (headers['content-security-policy'] ?? '').split('; ').map((directive) => {
        const [name = '', ...sources] = directive.split(' ');
        return [name, sources];
      }),
    );
    const scripts = policy.get('script-src') ?? [];
    expect(scripts, path).toEqual([
      "'self'",
      expect.stringMatching(/^'nonce-[\w+/=]{40,}'$/),
      'https://eu-assets.i.posthog.com',
    ]);
    nonces.add(scripts[1] ?? '');
    expect(policy.get('default-src'), path).toEqual(["'self'"]);
    expect(policy.get('frame-ancestors'), path).toEqual(["'none'"]);
    expect(headers['strict-transport-security'], path).toBe('max-age=63072000; includeSubDomains');
    expect(headers['x-frame-options'], path).toBe('DENY');
    expect(headers['x-content-type-options'], path).toBe('nosniff');
    expect(headers['referrer-policy'], path).toBe('no-referrer');
    expect(headers['x-powered-by'], path).toBeUndefined();
  }
  // A nonce that repeats could be guessed.
  expect(nonces.size).toBe(paths.length + 1);
});

test('R0-18.AC6 the app itself runs under the policy, and an inline script does not', async ({
  page,
}) => {
  const refused: string[] = [];
  page.on('console', (message) => {
    if (/Content Security Policy/.test(message.text())) refused.push(message.text());
  });
  for (const path of [...paths, '/catalogue']) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
  }
  expect(refused).toEqual([]);
  const ran = await page.evaluate(() => {
    const script = document.createElement('script');
    script.textContent = 'window.injected = true';
    document.body.append(script);
    return 'injected' in window;
  });
  expect(ran).toBe(false);
  await expect.poll(() => refused.length).toBeGreaterThan(0);
});

test('R0-18.AC6 a page that does not exist answers 404', async ({ request }) => {
  expect((await request.get('/nowhere')).status()).toBe(404);
});
