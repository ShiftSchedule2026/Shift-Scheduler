import { expect, type Locator, type Page, test } from '@playwright/test';
import { seriousIssues, settled } from './checks';

const longPosition = 'Senior residential care worker';
const longPerson = 'Aleksandra Brzęczyszczykiewicz';

const sections = [
  'Button',
  'Form field',
  'Banner',
  'Badge',
  'Empty state',
  'List row',
  'Skeleton',
  'Shift chip',
  'Coverage strip',
  'Dialog, action sheet and toast',
  'Tooltip',
];

/** Everything that opens over the page: how to open it, and what shows when it has. */
const overlays = [
  { name: 'dialog', button: 'Open dialog', opened: (page: Page) => page.getByRole('dialog') },
  {
    name: 'danger dialog',
    button: 'Open danger dialog',
    opened: (page: Page) => page.getByRole('alertdialog'),
  },
  {
    name: 'action sheet',
    button: 'Open action sheet',
    opened: (page: Page) => page.getByRole('dialog'),
  },
];

/** Opens one and waits until it is there and still, so a check never looks at an empty page. */
async function open(page: Page, { button, opened }: (typeof overlays)[number]) {
  await page.getByRole('button', { name: button }).click();
  await expect(opened(page)).toBeVisible();
  await settled(page);
}

async function openSelect(page: Page) {
  await select(page).click();
  await expect(page.getByRole('listbox')).toBeVisible();
  await settled(page);
}

async function close(page: Page, popup: Locator) {
  await page.keyboard.press('Escape');
  await expect(popup).toHaveCount(0);
}

const select = (page: Page) => page.getByRole('combobox', { name: 'Position', exact: true });

test.beforeEach(async ({ page }) => {
  await page.goto('/catalogue');
  await page.evaluate(() => document.fonts.ready);
});

test('R0-17.AC2 every component shows in the catalogue and fits the width of the screen', async ({
  page,
}, info) => {
  for (const name of sections) {
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
  }
  const outside = await page.evaluate(() =>
    [...document.querySelectorAll('main *')]
      .filter((element) => {
        const box = element.getBoundingClientRect();
        return box.width > 1 && (box.left < 0 || box.right > window.innerWidth + 0.5);
      })
      .map((element) => element.outerHTML.slice(0, 120)),
  );
  expect(outside).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    page.viewportSize()?.width ?? 0,
  );
  await info.attach('catalogue', {
    body: await page.screenshot({ fullPage: true }),
    contentType: 'image/png',
  });
});

test('R0-17.AC2 the styles are the designer’s: Geist, and the token for a primary button', async ({
  page,
}) => {
  const publish = page.getByRole('button', { name: 'Publish', exact: true });
  const [background, token] = await publish.evaluate((button) => {
    const probe = document.createElement('div');
    probe.style.backgroundColor = 'var(--color-button-primary-background-default)';
    document.body.append(probe);
    return [getComputedStyle(button).backgroundColor, getComputedStyle(probe).backgroundColor];
  });
  expect(background).toBe(token);
  expect(background).not.toBe('rgba(0, 0, 0, 0)');
  // Both files, Latin and Latin Extended (Polish letters): document.fonts.check() is also true
  // when a font isn't declared at all.
  const loaded = await page.evaluate(
    () => [...document.fonts].filter((f) => f.family === 'Geist' && f.status === 'loaded').length,
  );
  expect(loaded).toBe(2);
});

test('R0-17.AC2 the app serves Geist’s licence, as the Open Font License asks', async ({
  request,
}) => {
  const licence = await request.get('/geist-license.txt');
  expect(licence.ok()).toBe(true);
  expect(await licence.text()).toContain('SIL Open Font License, Version 1.1');
});

test('R0-17.AC2 no two classes on an element set the same property', async ({ page }) => {
  // Which one wins would depend on the order Tailwind writes them in, not on the component.
  const clashes = await page.evaluate(() => {
    const rules = new Map<string, CSSStyleDeclaration>();
    const read = (list: CSSRuleList) => {
      for (const rule of list) {
        if (rule instanceof CSSLayerBlockRule) read(rule.cssRules);
        // Only plain classes: a state such as hover is meant to win over the resting look.
        if (rule instanceof CSSStyleRule && /^\.(\\.|[\w-])+$/.test(rule.selectorText)) {
          rules.set(rule.selectorText.slice(1).replace(/\\(.)/g, '$1'), rule.style);
        }
      }
    };
    for (const sheet of document.styleSheets) read(sheet.cssRules);
    const found = new Set<string>();
    let checked = 0;
    for (const element of document.querySelectorAll('main *')) {
      const owner = new Map<string, string>();
      for (const name of element.classList) {
        for (const property of rules.get(name) ?? []) {
          // Tailwind itself puts a border's width before its style, and a transition before its time.
          if (/^--|^transition-|^border-.*-style$/.test(property)) continue;
          checked++;
          const other = owner.get(property);
          if (other) found.add(`${property}: ${other}, ${name}`);
          owner.set(property, name);
        }
      }
    }
    return { checked, found: [...found] };
  });
  expect(clashes.checked).toBeGreaterThan(500);
  expect(clashes.found).toEqual([]);
});

test('R0-17.AC2 a field with an error has the error outline', async ({ page }) => {
  const error = await page.evaluate(() => {
    const probe = document.createElement('div');
    probe.style.color = 'var(--color-field-border-error)';
    document.body.append(probe);
    return getComputedStyle(probe).color;
  });
  const email = page.getByRole('textbox', { name: 'Email address' });
  await expect(email).toHaveAttribute('aria-invalid', 'true');
  await expect(email.locator('..')).toHaveCSS('border-top-color', error);
  await expect(page.getByRole('combobox', { name: 'Cover position' })).toHaveCSS(
    'border-top-color',
    error,
  );
});

test('R0-17.AC2 the text in a field is medium, and a list’s options stay regular', async ({
  page,
}) => {
  const medium = '500';
  // Typed, a placeholder, read only, disabled, a unit after the box, and a list's trigger.
  for (const name of ['Site name', /^Find an officer/, 'Company code', 'Mobile number']) {
    await expect(page.getByRole('textbox', { name })).toHaveCSS('font-weight', medium);
  }
  await expect(page.getByText('min', { exact: true })).toHaveCSS('font-weight', medium);
  await expect(select(page).getByText('Choose position')).toHaveCSS('font-weight', medium);
  await openSelect(page);
  const option = page.getByRole('option', { name: 'Door supervisor' });
  await expect(option).toHaveCSS('font-weight', '400');
  await option.click();
  await expect(select(page).getByText('Door supervisor')).toHaveCSS('font-weight', medium);
});

test('R0-17.AC2 dialogs, the sheet, the list and toasts stay inside the screen', async ({
  page,
}) => {
  const inside = async (locator: Locator) => {
    await settled(page);
    const box = await locator.boundingBox();
    const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
    expect(box).not.toBeNull();
    if (!box) return;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width + 0.5);
    expect(box.y + box.height).toBeLessThanOrEqual(height + 0.5);
  };
  for (const overlay of overlays) {
    await open(page, overlay);
    await inside(overlay.opened(page));
    await close(page, overlay.opened(page));
  }
  await openSelect(page);
  await inside(page.getByRole('listbox'));
  await close(page, page.getByRole('listbox'));
  await page.getByRole('button', { name: 'Show toast' }).click();
  await inside(page.getByText('Duty moved to Tue 15 Dec.'));
});

test('R0-17.AC3 axe finds no serious or critical issue on any component', async ({ page }) => {
  expect(await seriousIssues(page)).toEqual([]);
});

for (const overlay of overlays) {
  test(`R0-17.AC3 axe finds no serious or critical issue with the ${overlay.name} open`, async ({
    page,
  }) => {
    await open(page, overlay);
    expect(await seriousIssues(page)).toEqual([]);
  });
}

test('R0-17.AC3 axe finds no serious or critical issue with a list and toasts open', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'Show toast' }).click();
  // From the keyboard: on a phone the first toast may lie over the second button.
  await page.getByRole('button', { name: 'Show failed toast' }).press('Enter');
  await expect(page.getByText('That didn’t save.')).toBeVisible();
  expect(await seriousIssues(page)).toEqual([]);
  await openSelect(page);
  expect(await seriousIssues(page)).toEqual([]);
});

test('R0-17.AC5 Tab reaches every control, each with a visible focus ring', async ({ page }) => {
  // The radios share one tab stop, once the page is running; everything else has its own.
  await expect(page.locator('[role="radio"][tabindex="0"]')).toHaveCount(1);
  const expected = await page.evaluate(
    () =>
      [...document.querySelectorAll<HTMLElement>('main :is(button, a, input, [tabindex])')].filter(
        (element) =>
          element.tabIndex >= 0 &&
          !element.matches(':disabled, [aria-hidden="true"], [aria-hidden="true"] *') &&
          element.checkVisibility(),
      ).length,
  );
  expect(expected).toBeGreaterThan(30);
  const seen = new Map<string, string>();
  const without: string[] = [];
  for (let press = 0; press < expected + 5; press++) {
    await page.keyboard.press('Tab');
    const stop = await page.evaluate(() => {
      const element = document.activeElement as HTMLElement | null;
      if (!element || !element.closest('main')) return null;
      element.dataset['stop'] ??= String(document.querySelectorAll('[data-stop]').length);
      // A field draws the ring on the box round its input.
      const drawn = [element, element.parentElement].some((node) => {
        if (!node) return false;
        const { boxShadow, outlineStyle, outlineColor, outlineWidth } = getComputedStyle(node);
        const outlined =
          outlineStyle === 'solid' && parseFloat(outlineWidth) >= 2 && !/ 0\)$/.test(outlineColor);
        return boxShadow.includes('0px 0px 0px 4px') || outlined;
      });
      return { id: element.dataset['stop'], drawn, html: element.outerHTML.slice(0, 160) };
    });
    if (!stop) continue;
    seen.set(stop.id, stop.html);
    if (!stop.drawn) without.push(stop.html);
  }
  expect(without).toEqual([]);
  expect([...seen.values()], 'stops').toHaveLength(expected);
});

test('R0-17.AC5 every control works from the keyboard alone', async ({ page }) => {
  // Dialogs and the sheet open, keep focus inside, close, and give focus back.
  for (const { button, opened } of overlays) {
    const trigger = page.getByRole('button', { name: button });
    await trigger.focus();
    await page.keyboard.press('Enter');
    await expect(opened(page)).toBeVisible();
    await expect
      .poll(() => opened(page).evaluate((popup) => popup.contains(document.activeElement)))
      .toBe(true);
    for (let press = 0; press < 8; press++) {
      await page.keyboard.press('Tab');
      const resting = await opened(page).evaluate(
        (popup) =>
          popup.contains(document.activeElement) &&
          !document.activeElement?.closest('[aria-hidden="true"]'),
      );
      expect(resting).toBe(true);
    }
    await page.keyboard.press('Escape');
    await expect(opened(page)).toHaveCount(0);
    await expect(trigger).toBeFocused();
  }

  await select(page).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('listbox')).toBeVisible();
  // An option that can't be chosen is reached, so its reason is read, but not chosen.
  await page.keyboard.press('End');
  const refused = page.getByRole('option', { name: /CCTV operator/ });
  await expect(refused).toBeFocused();
  await expect(refused).toHaveAttribute('aria-disabled', 'true');
  await expect(refused).toContainText('Licence expired 10 May');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('listbox')).toBeVisible();
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await expect(select(page)).toHaveText(/^Spa/);

  const text = page.getByRole('checkbox', { name: 'Text message' });
  await text.focus();
  await page.keyboard.press('Space');
  await expect(text).toBeChecked();

  await page.getByRole('radio', { name: 'Block' }).focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('radio', { name: 'Allow with a reason' })).toBeChecked();

  const chip = page.getByRole('button', { name: /^Door supervisor 18:00.*published$/ });
  await chip.focus();
  await page.keyboard.press('Enter');
  await expect(chip).not.toHaveAttribute('aria-pressed', 'true');

  const close = page.getByRole('button', { name: 'Close: 214 Duties imported' });
  await close.focus();
  await page.keyboard.press('Enter');
  await expect(close).toHaveCount(0);
});

test('R0-17.AC5 a busy or disabled button refuses a press, and says why', async ({ page }) => {
  const busy = page.getByRole('button', { name: 'Publishing 12 Duties' });
  await expect(busy).toHaveAttribute('aria-busy', 'true');
  const disabled = page.getByRole('button', { name: 'Save as draft' });
  await disabled.focus();
  await expect(disabled).toBeFocused();
  await expect(disabled).toHaveAccessibleDescription("You're offline");
});

test('R0-17.AC5 with a finger every target is at least 44 by 44', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'touch sizes apply to a finger only');
  const tooSmall = () =>
    page.evaluate(() =>
      [
        ...document.querySelectorAll<HTMLElement>(
          'button, a, [role="checkbox"], [role="radio"], [role="option"], input:not([aria-hidden])',
        ),
      ]
        .filter((element) => element.checkVisibility() && !element.closest('[aria-hidden="true"]'))
        .map((element) => {
          // A label, or the box round an input, is part of its target.
          const target =
            element.closest('label') ??
            (element.matches('input') ? element.parentElement : element);
          const { width, height } = (target ?? element).getBoundingClientRect();
          return { html: element.outerHTML.slice(0, 120), width, height };
        })
        .filter(({ width, height }) => width > 1 && (width < 43.9 || height < 43.9)),
    );
  expect(await tooSmall()).toEqual([]);
  for (const overlay of overlays) {
    await open(page, overlay);
    expect(await tooSmall(), overlay.name).toEqual([]);
    await close(page, overlay.opened(page));
  }
  await openSelect(page);
  expect(await tooSmall()).toEqual([]);
  await close(page, page.getByRole('listbox'));
  await page.getByRole('button', { name: 'Show toast' }).click();
  await expect(page.getByText('Duty moved to Tue 15 Dec.')).toBeVisible();
  await settled(page);
  expect(await tooSmall()).toEqual([]);
});

test('R0-17.AC6 a shift says its position and state without colour', async ({ page }) => {
  const chips = page.locator('[data-section="Shift chip"] button');
  const looks = await chips.evaluateAll((buttons) =>
    buttons.map((button) => ({
      state: button.dataset['state'],
      name: button.textContent,
      text: (button as HTMLElement).innerText,
      icons: button.querySelectorAll('svg').length,
      dashed: getComputedStyle(button).borderStyle === 'dashed',
      outlined: !/^(transparent|rgba\(.*, 0\))$|\/ 0\)$/.test(
        getComputedStyle(button).borderTopColor,
      ),
      struck: getComputedStyle(button).textDecorationLine === 'line-through',
    })),
  );
  for (const { name, text } of looks) {
    expect(text, name).toMatch(/Door supervisor|Spa|Night porter|Senior residential care worker/);
  }
  const of = (state: string) => looks.filter((look) => look.state === state);
  // A draft has a solid outline (design-system decision 94). Dashes mean something isn't there yet.
  expect(looks.filter((look) => look.dashed)).toEqual([]);
  expect(of('draft').every((look) => look.outlined && /draft/.test(look.name))).toBe(true);
  expect(of('changed').every((look) => look.outlined && look.icons === 1)).toBe(true);
  expect(of('removed').every((look) => look.struck && look.icons === 1)).toBe(true);
  expect(of('locked').every((look) => look.icons === 1)).toBe(true);
  expect(of('published').every((look) => !look.outlined)).toBe(true);
  // A problem is an icon and a word.
  const problems = looks.filter((look) => /Licence|Needs review/.test(look.text));
  expect(problems).toHaveLength(3);
  expect(problems.every((look) => look.icons >= 1)).toBe(true);
});

test('R0-17.AC6 a coverage strip says its state in a word, with an icon', async ({ page }) => {
  const strips = page.locator('[data-section="Coverage strip"] [data-state]');
  const looks = await strips.evaluateAll((elements) =>
    elements.map((element) => ({
      state: (element as HTMLElement).dataset['state'],
      word: (element.lastElementChild as HTMLElement).childNodes.length
        ? (element.lastElementChild as HTMLElement).innerText.split('\n')[0]
        : '',
      icons: [...element.querySelectorAll('svg path')].map((path) => path.getAttribute('d')),
    })),
  );
  expect(looks.map((look) => look.state)).toEqual([
    'covered',
    'short',
    'critical',
    'notMeasured',
    'notScheduled',
  ]);
  expect(looks.every((look) => look.word)).toBe(true);
  // The words fill the width of "Not scheduled yet", so its cue is the dashed, empty bar.
  const icons = looks.slice(0, 4).map((look) => look.icons.join());
  expect(new Set(icons).size).toBe(4);
  expect(icons.every(Boolean)).toBe(true);
});

test.describe('with reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('R0-17.AC7 nothing scales, slides or pulses', async ({ page }) => {
    const tokens = await page.evaluate(() => {
      const style = getComputedStyle(document.documentElement);
      return ['press', 'open'].map((name) => style.getPropertyValue(`--motion-scale-${name}`));
    });
    expect(tokens).toEqual(['1', '1']);
    expect(
      await page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue('--motion-offset-open'),
      ),
    ).toBe('0px');
    const pulse = page.locator('[data-section="Skeleton"] span').first();
    await expect(pulse).toHaveCSS('animation-duration', /^0m?s$/);

    // The popups fade in place: at no frame of the opening is one moved or scaled.
    for (const { button, opened } of overlays) {
      await page.evaluate(() => {
        const moved: string[] = [];
        Object.assign(window, { moved });
        const watch = () => {
          for (const popup of document.querySelectorAll('[role="dialog"], [role="alertdialog"]')) {
            const { scale, translate } = getComputedStyle(popup);
            if (!['none', '1'].includes(scale)) moved.push(`scale ${scale}`);
            if (!/^(none|0px)( 0px)?$/.test(translate)) moved.push(`translate ${translate}`);
          }
          requestAnimationFrame(watch);
        };
        requestAnimationFrame(watch);
      });
      await page.getByRole('button', { name: button }).click();
      await expect(opened(page)).toBeVisible();
      await settled(page);
      expect(await page.evaluate(() => (window as unknown as { moved: string[] }).moved)).toEqual(
        [],
      );
      await page.keyboard.press('Escape');
      await expect(opened(page)).toHaveCount(0);
    }
  });
});

test('R0-17.AC7 text at 200% is neither cut off nor overlapping', async ({ page }) => {
  await page.addStyleTag({ content: 'html { font-size: 200%; }' });
  const problems = await page.evaluate(() => {
    const found: string[] = [];
    const say = (what: string, element: Element) =>
      found.push(`${what}: ${element.outerHTML.slice(0, 140)}`);
    for (const element of document.querySelectorAll<HTMLElement>('main *')) {
      if (element.closest('svg, .sr-only, [aria-hidden="true"]') || !element.checkVisibility()) {
        continue;
      }
      const style = getComputedStyle(element);
      const shortened = style.textOverflow === 'ellipsis' || style.webkitLineClamp !== 'none';
      const clips = style.overflow !== 'visible' && !element.matches('input, .sr-only');
      if (clips && !shortened && element.scrollWidth > element.clientWidth + 1) say('cut', element);
      if (clips && !shortened && element.scrollHeight > element.clientHeight + 1) {
        say('cut', element);
      }
      // Text must stay inside the button, row or chip that holds it.
      const holder = element.closest('button, a, li, [role="status"], [role="alert"]');
      if (holder && holder !== element && element.childElementCount === 0) {
        const inner = element.getBoundingClientRect();
        const outer = holder.getBoundingClientRect();
        if (inner.bottom > outer.bottom + 1 || inner.right > outer.right + 1) say('out', element);
      }
    }
    const blocks = [
      ...document.querySelectorAll('section > *, section form > *, section div > button'),
    ];
    blocks.forEach((block, index) => {
      const next = blocks[index + 1];
      if (!next || next.parentElement !== block.parentElement) return;
      const a = block.getBoundingClientRect();
      const b = next.getBoundingClientRect();
      const apart = b.top >= a.bottom - 1 || b.left >= a.right - 1;
      if (!apart) say('overlaps', block);
    });
    return found;
  });
  expect(problems).toEqual([]);
});

test('R0-17.AC9 a shift shows a 30-character position and person, shortened, with the full text for screen readers', async ({
  page,
}) => {
  expect(longPosition).toHaveLength(30);
  expect(longPerson).toHaveLength(30);
  const chip = page.getByRole('button', {
    name: `${longPosition} ${longPerson} 22:00–06:00 next day draft Licence expired`,
    exact: true,
  });
  await expect(chip).toHaveCount(1);
  for (const words of [longPosition, longPerson]) {
    const line = chip.getByText(words, { exact: true });
    await expect(line).toHaveCSS('text-overflow', 'ellipsis');
    const { cut, inside } = await line.evaluate((element) => {
      const outer = element.closest('button')?.getBoundingClientRect();
      const box = element.getBoundingClientRect();
      return {
        cut: element.scrollWidth > element.clientWidth,
        inside: outer !== undefined && box.left >= outer.left && box.right <= outer.right,
      };
    });
    expect({ cut, inside }).toEqual({ cut: true, inside: true });
  }
  // The time and "+1" are never shortened, and stay on one line.
  const time = await chip.getByText('22:00–06:00').evaluate((element) => ({
    whole: element.scrollWidth <= element.clientWidth + 1 || element.clientWidth === 0,
    lines: element.getClientRects().length,
  }));
  expect(time).toEqual({ whole: true, lines: 1 });
});
