import type { ComponentProps } from 'react';
import { cx } from './cx.js';

const dots = {
  teal: cx('bg-position-teal-dot'),
  violet: cx('bg-position-violet-dot'),
  brown: cx('bg-position-brown-dot'),
  magenta: cx('bg-position-magenta-dot'),
  petrol: cx('bg-position-petrol-dot'),
  sky: cx('bg-position-sky-dot'),
  graphite: cx('bg-position-graphite-dot'),
  orchid: cx('bg-position-orchid-dot'),
  plum: cx('bg-position-plum-dot'),
  grape: cx('bg-position-grape-dot'),
};

export type PositionHue = keyof typeof dots;

export interface PositionTagProps extends ComponentProps<'span'> {
  hue: PositionHue;
  /** The position's name. The dot never appears without it. */
  children: string;
}

/** A position by colour and name, in the text style around it. A long name ends in an ellipsis. */
export function PositionTag({ hue, className, children, ...props }: PositionTagProps) {
  return (
    <span
      {...props}
      className={cx('inline-flex min-w-0 items-center gap-(--space-gap-tight)', className)}
    >
      <span
        aria-hidden="true"
        className={cx('size-(--size-dot-position) shrink-0 rounded-pill', dots[hue])}
      />
      <span className={cx('truncate')}>{children}</span>
    </span>
  );
}
