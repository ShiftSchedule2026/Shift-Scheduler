import type { IncomingMessage } from 'node:http';
import { setTimeout as sleep } from 'node:timers/promises';
import { type WebhookResponse, webhookResponseSchema } from '@app/contracts';
import { recordDelivery } from '@app/db';
import { type DeliveryReport, readBrevoWebhook, readResendWebhook } from '@app/vendors/messages';
import { Controller, HttpCode, Post, type RawBodyRequest, Req } from '@nestjs/common';
import { Public } from '../access/access.js';
import { Endpoint } from '../http/endpoint.js';
import { ApiProblem } from '../http/problem.js';

type Call = RawBodyRequest<IncomingMessage>;

/**
 * Where Resend and Brevo report what became of a message. The body is theirs, not ours, so the
 * wrapper reads it, after checking who sent it.
 */
@Controller('webhooks')
@Public()
export class WebhooksController {
  @Post('resend')
  @HttpCode(200)
  @Endpoint({ response: webhookResponseSchema })
  resend(@Req() call: Call): Promise<WebhookResponse> {
    return record(readResendWebhook(call));
  }

  @Post('brevo')
  @HttpCode(200)
  @Endpoint({ response: webhookResponseSchema })
  brevo(@Req() call: Call): Promise<WebhookResponse> {
    return record(readBrevoWebhook(call));
  }
}

async function record(report: DeliveryReport): Promise<WebhookResponse> {
  if (!report.verified) throw new ApiProblem('not_signed_in');
  const { delivery } = report;
  if (delivery && !(await recordDelivery(delivery))) {
    // A message's row is saved just after the provider takes it, so a quick report can come first.
    await sleep(2000);
    // Still unknown: another environment's message. An error would only make the provider repeat it.
    await recordDelivery(delivery);
  }
  return { status: 'ok' };
}
