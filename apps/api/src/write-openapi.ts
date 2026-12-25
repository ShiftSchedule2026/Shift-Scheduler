import 'reflect-metadata';
import { writeFileSync } from 'node:fs';
import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { openApiDocument } from './http/openapi.js';
import { listRoutes } from './http/routes.js';
import { JsonLogger } from './logging/logger.js';
import { SignInModule } from './sign-in/sign-in.module.js';

// Last step of `pnpm build`: writes the committed apps/api/openapi.json. Preview mode reads the
// modules without starting anything, so a build needs no environment or database.
@Module({ imports: [SignInModule.with({}, { origins: [], logger: new JsonLogger() }), AppModule] })
class RoutesModule {}

const app = await NestFactory.createApplicationContext(RoutesModule, {
  preview: true,
  logger: ['error'],
});
const document = openApiDocument(listRoutes(app));
writeFileSync(
  new URL('../openapi.json', import.meta.url),
  `${JSON.stringify(document, null, 2)}\n`,
);
