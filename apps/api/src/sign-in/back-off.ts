import { type SignInStore, type CountHit } from '@app/db';
import { raiseAlert } from '@app/vendors';
import { type AlertName, thresholds } from '../alerts/thresholds.js';

const minute = 60;

/** Failures for one address before the next try has to wait (R0-09.AC4). */
const freeFailures = 5;

/** Seconds to wait after so many failures in 15 minutes: 1 minute, then twice as long each time. */
export function waitAfter(failures: number): number {
  return failures < freeFailures ? 0 : Math.min(2 ** (failures - freeFailures), 15) * minute;
}

const alert: AlertName = 'failed-sign-ins';
const { over, forOneAddress, minutes } = thresholds[alert];

/** After a failed or refused sign-in: alerts, at most once an hour for each kind (R0-09.AC12). */
export async function watchFailedSignIns(
  store: SignInStore,
  countHit: CountHit,
  emailHash: string,
): Promise<void> {
  const { all, forAddress } = await store.countFailedSignIns(emailHash, minutes);
  const tell = async (kind: string, what: string) => {
    // Counted in the database, so two API instances do not both alert.
    const subject = `${alert}:${kind}`;
    const { hits } = await countHit({ class: 'alert', subject, windowSeconds: 60 * minute });
    if (hits === 1) raiseAlert({ alert, what });
  };
  if (all > over) {
    await tell(
      'all',
      `Failed sign-ins: ${all} across the platform in the last ${minutes} minutes. The threshold is ${over}.`,
    );
  }
  if (forAddress >= forOneAddress) {
    await tell(
      'one-address',
      `Failed sign-ins: ${forAddress} for one email address in the last ${minutes} minutes. The threshold is ${forOneAddress}.`,
    );
  }
}
