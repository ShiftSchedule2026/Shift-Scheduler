import { expect, test } from '@playwright/test';
import { layoutEmail } from '../../api/src/notifications/email-layout.js';
import { seriousIssues } from './checks';

const url = `https://app.example.test/schedule/${'a-very-long-path-with-no-spaces/'.repeat(6)}`;
const email = layoutEmail({
  subject: 'New shift at Docklands Main Gate',
  firstLine: 'You have a new duty at Docklands Main Gate, Tue 9 Feb, 18:00-06:00.',
  parts: {
    fromName: 'Harbour Guard Security via Okwa',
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

const code = layoutEmail({
  subject: '482913 is your Okwa sign-in code',
  preview: 'It expires in 10 minutes. Never share it.',
  title: 'You already have an account',
  firstLine: `Someone tried to create an account with ${'a-very-long-name.'.repeat(4)}@${'harbour-guard-security-'.repeat(3)}example.com.`,
  secondLine: 'If it was you, sign in with the button below.',
  code: '482913',
  safety: "Didn't just enter your password? Reset your password now.",
  safetyLink: 'Reset your password',
  parts: { fromName: 'Okwa', header: 'Okwa', details: [], button: null, footer: ['Why it came.'] },
  url: 'https://app.example.test/password/forgot',
});

for (const width of [320, 1280]) {
  test(`R0-10.AC1 an account email fits a screen ${width} pixels wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 640 });
    await page.setContent(code.html);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await expect(page.getByText('482913', { exact: true })).toBeVisible();
    await expect(page.getByText('It expires in 10 minutes. Never share it.')).toBeHidden();
    await expect(page.getByRole('link', { name: 'Reset your password' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await seriousIssues(page)).toEqual([]);
  });
}
