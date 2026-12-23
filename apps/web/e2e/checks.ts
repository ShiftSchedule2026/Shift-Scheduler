import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

/** Waits until nothing is fading or sliding, apart from spinners and skeletons, which never end. */
export const settled = (page: Page) =>
  page.waitForFunction(
    () =>
      !document.querySelector(
        '[data-starting-style], [data-ending-style], [data-mounted="false"]',
      ) &&
      document
        .getAnimations()
        .every(
          (animation) =>
            animation.playState !== 'running' ||
            animation.effect?.getComputedTiming().endTime === Infinity,
        ),
  );

/** What axe finds that is serious or critical. */
export async function seriousIssues(page: Page) {
  await settled(page);
  const { violations } = await new AxeBuilder({ page })
    // Base UI's guards: they pass the focus on at once, so it never rests on one (R0-17.AC5).
    .exclude('[data-base-ui-focus-guard]')
    .analyze();
  return violations
    .filter(({ impact }) => impact === 'serious' || impact === 'critical')
    .map(({ id, nodes }) => ({ id, nodes: nodes.map((node) => node.html) }));
}
