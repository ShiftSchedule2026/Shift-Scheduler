import type { ComponentProps } from 'react';
import { cx } from './cx.js';
import { Icon, type IconName } from './icon.js';

export type CoverageState = 'covered' | 'short' | 'critical' | 'notMeasured' | 'notScheduled';

export interface CoverageWindow {
  /** Anything that tells this window from the day's others, such as its start time. */
  id: string;
  minutes: number;
  /** People scheduled as a share of people needed, from 0 to 1. */
  share: number;
  state: CoverageState;
}

export interface CoverageStripProps extends Omit<ComponentProps<'div'>, 'children'> {
  windows: CoverageWindow[];
  /** The worst state of the day. */
  state: CoverageState;
  /** The word for that state: "Short". */
  children: string;
  /** The rest for screen readers: "Door supervisor, 18:00 to 02:00, 1 of 2". */
  detail?: string;
}

const looks: Record<
  CoverageState,
  { track: string; bar?: string; text: string; icon?: { name: IconName; colour: string } }
> = {
  covered: {
    track: cx('bg-coverage-covered-background'),
    bar: cx('bg-coverage-covered-bar'),
    text: cx('text-coverage-covered-text'),
    icon: { name: 'check_circle', colour: cx('text-coverage-covered-icon') },
  },
  short: {
    track: cx('bg-coverage-short-background'),
    bar: cx('bg-coverage-short-bar'),
    text: cx('text-coverage-short-text'),
    icon: { name: 'warning', colour: cx('text-coverage-short-icon') },
  },
  critical: {
    track: cx('bg-coverage-critical-background'),
    bar: cx('bg-coverage-critical-bar'),
    text: cx('text-coverage-critical-text'),
    icon: { name: 'error', colour: cx('text-coverage-critical-icon') },
  },
  notMeasured: {
    track: cx('bg-coverage-not-measured-background text-coverage-not-measured-bar hatch'),
    text: cx('text-coverage-not-measured-text'),
    icon: { name: 'remove', colour: cx('text-coverage-not-measured-icon') },
  },
  notScheduled: {
    track: cx(
      'border-(length:--border-width-hairline) border-coverage-not-scheduled-bar bg-coverage-not-scheduled-background',
      '[border-style:var(--border-style-unconfirmed)]',
    ),
    text: cx('text-coverage-not-scheduled-text'),
  },
};

/**
 * People needed against people scheduled, over one day. The length of each fill, the icon and the
 * word say it without colour. The list it opens comes with the schedule in Release 4.
 */
export function CoverageStrip({
  windows,
  state,
  children,
  detail,
  className,
  ...props
}: CoverageStripProps) {
  const { icon, text } = looks[state];
  return (
    <div
      {...props}
      data-state={state}
      className={cx(
        'flex min-h-(--size-schedule-coverage-strip) flex-col justify-center gap-(--space-gap-tiny)',
        className,
      )}
    >
      <div aria-hidden="true" className={cx('flex gap-(--space-gap-tiny)')}>
        {windows.map((window) => (
          <span
            key={window.id}
            style={{ flexGrow: window.minutes }}
            className={cx(
              'h-(--size-schedule-coverage-bar) basis-(--space-gap-none) overflow-hidden rounded-coverage-bar',
              'min-w-(--space-inset-shift-x)',
              looks[window.state].track,
            )}
          >
            {looks[window.state].bar ? (
              <span
                style={{ width: `${Math.min(window.share, 1) * 100}%` }}
                className={cx('block h-full', looks[window.state].bar)}
              />
            ) : null}
          </span>
        ))}
      </div>
      <span
        className={cx('flex items-center gap-(--space-gap-tight) type-caption-md-semibold', text)}
      >
        {icon ? <Icon name={icon.name} size="small" className={icon.colour} /> : null}
        {children}
        {detail ? <span className={cx('sr-only')}>{detail}</span> : null}
      </span>
    </div>
  );
}
