import { defineConfig } from 'vitest/config';

// The setup file fails any test in which a response did not match its schema (R0-14).
export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    // Without it, a sign-up would ask the live list of breached passwords, which needs no key.
    env: { VENDOR_MODE: 'fake' },
    setupFiles: ['./src/test-setup.ts'],
  },
});
