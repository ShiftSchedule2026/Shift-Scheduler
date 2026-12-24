import { z } from 'zod';

// The values `message_log`'s channel and status columns accept. The database checks are made from
// these lists, so a change here needs a migration.

export const messageLogChannels = ['email', 'sms'] as const;

export const messageLogStatuses = ['sent', 'delivered', 'failed'] as const;

/** The answer to a provider's delivery webhook. The provider reads only its status. */
export const webhookResponseSchema = z.object({ status: z.literal('ok') });

export type WebhookResponse = z.infer<typeof webhookResponseSchema>;
