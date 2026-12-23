import { expect, type Page, test } from '@playwright/test';

/** Answers in PostHog's place, so no test reaches it. Returns what the page sent. */
async function posthogStub(page: Page) {
  const sent: { url: string; body: string }[] = [];
  await page.route(/posthog\.com/, async (route) => {
    const request = route.request();
    if (request.method() === 'POST') {
      sent.push({ url: request.url(), body: request.postData() ?? '' });
    }
    await route.fulfill({
      json: { status: 1 },
      headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' },
    });
  });
  return sent;
}

test('R0-25.AC3 a component that throws is reported by its route, with nothing searched or typed', async ({
  page,
}) => {
  const sent = await posthogStub(page);
  const refused: string[] = [];
  page.on('console', (message) => {
    if (/Content Security Policy/.test(message.text())) refused.push(message.text());
  });
  await page.goto('/catalogue/broken/inv-8842?search=Niamh');
  await page.getByLabel('Note').fill('Feeling unwell');
  expect(sent).toEqual([]);
  await page.getByRole('button', { name: 'Save and break' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

  await expect.poll(() => sent.length).toBe(1);
  expect(sent[0]?.url).toBe('https://eu.i.posthog.com/i/v0/e/');
  const report = JSON.parse(sent[0]?.body ?? '') as {
    properties: { $exception_list: { type: string; stacktrace: { frames: unknown[] } }[] };
  };
  expect(report).toMatchObject({
    event: '$exception',
    properties: { app: 'web', environment: 'local', route: '/catalogue/broken/[invite]' },
  });
  const [exception] = report.properties.$exception_list;
  expect(exception?.type).toBe('TypeError');
  expect(exception?.stacktrace.frames.length).toBeGreaterThan(0);
  expect(sent[0]?.body).not.toMatch(/Niamh|unwell|inv-8842|localhost/);
  expect(refused).toEqual([]);
});

test('R0-25.AC3 an error on the server is reported there, not again by the browser', async ({
  page,
}) => {
  const sent = await posthogStub(page);
  await page.goto('/catalogue/broken/inv-8842?where=server');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(sent).toEqual([]);
});

test('R0-25.AC3 a page that works sends nothing', async ({ page }) => {
  const sent = await posthogStub(page);
  await page.goto('/catalogue/shell');
  await page.waitForLoadState('networkidle');
  expect(sent).toEqual([]);
});
