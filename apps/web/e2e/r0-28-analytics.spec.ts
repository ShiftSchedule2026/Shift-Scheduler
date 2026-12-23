import { gunzipSync } from 'node:zlib';
import { expect, type Page, test } from '@playwright/test';

/** Answers in PostHog's place, so no test reaches it. Returns what the page asked and sent. */
async function posthogStub(page: Page) {
  const requests: string[] = [];
  const bodies: string[] = [];
  await page.route(/posthog\.com/, async (route) => {
    const request = route.request();
    requests.push(request.url());
    const body = request.postDataBuffer();
    if (body) bodies.push((body[0] === 0x1f ? gunzipSync(body) : body).toString('utf8'));
    await route.fulfill({
      json: { status: 1 },
      headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' },
    });
  });
  return { requests, bodies };
}

/** PostHog drops events from automated browsers, so the test's looks like a person's. */
async function lookLikeAPerson(page: Page) {
  const agent = (await page.evaluate(() => navigator.userAgent)).replace('Headless', '');
  await page.addInitScript((userAgent) => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false });
    Object.defineProperty(navigator, 'userAgent', { get: () => userAgent });
    Object.defineProperty(navigator, 'userAgentData', { get: () => undefined });
  }, agent);
}

/** The scripts the page loaded that hold PostHog's code. */
function watchScripts(page: Page) {
  const loaded: Promise<string | undefined>[] = [];
  page.on('response', (response) => {
    if (!/\.js(\?|$)/.test(response.url())) return;
    loaded.push(
      response
        .text()
        .then((source) =>
          source.includes('$process_person_profile') ? response.url() : undefined,
        ),
    );
  });
  return async () => (await Promise.all(loaded)).filter((url) => url !== undefined);
}

test('R0-28.AC6 a page before sign-in loads no analytics', async ({ page }) => {
  const { requests } = await posthogStub(page);
  const analyticsScripts = watchScripts(page);
  await page.goto('/catalogue/signed-out');
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.waitForLoadState('networkidle');
  expect(await analyticsScripts()).toEqual([]);
  expect(requests).toEqual([]);
});

test('R0-28.AC6 a signed-in page sends its own event, and no replay, click or typed text', async ({
  page,
}) => {
  await lookLikeAPerson(page);
  const { requests, bodies } = await posthogStub(page);
  const refused: string[] = [];
  page.on('console', (message) => {
    if (/Content Security Policy/.test(message.text())) refused.push(message.text());
  });
  const analyticsScripts = watchScripts(page);
  await page.goto('/catalogue/analytics?search=Niamh');
  // Proves that the test above looks for the right thing.
  await expect.poll(async () => (await analyticsScripts()).length).toBeGreaterThan(0);

  await page.getByLabel('Find an officer').fill('Niamh Kelly');
  await page.getByRole('button', { name: 'Search' }).click();
  await page.getByRole('button', { name: 'Send an event' }).click();
  await expect.poll(() => bodies.length, { timeout: 10_000 }).toBeGreaterThan(0);
  // Leaving the page sends whatever still waits.
  await page.goto('/catalogue/signed-out');
  await page.waitForLoadState('networkidle');

  const sent = bodies.join('\n');
  expect(sent.match(/"event":"[^"]*"/g)).toEqual(['"event":"shift_worked"']);
  expect(sent).toContain('"clockedIn":true');
  expect(sent).toContain('"companyId":"00000000-0000-4000-8000-00000000c001"');
  expect(sent).not.toMatch(/Niamh|\$current_url|\$snapshot|\$autocapture|catalogue/);
  // To the EU, and only to where events go: no recorder or other script is fetched.
  for (const url of requests) expect(url).toMatch(/^https:\/\/eu\.i\.posthog\.com\/(e|i)\//);
  expect(refused).toEqual([]);
  // Nothing is stored in the browser about the person.
  expect(
    await page.evaluate(() => JSON.stringify([{ ...localStorage }, document.cookie])),
  ).not.toMatch(/ph_|posthog/);
});
