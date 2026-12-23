import type { HourCycle } from '@app/contracts';
import { useMemo, useSyncExternalStore } from 'react';

const fallback = 'en-GB';

/**
 * The person's region with English words, the only language there is: `de-DE` gives `en-DE`, so
 * 1.204,5 and a 24-hour clock, but "Mar" and not "Mär".
 */
function localeFor(language: string): string {
  try {
    const locale = `en-${new Intl.Locale(language).maximize().region ?? 'GB'}`;
    return Intl.DateTimeFormat.supportedLocalesOf(locale)[0] ?? fallback;
  } catch {
    return fallback;
  }
}

const noBreak = (text: string) => text.replaceAll(' ', '\u00a0');

/**
 * The one place that turns a date, a time or a number into text (PRD 18.7). `language` is the
 * person's setting. Times here are the reader's own, such as when a page was last loaded, so the
 * zone is left to the device; a shift's times are the site's and come from the time module in
 * @app/contracts, which takes this `hourCycle`.
 */
export function formatter(language: string, timeZone?: string) {
  const locale = localeFor(language);
  const clock = new Intl.DateTimeFormat(locale, { timeZone, timeStyle: 'short' });
  const day = new Intl.DateTimeFormat(locale, {
    timeZone,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  const number = new Intl.NumberFormat(locale);
  const relative = new Intl.RelativeTimeFormat(locale);
  const hourCycle: HourCycle = clock.resolvedOptions().hour12 ? '12h' : '24h';

  return {
    locale,
    hourCycle,
    time: (at: number) => noBreak(clock.format(at)),
    date: (at: number) => noBreak(day.format(at)),
    number: (value: number) => number.format(value),
    /** "in 12 minutes": whole minutes under an hour, rounded up, then whole hours. */
    wait: (milliseconds: number) => {
      const minutes = Math.max(1, Math.ceil(milliseconds / 60_000));
      const text =
        minutes < 60
          ? relative.format(minutes, 'minute')
          : relative.format(Math.ceil(minutes / 60), 'hour');
      return text.replace(/(\d) /, '$1\u00a0');
    },
  };
}

const onLanguageChange = (listener: () => void) => {
  window.addEventListener('languagechange', listener);
  return () => window.removeEventListener('languagechange', listener);
};

/** The person's formats. Until Release 1 stores their setting, the browser's language decides. */
export function useFormat() {
  const language = useSyncExternalStore(
    onLanguageChange,
    () => navigator.language,
    () => fallback,
  );
  return useMemo(() => formatter(language), [language]);
}
