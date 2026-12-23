import { raiseAlert } from '@app/vendors';
import { type AlertName, thresholds } from './thresholds.js';

const alert: AlertName = 'error-rate';
const { overPercent, atLeast, minutes } = thresholds[alert];

/**
 * Counts this instance's answers, and alerts once when too many are errors. It can alert again
 * after the rate has been back under the threshold.
 */
export function errorRateWatch(now: () => number = Date.now) {
  /** Answers and errors in each of the last minutes. */
  let counts: { minute: number; answers: number; errors: number }[] = [];
  let alerted = false;

  return (status: number): void => {
    const minute = Math.floor(now() / 60_000);
    counts = counts.filter((count) => count.minute > minute - minutes);
    let current = counts.at(-1);
    if (current?.minute !== minute) {
      current = { minute, answers: 0, errors: 0 };
      counts.push(current);
    }
    current.answers += 1;
    if (status >= 500) current.errors += 1;

    const total = (of: 'answers' | 'errors') => counts.reduce((sum, count) => sum + count[of], 0);
    const errors = total('errors');
    const percent = (errors / total('answers')) * 100;
    const over = errors >= atLeast && percent > overPercent;
    if (over && !alerted) {
      raiseAlert({
        alert,
        what: `API error rate: ${percent.toFixed(1)}% of one instance's answers in the last ${minutes} minutes were errors (${errors} of ${total('answers')}). The threshold is ${overPercent}%, with at least ${atLeast} errors.`,
      });
    }
    alerted = over;
  };
}
