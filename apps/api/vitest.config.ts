import { defineConfig } from 'vitest/config';

// The setup file fails any test in which a response did not match its schema (R0-14).
export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    setupFiles: ['./src/test-setup.ts'],
  },
});
