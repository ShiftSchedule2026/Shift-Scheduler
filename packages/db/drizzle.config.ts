import { defineConfig } from 'drizzle-kit';

// Reads the built schema: Drizzle Kit cannot follow the source files' .js imports.
export default defineConfig({
  dialect: 'postgresql',
  schema: './dist/schema.js',
  out: './migrations',
});
