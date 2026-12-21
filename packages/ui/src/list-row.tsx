'use client';
import { useRender } from '@base-ui/react/use-render';
import type { ComponentProps, ReactNode } from 'react';
import { cx } from './cx.js';

export interface ListRowRootProps extends useRender.ComponentProps<'button'> {
  selected?: boolean;
  /** Something new here: a dot, and this word for screen readers, such as "Unread". */
  unreadLabel?: ReactNode;
  className?: string;
}

/** One record. The whole row is one target: a button, or a link through `render={<a href />}`. */
function Root({ render, selected, unreadLabel, className, children, ...props }: ListRowRootProps) {
  return useRender({
    defaultTagName: 'button',
    render,
    props: {
      ...(render ? {} : { type: 'button' as const }),
      ...props,
      'aria-current': selected ? ('true' as const) : undefined,
      className: cx(
        'group flex min-h-(--size-row-list) w-full items-center gap-(--space-gap-related) text-start',
        'px-(--space-inset-list-row) py-(--space-list-row-y) focus-ring-inside',
        selected
          ? 'bg-surface-selected'
          : 'bg-surface-raised hover:bg-surface-hover active:bg-surface-pressed',
        className,
      ),
      children: (
        <>
          {children}
          {unreadLabel ? (
            <>
              <span
                aria-hidden="true"
                className={cx(
                  'size-(--size-dot-position) shrink-0 rounded-pill bg-count-unread-dot',
                )}
              />
              <span className={cx('sr-only')}>{unreadLabel}</span>
            </>
          ) : null}
        </>
      ),
    },
  });
}

function Lead({ className, ...props }: ComponentProps<'span'>) {
  return <span {...props} className={cx('inline-flex shrink-0 items-center', className)} />;
}

/** Holds the title and the lines under it. */
function Body({ className, ...props }: ComponentProps<'span'>) {
  return <span {...props} className={cx('flex min-w-0 flex-1 flex-col', className)} />;
}

function Title({ className, ...props }: ComponentProps<'span'>) {
  return <span {...props} className={cx('line-clamp-2 type-body-md-medium', className)} />;
}

function Description({ className, ...props }: ComponentProps<'span'>) {
  return (
    <span
      {...props}
      className={cx(
        'line-clamp-2 type-caption-md-regular text-text-secondary pointer-coarse:type-body-sm-regular',
        className,
      )}
    />
  );
}

/** The third line: a badge, or a problem. */
function Meta({ className, ...props }: ComponentProps<'span'>) {
  return <span {...props} className={cx('mt-(--space-gap-tight) flex', className)} />;
}

function Trail({ className, ...props }: ComponentProps<'span'>) {
  return (
    <span
      {...props}
      className={cx(
        'inline-flex shrink-0 items-center gap-(--space-gap-tight) type-body-md-regular text-text-secondary tabular',
        className,
      )}
    />
  );
}

export const ListRow = { Root, Lead, Body, Title, Description, Meta, Trail };
