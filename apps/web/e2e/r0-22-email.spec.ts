import { expect, test } from '@playwright/test';
import { layoutEmail } from '../../api/src/notifications/email-layout.js';
import { seriousIssues } from './checks';

const url = `https://app.example.test/schedule/${'a-very-long-path-with-no-spaces/'.repeat(6)}`;
const email = layoutEmail({
  subject: 'New shift at Docklands Main Gate',
  firstLine: 'You have a new duty at Docklands Main Gate, Tue 9 Feb, 18:00-06:00.',
  parts: {
    fromName: 'Harbour Guard Security via Shift Scheduler',
    header: 'Harbour Guard Security',
    details: [
      { label: 'Site', value: 'Docklands Main Gate North East' },
      { label: 'Position', value: 'Donaudampfschifffahrtselektrizitätenhauptbetriebswerk' },
    ],
    button: 'View the duty and everything that belongs to it',
    footer: [
      'Sent to you as part of Harbour Guard Security.',
      'You can turn this off in Settings.',
    ],
  },
  url,
});

for (const width of [320, 600, 1280]) {
  test(`R0-22.AC8 an email fits a screen ${width} pixels wide`, async ({ page }) => {
    const requests: string[] = [];
    page.on('request', (request) => requests.push(request.url()));
    await page.setViewportSize({ width, height: 640 });
    await page.setContent(email.html);

    const shown = await page.evaluate(() => ({
      width: document.documentElement.scrollWidth,
      // Text cut off or hanging out of its box does not always widen the page.
      outside: [...document.querySelectorAll('p, a, td')]
        .filter((element) => {
          const { left, right } = element.getBoundingClientRect();
          return left < 0 || right > window.innerWidth;
        })
        .map((element) => element.textContent),
    }));
    expect(shown).toEqual({ width, outside: [] });
    await expect(page.getByRole('link', { name: 'View the duty' })).toBeVisible();
    await expect(page.getByRole('link', { name: url })).toBeVisible();
    // It loads nothing: no image, font or tracking.
    expect(requests).toEqual([]);
    expect(await seriousIssues(page)).toEqual([]);
  });
}
