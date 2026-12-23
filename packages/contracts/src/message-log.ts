// The values `message_log`'s channel and status columns accept. The database checks are made from
// these lists, so a change here needs a migration.

export const messageLogChannels = ['email', 'sms'] as const;

export const messageLogStatuses = ['sent', 'delivered', 'failed'] as const;
