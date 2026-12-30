import { label, labelPresets } from '@app/contracts';
import { expect, type Locator, type Page, test } from '@playwright/test';
import en from '../src/resources/en.json' with { type: 'json' };
import { seriousIssues, settled } from './checks';

// The shell from 768 px, with a mouse and with a finger (a tablet), and below it.

const owner = '/catalogue/shell';
const longLabels = '/catalogue/shell/long';

const nav = (page: Page) => page.getByRole('navigation', { name: 'Main' });
const sheet = (page: Page) => page.getByRole('main');
const header = (page: Page) => sheet(page).locator('header');
const toggle = (page: Page) => header(page).getByRole('button', { name: 'Menu', exact: true });
const tooltip = (page: Page, text: string) =>
  page.locator('[data-tooltip]').getByText(text, { exact: true });
/** The part of the menu that scrolls. */
const items = (page: Page) => nav(page).locator('[data-nav-items]');

const isTouch = () => test.info().project.name.includes('phone');

async function open(page: Page, path: string, width: number, height = 800) {
  await page.setViewportSize({ width, height });
  await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
  // Set once the page is running, so a press is never lost.
  if (width >= 768) await expect(toggle(page)).toHaveAttribute('aria-expanded', /true|false/);
}

async function setMenu(page: Page, isOpen: boolean) {
  const button = toggle(page);
  if ((await button.getAttribute('aria-expanded')) !== String(isOpen)) await button.click();
  await expect(button).toHaveAttribute('aria-expanded', String(isOpen));
  await page.mouse.move(0, 0);
  await settled(page);
}

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error('Nothing is drawn there');
  return found;
}

/** A colour token as the browser writes it. */
const colour = (page: Page, token: string) =>
  page.evaluate((name) => {
    const probe = document.createElement('div');
    probe.style.color = `var(--color-${name})`;
    document.body.append(probe);
    const { color } = getComputedStyle(probe);
    probe.remove();
    return color;
  }, token);

const windowScrolls = (page: Page) =>
  page.evaluate(() => {
    window.scrollTo(0, 500);
    return window.scrollY > 0;
  });

const scrollSheet = (page: Page, top: number) =>
  sheet(page).evaluate((element, to) => element.scrollTo(0, to), top);

for (const [width, menu] of [
  [768, 64],
  [1440, 240],
] as const) {
  test(`R0-29.AC1 at ${width} px the page is a white sheet that scrolls by itself`, async ({
    page,
  }) => {
    await open(page, owner, width);
    expect(await box(sheet(page))).toEqual({
      x: menu,
      y: 8,
      width: width - menu - 8,
      height: 800 - 16,
    });
    await expect(sheet(page)).toHaveCSS('background-color', await colour(page, 'surface-raised'));
    await expect(header(page)).toHaveCSS('background-color', await colour(page, 'surface-raised'));
    await expect(page.locator('html')).toHaveCSS(
      'background-color',
      await colour(page, 'surface-page'),
    );

    const line = await colour(page, 'border-divider');
    await expect(header(page)).not.toHaveCSS('border-bottom-color', line);
    await scrollSheet(page, 600);
    await expect(header(page)).toHaveCSS('border-bottom-color', line);
    expect(await sheet(page).evaluate((element) => element.scrollTop)).toBe(600);
    expect((await box(header(page))).y).toBe(8);
    expect(await windowScrolls(page)).toBe(false);
    await scrollSheet(page, 0);
    await expect(header(page)).not.toHaveCSS('border-bottom-color', line);
  });
}

test('R0-29.AC1 the offline strip pushes the menu and the sheet down, and nothing scrolls', async ({
  page,
  context,
}) => {
  await open(page, owner, 1440);
  await page.waitForLoadState('networkidle');
  await context.setOffline(true);
  const strip = page.locator('[data-state="down"]');
  await expect(strip).toBeVisible({ timeout: 5000 });
  const { height } = await box(strip);
  await expect.poll(async () => (await box(sheet(page))).y).toBe(height + 8);
  const sheetBox = await box(sheet(page));
  expect(sheetBox.y + sheetBox.height).toBe(800 - 8);
  expect((await box(nav(page))).y).toBe(height);
  await scrollSheet(page, 600);
  expect((await box(header(page))).y).toBe(height + 8);
  expect(await windowScrolls(page)).toBe(false);
});

test('R0-29.AC1 on a wide screen the page fills its sheet, edge to edge with its header', async ({
  page,
}) => {
  await open(page, longLabels, 2560);
  const line = await box(page.locator('#line-1'));
  const top = await box(header(page));
  const inset = await page.evaluate(() => {
    const probe = document.createElement('div');
    probe.style.width = 'var(--space-inset-page)';
    document.body.append(probe);
    const { width } = probe.getBoundingClientRect();
    probe.remove();
    return width;
  });
  expect(line.width).toBeGreaterThan(1280);
  expect(line.x + line.width).toBeCloseTo(top.x + top.width - inset, 0);
});

test('R0-29.AC2 the toggle comes first in the page header, and says if the menu is open', async ({
  page,
}) => {
  await open(page, owner, 1440);
  for (const isOpen of [true, false]) {
    await setMenu(page, isOpen);
    const first = header(page).locator('a, button').first();
    await expect(first).toHaveAccessibleName('Menu');
    await expect(first).toHaveAttribute('aria-expanded', String(isOpen));
    expect((await box(nav(page))).width).toBe(isOpen ? 240 : 64);
    expect((await box(first)).x - (await box(sheet(page))).x).toBe(10);
  }
  await expect(nav(page).getByRole('button')).toHaveCount(0);
});

test('R0-29.AC2 its tooltip says what a press will do', async ({ page }) => {
  test.skip(isTouch(), 'a finger has no tooltips');
  await open(page, owner, 1440);
  await toggle(page).hover();
  await expect(tooltip(page, 'Collapse menu')).toBeVisible();
  await toggle(page).click();
  await expect(tooltip(page, 'Collapse menu')).toHaveCount(0);
  await page.mouse.move(700, 500);
  await toggle(page).hover();
  await expect(tooltip(page, 'Expand menu')).toBeVisible();
  // It can be pointed at without closing, and Escape closes it.
  await tooltip(page, 'Expand menu').hover();
  await expect(tooltip(page, 'Expand menu')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(tooltip(page, 'Expand menu')).toHaveCount(0);
});

test('R0-29.AC2 the choice is remembered across a reload, at every width', async ({ page }) => {
  await open(page, '/', 1440);
  await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true');
  await setMenu(page, false);
  await page.reload();
  await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false');
  expect((await box(nav(page))).width).toBe(64);
  await page.setViewportSize({ width: 800, height: 800 });
  await setMenu(page, true);
  await page.reload();
  await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true');
  expect((await box(nav(page))).width).toBe(240);
});

for (const path of ['/nowhere', '/catalogue/states/no-permission', '/catalogue/states/not-found']) {
  test(`R0-29.AC2 ${path} has no title in its header, and still has the toggle`, async ({
    page,
  }) => {
    await open(page, path, 1440);
    await expect(header(page).getByRole('heading')).toHaveCount(0);
    await setMenu(page, false);
    expect((await box(nav(page))).width).toBe(64);
  });
}

for (const path of [owner, longLabels]) {
  test(`R0-29.AC3 no icon moves when the menu opens or closes on ${path}`, async ({ page }) => {
    await open(page, path, 1440);
    const places = () =>
      nav(page)
        .locator('svg, [data-initials]')
        .evaluateAll((icons) =>
          icons.map((icon) => {
            const { x, y, width, height } = icon.getBoundingClientRect();
            return { x, y, width, height };
          }),
        );
    await setMenu(page, true);
    const before = await places();
    expect(before.length).toBeGreaterThan(5);
    await setMenu(page, false);
    expect(await places()).toEqual(before);
    // Each one is whole inside the rail.
    expect(before.filter(({ x, width }) => x < 0 || x + width > 64)).toEqual([]);
    await setMenu(page, true);
    expect(await places()).toEqual(before);
    // The same rail when nobody has chosen, at a width where it is the default.
    await page.context().clearCookies();
    await open(page, path, 1024);
    expect(await places()).toEqual(before);
  });
}

test('R0-29.AC4 only the current item is filled in, and no text changes weight', async ({
  page,
}) => {
  const look = (page: Page, name: RegExp) =>
    nav(page)
      .getByRole('link', { name })
      .evaluate((link) => {
        const words = link.querySelector('[data-nav-label]') as HTMLElement;
        return {
          current: link.getAttribute('aria-current'),
          fill: getComputedStyle(link).backgroundColor,
          text: getComputedStyle(words).color,
          weight: getComputedStyle(words).fontWeight,
          drawing: link.querySelector('path')?.getAttribute('d'),
        };
      });
  await open(page, owner, 1440);
  const schedule = await look(page, /^Schedule/);
  const inbox = await look(page, /^Inbox/);
  await expect(nav(page).locator('[aria-current]')).toHaveCount(1);
  expect(schedule).toMatchObject({
    current: 'page',
    fill: await colour(page, 'nav-item-selected'),
    text: await colour(page, 'nav-text-selected'),
  });
  expect(inbox).toMatchObject({
    current: null,
    fill: 'rgba(0, 0, 0, 0)',
    text: await colour(page, 'nav-text-default'),
  });
  expect(schedule.weight).toBe(inbox.weight);

  // On the other page Inbox is current and the schedule isn't, so each icon shows both ways.
  await open(page, longLabels, 1440);
  const other = { schedule: await look(page, /^Spa/), inbox: await look(page, /^Inbox/) };
  expect(other.inbox.current).toBe('page');
  expect(other.schedule.drawing).not.toBe(schedule.drawing);
  expect(other.inbox.drawing).not.toBe(inbox.drawing);
});

test('R0-29.AC5 items sit in named groups, and keep their names in the rail', async ({ page }) => {
  await open(page, owner, 1440);
  const names = ['Inbox, 3 unread', 'Schedule', 'Officers', 'Licences', 'Sites', 'Settings'];
  for (const isOpen of [true, false]) {
    await setMenu(page, isOpen);
    for (const name of names) {
      await expect(nav(page).getByRole('link', { name, exact: true })).toHaveCount(1);
    }
    await expect(nav(page).getByRole('link')).toHaveCount(names.length);
    for (const [group, count] of [
      ['Planning', 1],
      ['Records', 3],
    ] as const) {
      const part = nav(page).getByRole('group', { name: group, exact: true });
      await expect(part.getByRole('link')).toHaveCount(count);
      const words = part.getByText(group, { exact: true });
      const line = part.locator('[data-nav-line]');
      await expect(words).toBeVisible({ visible: isOpen });
      await expect(line).toBeVisible({ visible: !isOpen });
      if (!isOpen) expect((await box(line)).width).toBeLessThan(44);
    }
  }
});

test('R0-29.AC5 a rail item shows its label in a tooltip on hover and focus, an open one doesn’t', async ({
  page,
}) => {
  test.skip(isTouch(), 'a finger has no tooltips');
  await open(page, owner, 1440);
  await setMenu(page, false);
  await nav(page).getByRole('link', { name: 'Officers' }).hover();
  await expect(tooltip(page, 'Officers')).toBeVisible();
  // The next one opens at once, in place of the first.
  await nav(page).getByRole('link', { name: 'Licences' }).hover();
  await expect(tooltip(page, 'Licences')).toBeVisible({ timeout: 400 });
  await expect(tooltip(page, 'Officers')).toHaveCount(0);
  await page.mouse.move(700, 500);
  await expect(page.locator('[data-tooltip]')).toHaveCount(0);

  await toggle(page).focus();
  await page.keyboard.press('Shift+Tab');
  await expect(nav(page).getByRole('link', { name: 'Settings' })).toBeFocused();
  await expect(tooltip(page, 'Settings')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-tooltip]')).toHaveCount(0);

  await setMenu(page, true);
  await nav(page).getByRole('link', { name: 'Officers' }).hover();
  await page.waitForTimeout(700);
  await expect(page.locator('[data-tooltip]')).toHaveCount(0);
});

test('R0-29.AC6 items that don’t fit scroll, between the company and the foot', async ({
  page,
}) => {
  await open(page, owner, 1440, 340);
  for (const isOpen of [true, false]) {
    await setMenu(page, isOpen);
    const mark = nav(page).locator('[data-initials]');
    const settings = nav(page).getByRole('link', { name: 'Settings' });
    const last = nav(page).getByRole('link', { name: 'Sites' });
    const [markBefore, settingsBefore] = [await box(mark), await box(settings)];
    await expect(settings).toBeInViewport({ ratio: 1 });
    await items(page).evaluate((element) => element.scrollTo(0, 1000));
    expect(await items(page).evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    await expect(last).toBeInViewport({ ratio: 1 });
    const lastBox = await box(last);
    expect(lastBox.y + lastBox.height).toBeLessThanOrEqual(settingsBefore.y);
    expect(await box(mark)).toEqual(markBefore);
    expect(await box(settings)).toEqual(settingsBefore);
    expect(await windowScrolls(page)).toBe(false);
    await items(page).evaluate((element) => element.scrollTo(0, 0));
  }
});

test('R0-29.AC7 the catalogue shows the menu as an owner sees it', async ({ page }) => {
  await open(page, owner, 1440);
  const words = (await nav(page).innerText()).split('\n').filter(Boolean);
  expect(words).toEqual([
    'Harbour Guard Security',
    'Inbox',
    'Planning',
    'Schedule',
    'Records',
    'Officers',
    'Licences',
    'Sites',
    'Settings',
  ]);
  const inbox = nav(page).getByRole('link', { name: 'Inbox, 3 unread' });
  await expect(inbox.locator('[data-count="3"]').first()).toBeVisible();
});

test('R0-29.AC7 a 30-letter label wraps to two lines, with its icon level with the first', async ({
  page,
}) => {
  await open(page, longLabels, 1440);
  const lines = async (name: RegExp) => {
    const link = nav(page).getByRole('link', { name });
    return link.evaluate((element) => {
      const words = element.querySelector('[data-nav-label]')?.firstChild;
      const range = document.createRange();
      if (words) range.selectNodeContents(words);
      const tops = [...range.getClientRects()].map(({ top, height }) => top + height / 2);
      const icon = element.querySelector('svg')?.getBoundingClientRect();
      const link = element.getBoundingClientRect();
      return {
        count: tops.length,
        offLevel: Math.abs((tops[0] ?? 0) - ((icon?.top ?? 0) + (icon?.height ?? 0) / 2)),
        cut: element.scrollHeight > element.clientHeight,
        height: link.height,
      };
    });
  };
  expect('Night residential care workers').toHaveLength(30);
  const short = await lines(/^Spa,/);
  const long = await lines(/^Night residential care workers$/);
  expect(short).toMatchObject({ count: 1, cut: false });
  expect(long).toMatchObject({ count: 2, cut: false });
  expect(short.offLevel).toBeLessThanOrEqual(1);
  expect(long.offLevel).toBeLessThanOrEqual(1);
  expect(long.height).toBeGreaterThan(short.height);
});

test('R0-29.AC8 the skip link lands on the page title', async ({ page }) => {
  for (const width of [768, 1440]) {
    await open(page, owner, width);
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Copy week' })).toBeFocused();
  }
});

for (const path of [owner, longLabels]) {
  test(`R0-29.AC8 a focused control is never under the page header on ${path}`, async ({
    page,
  }) => {
    await open(page, path, 768, 500);
    await sheet(page).getByRole('link').last().focus();
    for (let press = 0; press < 30; press++) {
      await page.keyboard.press('Shift+Tab');
      // WebKit can scroll a moment after focus moves. One that stays under the header still fails.
      const gap = () =>
        page.evaluate(
          () =>
            (document.activeElement?.getBoundingClientRect().top ?? 0) -
            (document.querySelector('main header')?.getBoundingClientRect().bottom ?? 0),
        );
      await expect.poll(gap, { timeout: 1000 }).toBeGreaterThanOrEqual(0);
    }
    expect(await sheet(page).evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  });
}

test('R0-29.AC8 everything works by keyboard alone', async ({ page }) => {
  await open(page, owner, 1440);
  const stops: string[] = [];
  for (let press = 0; press < 10; press++) {
    await page.keyboard.press('Tab');
    const stop = await page.evaluate(() => {
      const element = document.activeElement as HTMLElement;
      const { boxShadow } = getComputedStyle(element);
      const name = element.getAttribute('aria-label') ?? element.innerText;
      return { name, ring: boxShadow.includes('0px 0px 0px 4px') };
    });
    expect(stop.ring, stop.name).toBe(true);
    stops.push(stop.name);
  }
  expect(stops).toEqual([
    'Skip to content',
    'Inbox, 3 unread',
    'Schedule',
    'Officers',
    'Licences',
    'Sites',
    'Settings',
    'Menu',
    'Copy week',
    'Publish',
  ]);
  await toggle(page).focus();
  await page.keyboard.press('Enter');
  await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('Space');
  await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true');
  await expect(toggle(page)).toBeFocused();
  // Labels fade in for a pointer only.
  const fading = () =>
    nav(page).evaluate((element) => element.getAnimations({ subtree: true }).length);
  expect(await fading()).toBe(0);
  await nav(page).getByRole('link', { name: 'Sites' }).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#sites$/);
});

for (const width of [768, 1440]) {
  for (const isOpen of [true, false]) {
    test(`R0-29.AC8 axe finds no serious or critical issue at ${width} px, ${isOpen ? 'open' : 'as a rail'}`, async ({
      page,
    }) => {
      for (const path of [owner, longLabels]) {
        await open(page, path, width);
        await setMenu(page, isOpen);
        expect(await seriousIssues(page)).toEqual([]);
      }
      if (isTouch()) return;
      await toggle(page).hover();
      await expect(page.locator('[data-tooltip]')).toBeVisible();
      expect(await seriousIssues(page)).toEqual([]);
    });
  }
}

test('R0-29.AC9 below 768 px there is the company row, then the page, and the window scrolls', async ({
  page,
}) => {
  await open(page, owner, 767);
  await expect(nav(page).getByText('Harbour Guard Security')).toBeVisible();
  for (const hidden of ['a', 'svg', '[data-initials]']) {
    for (const element of await nav(page).locator(hidden).all()) await expect(element).toBeHidden();
  }
  await expect(toggle(page)).toBeHidden();
  const navBox = await box(nav(page));
  const sheetBox = await box(sheet(page));
  expect(navBox).toMatchObject({ x: 0, y: 0, width: 767, height: 56 });
  expect(sheetBox).toMatchObject({ x: 0, y: 56, width: 767 });
  expect(sheetBox.height).toBeGreaterThan(800);
  await expect(sheet(page)).toHaveCSS('box-shadow', 'none');
  await expect(sheet(page)).toHaveCSS('border-radius', '0px');
  await expect(header(page)).toHaveCSS('background-color', await colour(page, 'surface-page'));
  expect(await windowScrolls(page)).toBe(true);
  await expect.poll(async () => (await box(header(page))).y).toBe(0);
  await expect(header(page)).toHaveCSS('border-bottom-color', await colour(page, 'border-divider'));
  // A header with nothing but the toggle takes no room here.
  await open(page, '/catalogue/states/not-found', 767);
  await expect(header(page)).toBeHidden();
});

test('R0-29.AC10 the names a company can change are its preset’s, the rest the resource file’s', async ({
  page,
}) => {
  await open(page, owner, 1440);
  const security = { labels: labelPresets.security };
  for (const name of [
    label(security, 'schedule', { form: 'sentence' }),
    label(security, 'worker', { form: 'sentence', count: 2 }),
    label(security, 'site', { form: 'sentence', count: 2 }),
  ]) {
    await expect(nav(page).getByRole('link', { name, exact: true })).toHaveCount(1);
  }
  await expect(page.getByRole('navigation', { name: en['shell.navigation'] })).toHaveCount(1);
  await expect(page.getByRole('link', { name: en['shell.skip'] })).toHaveCount(1);
  await expect(toggle(page)).toHaveAccessibleName(en['shell.toggle']);
  if (isTouch()) return;
  await toggle(page).focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(tooltip(page, en['shell.collapse'])).toBeVisible();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(tooltip(page, en['shell.expand'])).toBeVisible();
});
