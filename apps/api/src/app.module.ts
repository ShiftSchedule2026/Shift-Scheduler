import { Module } from '@nestjs/common';
import { MeController } from './access/me.controller.js';
import { HealthController } from './health/health.controller.js';
import { WebhooksController } from './messages/webhooks.controller.js';
import { SignInController } from './sign-in/sign-in.controller.js';

@Module({
  controllers: [HealthController, MeController, SignInController, WebhooksController],
})
export class AppModule {}
