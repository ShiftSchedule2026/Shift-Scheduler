import { defineConfig } from 'vitest/config';

// Every test runs twice: once with the machine in UTC and once in Pacific/Chatham
// (UTC+12:45/+13:45), so a test that leans on the machine's own time zone fails
// (R0-24.AC10, epic 0.7 exit check). The setup file freezes the clock.
const machineZones = ['UTC', 'Pacific/Chatham'] as const;

export default defineConfig({
  test: {
    projects: machineZones.map((zone) => ({
      extends: true,
      test: {
        name: `TZ=${zone}`,
        include: ['src/**/*.test.ts'],
        env: { TZ: zone },
        setupFiles: ['./src/test-setup.ts'],
      },
    })),
  },
});
