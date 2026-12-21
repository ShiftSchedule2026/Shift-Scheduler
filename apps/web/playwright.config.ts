import { defineConfig, devices } from '@playwright/test';

const port = 3100;
// CI installs Playwright's own Chromium; a laptop uses the Chrome it already has.
const browser = process.env.CI ? {} : { channel: 'chrome' };

// Browser tests against the built app: `pnpm test:e2e` from the repository root.
export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  // An installed Chrome now and then hangs while it starts. CI never retries.
  retries: process.env.CI ? 0 : 1,
  reporter: 'list',
  use: { baseURL: `http://localhost:${port}`, ...browser },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 800 } } },
    {
      name: 'phone',
      // A finger, so the touch sizes apply, at the narrowest width we promise.
      use: { ...devices['Pixel 7'], viewport: { width: 360, height: 740 }, ...browser },
    },
  ],
  webServer: {
    command: `pnpm exec next start --port ${port}`,
    url: `http://localhost:${port}/catalogue`,
    env: { CATALOGUE_ENABLED: 'true' },
  },
});
