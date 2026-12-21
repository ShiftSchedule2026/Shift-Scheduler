import { defineConfig } from 'vitest/config';

// Each file builds its own database; the first one to run may also create the roles.
export default defineConfig({
  test: { include: ['src/**/*.test.ts'], testTimeout: 30_000, hookTimeout: 60_000 },
});
