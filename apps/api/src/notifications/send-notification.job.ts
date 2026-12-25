import { idSchema } from '@app/contracts';
import { setNotificationState, takeQueuedNotification, type Transaction } from '@app/db';
import { sendEmail, sendSms } from '@app/vendors/messages';
import { z } from 'zod';
import { defineJob } from '../jobs/define-job.js';
import { layoutEmail } from './email-layout.js';
import { webAddress } from './web-address.js';

type Queued = NonNullable<Awaited<ReturnType<typeof takeQueuedNotification>>>;

/** Sends one `notification` row on its channel. `notify` queues it. */
export const sendNotification = defineJob({
  name: 'send-notification',
  scope: 'company',
  payload: z.object({ companyId: idSchema, notificationId: idSchema }),
  key: ({ notificationId }) => notificationId,
  // The last try comes 4 to 8 hours after the first: about the 6 of NOTIFICATIONS.md. Resend knows
  // a repeat for 24. An urgent message, from Release 2 on, needs a job that gives up in 15 minutes.
  retry: { limit: 9, delaySeconds: 30 },
  run: async ({ notificationId }, tx) => {
    const queued = await takeQueuedNotification(tx, notificationId);
    // Sent already, by a run whose end the job queue did not hear about.
    if (!queued) return;
    // Before the send: nothing that could fail may come after an SMS has gone.
    await setNotificationState(tx, notificationId, 'sent');
    const error = await send(tx, queued);
    if (error) await setNotificationState(tx, notificationId, 'failed', error);
  },
  onLastFailure: async ({ notificationId }, tx) => {
    if (await takeQueuedNotification(tx, notificationId)) {
      await setNotificationState(tx, notificationId, 'failed', 'gave_up');
    }
  },
});

/** Hands it to the provider. Gives back why it was not sent; throws when it may work later. */
async function send(tx: Transaction, queued: Queued): Promise<string | undefined> {
  const { id, channel, title, body, link, emailParts, email, phone } = queued;
  if (channel === 'email' && emailParts) {
    if (!email) return 'no_address';
    const content = { subject: title, firstLine: body, parts: emailParts };
    const { status } = await sendEmail(tx, {
      to: email,
      fromName: emailParts.fromName,
      subject: title,
      ...layoutEmail({ ...content, url: link === null ? null : webAddress(link) }),
      // The same for every try, so Resend sends it once (AC1).
      key: id,
      notificationId: id,
    });
    return status === 'sent' ? undefined : 'refused_by_provider';
  }
  if (channel === 'sms') {
    if (!phone) return 'no_address';
    const result = await sendSms(tx, { to: phone, text: body, notificationId: id });
    if (result.status === 'refused') return result.reason;
    return result.status === 'sent' ? undefined : 'refused_by_provider';
  }
  throw new Error(`Nothing sends a notification on the channel ${channel} yet.`);
}
