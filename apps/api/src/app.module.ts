import { Module } from '@nestjs/common';
import { HealthController } from './health/health.controller.js';
import { WebhooksController } from './messages/webhooks.controller.js';

@Module({
  controllers: [HealthController, WebhooksController],
})
export class AppModule {}
