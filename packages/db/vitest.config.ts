import { defineConfig } from 'vitest/config';

// Each file builds its own database; the first one to run may also create the roles, which the
// whole server shares, so the files take turns.
export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
