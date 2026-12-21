import 'reflect-metadata';
import { writeFileSync } from 'node:fs';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { openApiDocument } from './http/openapi.js';
import { listRoutes } from './http/routes.js';

// Last step of `pnpm build`: writes the committed apps/api/openapi.json. Preview mode reads the
// modules without starting anything, so a build needs no environment or database.
const app = await NestFactory.createApplicationContext(AppModule, {
  preview: true,
  logger: ['error'],
});
const document = openApiDocument(listRoutes(app));
writeFileSync(
  new URL('../openapi.json', import.meta.url),
  `${JSON.stringify(document, null, 2)}\n`,
);
