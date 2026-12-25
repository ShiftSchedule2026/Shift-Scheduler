import { Module } from '@nestjs/common';
import { HealthController } from './health/health.controller.js';
import { WebhooksController } from './messages/webhooks.controller.js';
import { SignInController } from './sign-in/sign-in.controller.js';

@Module({
  controllers: [HealthController, SignInController, WebhooksController],
})
export class AppModule {}
