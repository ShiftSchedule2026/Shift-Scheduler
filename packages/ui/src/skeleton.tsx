import type { ComponentProps } from 'react';
import { cx } from './cx.js';

export interface SkeletonProps extends ComponentProps<'span'> {
  shape?: 'line' | 'circle' | 'block' | 'shift';
}

const shapes = {
  // As tall as a line's letters, inside a line as tall as the text it stands for.
  line: cx('my-[0.25lh] h-[0.5lh] w-3/5 rounded-badge type-body-md-regular'),
  circle: cx('size-(--size-avatar-default) rounded-pill'),
  block: cx('h-(--size-control-default) w-full rounded-control'),
  shift: cx('h-(--size-schedule-shift) w-full rounded-shift'),
};

/** Holds the shape of content while it loads. Put `aria-busy="true"` on the area around it. */
export function Skeleton({ shape = 'line', className, ...props }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      {...props}
      className={cx('block shrink-0 bg-skeleton-base skeleton-pulse', shapes[shape], className)}
    />
  );
}

/** The shape of one List row. */
export function SkeletonListRow() {
  return (
    <span
      aria-hidden="true"
      className={cx(
        'flex min-h-(--size-row-list) items-center gap-(--space-gap-related) bg-surface-raised',
        'px-(--space-inset-list-row) py-(--space-list-row-y)',
      )}
    >
      <Skeleton shape="circle" />
      <span className={cx('flex-1')}>
        <Skeleton />
        <span className={cx('block w-2/3')}>
          <Skeleton />
        </span>
      </span>
    </span>
  );
}
