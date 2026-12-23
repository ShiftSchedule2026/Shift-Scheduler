import { defineConfig } from 'vitest/config';

// The browser tests in e2e/ belong to Playwright (`pnpm test:e2e`).
export default defineConfig({
  test: { include: ['{app,src,scripts}/**/*.test.{ts,tsx}'] },
});
