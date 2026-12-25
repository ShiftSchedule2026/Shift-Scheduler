import { defineConfig, devices } from '@playwright/test';

const port = 3100;
// CI installs Playwright's own browsers; a laptop uses the Chrome it already has.
const browser = process.env.CI ? {} : { channel: 'chrome' };
const desktop = { width: 1280, height: 800 };
// The narrowest width we promise.
const phone = { width: 360, height: 740 };

const shell = /r0-(18|29)-shell\.spec\.ts$/;

// Browser tests against the built app: `pnpm test:e2e` from the repository root.
export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  // An installed Chrome now and then hangs while it starts. CI never retries.
  retries: process.env.CI ? 0 : 1,
  reporter: 'list',
  use: { baseURL: `http://localhost:${port}` },
  projects: [
    { name: 'desktop', use: { ...browser, viewport: desktop } },
    {
      name: 'phone',
      // A finger, so the touch sizes apply.
      use: { ...devices['Pixel 7'], viewport: phone, ...browser },
    },
    // The shell in the engines of Safari and Firefox (R0-18.AC1, R0-29). Chrome and Edge share Chromium's.
    // In CI only: a laptop may not have these two.
    ...(process.env.CI
      ? (['webkit', 'firefox'] as const).flatMap((browserName) => [
          {
            name: `${browserName} desktop`,
            testMatch: shell,
            use: { browserName, viewport: desktop },
          },
          {
            name: `${browserName} phone`,
            testMatch: shell,
            use: { browserName, viewport: phone },
          },
        ])
      : []),
  ],
  webServer: {
    command: `pnpm exec next start --port ${port}`,
    url: `http://localhost:${port}/catalogue`,
    // Not a real key. The tests answer in PostHog's place in the browser (R0-28), and
    // no-posthog.ts does on the server (R0-25).
    env: {
      CATALOGUE_ENABLED: 'true',
      POSTHOG_KEY: 'phc_example',
      VENDOR_MODE: '',
      NODE_OPTIONS: '--import ./e2e/no-posthog.ts',
    },
  },
});
