import type { SmsRefusal } from './messages.js';

/** SMS one company can send in any 24 hours (R0-21, PRD 21 A27). */
export const dailySmsCap = 100;

/**
 * The mobile numbers we send to, and what one segment costs. Brevo reports credits, not money, so
 * these are its prices of 23 December 2026 ($0.0436 and $0.0578), rounded up. UK numbers that start
 * 070 or 076 look like mobiles but are personal numbers and pagers, which cost more.
 */
const countries = [
  { numbers: /^\+447[1-57-9]\d{8}$/, costMinor: 5 },
  { numbers: /^\+3538[35679]\d{7}$/, costMinor: 6 },
];
export const smsCurrency = 'USD';

const gsm7 = new Set(
  '@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !"#¤%&\'()*+,-./0123456789:;<=>?¡' +
    'ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà',
);
/** Also in the set, but each takes two places. */
const gsm7Double = new Set('\f^{}\\[~]|€');

/** The cost of one SMS, or why it may not be sent. */
export function checkSms(to: string, text: string): { costMinor: number } | SmsRefusal {
  let length = 0;
  for (const character of text) {
    if (gsm7.has(character)) length += 1;
    else if (gsm7Double.has(character)) length += 2;
    else return 'not_gsm7';
  }
  if (length > 160) return 'longer_than_one_segment';
  return countries.find(({ numbers }) => numbers.test(to)) ?? 'country_not_allowed';
}
