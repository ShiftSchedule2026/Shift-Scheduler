import { defineConfig } from 'vitest/config';

// Repository-level checks only; each app and package runs its own Vitest.
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    testTimeout: 60_000,
  },
});
