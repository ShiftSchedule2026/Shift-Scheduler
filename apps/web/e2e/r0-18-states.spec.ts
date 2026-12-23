import { expect, type Page, test } from '@playwright/test';
import { seriousIssues } from './checks';

const health = 'http://localhost:3001/health';
const requestPage = '/catalogue/request';
const cors = {
  'access-control-allow-origin': 'http://localhost:3100',
  'access-control-allow-credentials': 'true',
  'access-control-expose-headers': 'Retry-After',
};

/** Plays the API: answers every call with this, until it is called again. */
async function api(page: Page, status: number, code?: string, headers = {}) {
  await page.unroute(health);
  await page.route(health, (route) =>
    route.fulfill({
      status,
      headers: { ...cors, ...headers },
      contentType: code ? 'application/problem+json' : 'application/json',
      body: JSON.stringify(
        code
          ? { type: 'x', title: 'Words from the API', status, code, requestId: 'req_7f3a' }
          : { status: 'ok' },
      ),
    }),
  );
}

const answered = (page: Page) => page.getByText('The API answered: ok');
const strip = (page: Page) => page.locator('[data-state="down"]');

for (const path of [
  '/',
  '/nowhere',
  '/catalogue/shell',
  '/catalogue/signed-out',
  '/catalogue/states/loading',
  '/catalogue/states/empty',
  '/catalogue/states/error',
  '/catalogue/states/error-with-reference',
  '/catalogue/states/offline',
  '/catalogue/states/no-permission',
  '/catalogue/states/not-found',
]) {
  test(`R0-18.AC2 axe finds no serious or critical issue on ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    expect(await page.title()).not.toBe('');
    expect(await seriousIssues(page)).toEqual([]);
  });
}

test('R0-18.AC2 axe finds no serious or critical issue on the wait message or the strip', async ({
  page,
  context,
}) => {
  await api(page, 429, 'rate_limited', { 'Retry-After': '700' });
  await page.goto(requestPage);
  await expect(page.getByRole('heading', { name: 'Too many requests' })).toBeVisible();
  expect(await seriousIssues(page)).toEqual([]);
  await context.setOffline(true);
  await expect(strip(page)).toBeVisible();
  expect(await seriousIssues(page)).toEqual([]);
  await context.setOffline(false);
  await expect(page.getByText('You’re back online.')).toBeVisible();
  expect(await seriousIssues(page)).toEqual([]);
});

test('R0-18.AC2 not found and no permission put focus on their title', async ({ page }) => {
  for (const path of ['/nowhere', '/catalogue/states/no-permission']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
    await expect(page.getByRole('link', { name: 'Go to the home page' })).toHaveAttribute(
      'href',
      '/',
    );
  }
});

test('R0-18.AC4 shows what the API answered', async ({ page }) => {
  await api(page, 200);
  await page.goto(requestPage);
  await expect(answered(page)).toBeVisible();
});

test('R0-18.AC4 a 401 opens the sign-in page', async ({ page }) => {
  await api(page, 401, 'not_signed_in');
  await page.goto(requestPage);
  await page.waitForURL('/sign-in?next=%2Fcatalogue%2Frequest');
});

test('R0-18.AC4 a 404 shows not found in place of the whole page, never forbidden', async ({
  page,
}) => {
  await api(page, 404, 'not_found');
  await page.goto(requestPage);
  const title = page.getByRole('heading', { level: 1 });
  await expect(title).toHaveText('This page isn’t available');
  await expect(title).toHaveCount(1);
  await expect(title).toBeFocused();
  await expect(page).toHaveTitle('Page not available');
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeAttached();
  await expect(page.locator('body')).not.toContainText(/forbidden|permission|access to/i);
});

test('R0-18.AC4 a 403 shows no permission', async ({ page }) => {
  await api(page, 403, 'forbidden');
  await page.goto(requestPage);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'You don’t have access to this page',
  );
});

test.describe('in Ireland', () => {
  test.use({ locale: 'en-IE', timezoneId: 'Europe/Dublin' });

  test('R0-18.AC4 a 429 says how long to wait, from Retry-After, and loads by itself', async ({
    page,
  }) => {
    // Across the clocks going back in Dublin: 01:49 summer time, and 20 minutes later 01:10.
    await page.clock.install({ time: new Date('2027-10-31T00:49:30Z') });
    await api(page, 429, 'rate_limited', { 'Retry-After': '1200' });
    await page.goto(requestPage);
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('Too many requests');
    await expect(page.getByRole('main')).toContainText(/in 20\sminutes, at 01:10\./);
    await expect(page.getByRole('main').getByRole('status')).toHaveText('Too many requests');
    await api(page, 200);
    await page.clock.fastForward('20:01');
    await expect(answered(page)).toBeVisible();
  });
});

test('R0-18.AC4 a 500 shows the error state with the request id, and “Try again” works', async ({
  page,
}) => {
  await api(page, 500, 'internal');
  await page.goto(requestPage);
  await expect(page.getByRole('heading', { level: 2 })).toHaveText('This page didn’t load');
  await expect(page.getByText('Reference req_7f3a')).toBeVisible();
  await expect(page.locator('body')).not.toContainText(/500|Words from the API/);
  const retry = page.getByRole('button', { name: 'Try again' });
  await retry.click();
  await expect(page.getByRole('status').filter({ hasText: 'Still didn’t load' })).toBeAttached();
  await api(page, 200);
  await retry.click();
  await expect(answered(page)).toBeVisible();
});

test('R0-18.AC4 the reference can be copied', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await api(page, 500, 'internal');
  await page.goto(requestPage);
  await page.getByRole('button', { name: 'Copy reference' }).click();
  await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('req_7f3a');
});

for (const [locale, time] of [
  ['en-GB', '18:05'],
  ['en-US', '6:05 PM'],
  ['de-DE', '18:05'],
] as const) {
  test.describe(`with the browser in ${locale}`, () => {
    test.use({ locale, timezoneId: 'Europe/Dublin' });

    test(`R0-18.AC8 the time a page was loaded reads ${time}`, async ({ page, context }) => {
      await page.clock.install({ time: new Date('2027-03-27T18:05:00Z') });
      await api(page, 200);
      await page.goto(requestPage);
      await expect(answered(page)).toBeVisible();
      await context.setOffline(true);
      await page.clock.fastForward(2500);
      await expect(strip(page)).toContainText('You’re offline. Showing this page as it was at');
      expect((await strip(page).innerText()).replace(/[\u00a0\u202f]/g, ' ')).toContain(
        `at ${time}.`,
      );
    });
  });
}

test('R0-18.AC5 going offline shows within 5 seconds, coming back clears it', async ({
  page,
  context,
}) => {
  await api(page, 200);
  await page.goto(requestPage);
  await expect(answered(page)).toBeVisible();
  await context.setOffline(true);
  await expect(strip(page)).toBeVisible({ timeout: 5000 });
  await expect(strip(page).getByRole('status')).toContainText('You’re offline.');
  // What was loaded stays readable, under the strip.
  await expect(answered(page)).toBeVisible();
  const top = (await strip(page).boundingBox())?.height ?? 0;
  await expect
    .poll(async () => (await page.getByRole('main').locator('header').boundingBox())?.y)
    .toBeGreaterThanOrEqual(top);
  await context.setOffline(false);
  await expect(strip(page)).toHaveCount(0);
  await expect(page.getByText('You’re back online.')).toBeVisible();
  await expect(page.getByText('You’re back online.')).toHaveCount(0, { timeout: 8000 });
});

test('R0-18.AC5 it shows on pages that ask the API for nothing, before sign-in too', async ({
  page,
  context,
}) => {
  await api(page, 200);
  for (const path of ['/', '/catalogue/signed-out']) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    await context.setOffline(true);
    await expect(strip(page)).toHaveText(/You’re offline\./, { timeout: 5000 });
    await context.setOffline(false);
    await expect(strip(page)).toHaveCount(0);
  }
});

test('R0-18.AC5 a page that never loaded says so offline, and loads once back', async ({
  page,
  context,
}) => {
  await page.route(health, (route) => route.abort());
  await page.goto(requestPage);
  await expect(page.getByRole('heading', { level: 2 })).toHaveText('This page didn’t load');
  await expect(strip(page)).toContainText('Can’t connect.', { timeout: 5000 });
  await context.setOffline(true);
  await expect(strip(page)).toContainText('You’re offline.');
  await expect(page.getByRole('heading', { level: 2 })).toHaveText('Can’t open this page offline');
  await api(page, 200);
  await context.setOffline(false);
  await expect(answered(page)).toBeVisible();
});
