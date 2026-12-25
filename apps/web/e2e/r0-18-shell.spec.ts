import { expect, type Page, test } from '@playwright/test';

// Runs in Chromium, WebKit and Firefox, at 1280 and 360 px (playwright.config.ts).

const isPhone = (page: Page) => (page.viewportSize()?.width ?? 0) < 768;

/** Nothing sticks out of the window, and the page never scrolls sideways. */
async function fits(page: Page) {
  const outside = await page.evaluate(() =>
    [...document.querySelectorAll('body *')]
      .filter((element) => {
        const box = element.getBoundingClientRect();
        return (
          element.checkVisibility() &&
          !element.matches('.sr-only, .sr-only *') &&
          box.width > 1 &&
          (box.left < -0.5 || box.right > window.innerWidth + 0.5)
        );
      })
      .map((element) => element.outerHTML.slice(0, 120)),
  );
  expect(outside).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    page.viewportSize()?.width ?? 0,
  );
}

test('R0-18.AC1 the signed-in shell shows the company, the page’s title and the page', async ({
  page,
}) => {
  await page.goto('/catalogue/shell');
  const title = page.getByRole('heading', { level: 1, name: 'Docklands Main Gate' });
  await expect(title).toBeVisible();
  await expect(page.getByRole('main')).toContainText('Line 40');
  await fits(page);
  const nav = page.getByRole('navigation', { name: 'Main' });
  const company = nav.getByText('Harbour Guard Security');
  const navBox = await nav.boundingBox();
  const mainBox = await page.getByRole('main').boundingBox();
  if (isPhone(page)) {
    // The company's row, then the page under it.
    await expect(company).toBeVisible();
    expect(mainBox?.x).toBe(0);
    expect(mainBox?.y).toBe(navBox?.height);
    await expect(nav.getByRole('button')).toHaveCount(0);
  } else {
    // Side by side: a rail until the window is wide, with the company's initials.
    await expect(company).toBeHidden();
    await expect(nav.locator('[data-initials="HG"]')).toBeVisible();
    expect(navBox?.width).toBe(64);
    expect(mainBox?.x).toBe(64);
  }
});

test('R0-18.AC1 the navigation is open on a wide window, and remembers a choice', async ({
  page,
}) => {
  test.skip(isPhone(page), 'a phone has no rail');
  await page.setViewportSize({ width: 1440, height: 900 });
  // The page in the real signed-in layout, which reads the choice on the server.
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Main' });
  const width = async () => (await nav.boundingBox())?.width;
  expect(await width()).toBe(240);
  const toggle = page.getByRole('main').getByRole('button', { name: 'Menu', exact: true });
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  expect(await width()).toBe(64);
  await page.reload();
  expect(await width()).toBe(64);
  await page.setViewportSize({ width: 800, height: 900 });
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  expect(await width()).toBe(240);
  await fits(page);
});

test('R0-18.AC1 the signed-out frame is one card in the middle, with no navigation', async ({
  page,
}) => {
  await page.goto('/catalogue/signed-out');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('navigation')).toHaveCount(0);
  await fits(page);
  const card = await page.getByRole('main').locator('> div').boundingBox();
  const width = page.viewportSize()?.width ?? 0;
  // 16 with a finger, 24 with a mouse, whatever the width.
  const margin = await page.evaluate(() =>
    Number.parseInt(getComputedStyle(document.body).getPropertyValue('--space-inset-page'), 10),
  );
  expect(card?.width).toBe(isPhone(page) ? width - 2 * margin : 400);
  expect(card?.x).toBe((width - (card?.width ?? 0)) / 2);
});

for (const path of [
  '/',
  '/nowhere',
  ...['loading', 'empty', 'error', 'error-with-reference', 'offline'].map(
    (state) => `/catalogue/states/${state}`,
  ),
  '/catalogue/states/no-permission',
  '/catalogue/states/not-found',
]) {
  test(`R0-18.AC1 ${path} fits the window`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await fits(page);
  });
}

test('R0-18.AC1 the page header stays in view, and the skip link comes first', async ({ page }) => {
  await page.goto('/catalogue/shell');
  const header = page.getByRole('heading', { level: 1 }).locator('xpath=ancestor::header');
  // The window scrolls on a phone, and the page inside its sheet beside a menu.
  const scroll = (top: number) =>
    page.evaluate((to) => {
      window.scrollTo(0, to);
      document.querySelector('main')?.scrollTo(0, to);
    }, top);
  await scroll(600);
  await expect.poll(async () => (await header.boundingBox())?.y).toBe(isPhone(page) ? 0 : 8);
  await expect(page.getByText('Line 1.', { exact: false }).first()).not.toBeInViewport();
  await scroll(0);
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await skip.focus();
  await expect(skip).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
});
