import type { ComponentProps } from 'react';
import { cx } from './cx.js';
import { Icon, type IconProps } from './icon.js';

export interface EmptyStateRootProps extends ComponentProps<'div'> {
  /** `panel` is the small version: no icon, from the left edge. */
  layout?: 'page' | 'panel';
}

function Root({ layout = 'page', className, ...props }: EmptyStateRootProps) {
  return (
    <div
      {...props}
      className={cx(
        'flex w-full max-w-(--size-empty-state-max) flex-col',
        layout === 'page' ? 'mx-auto items-center text-center' : 'items-start',
        className,
      )}
    />
  );
}

/** `failed` is for a list that didn't load. */
function StateIcon({
  tone = 'default',
  className,
  ...props
}: Omit<IconProps, 'size'> & { tone?: 'default' | 'failed' }) {
  return (
    <Icon
      {...props}
      size="display"
      className={cx(
        'mb-(--space-gap-related)',
        tone === 'failed' ? 'text-status-danger-icon' : 'text-icon-default',
        className,
      )}
    />
  );
}

function Title({
  level: Heading = 'h2',
  className,
  ...props
}: ComponentProps<'h2'> & { level?: 'h1' | 'h2' | 'h3' }) {
  return <Heading {...props} className={cx('type-heading-sm-semibold', className)} />;
}

function Description({ className, ...props }: ComponentProps<'p'>) {
  return (
    <p
      {...props}
      className={cx('mt-(--space-gap-close) type-body-md-regular text-text-secondary', className)}
    />
  );
}

function Actions({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      {...props}
      className={cx(
        'mt-(--space-gap-section) flex flex-wrap justify-center gap-(--space-gap-close)',
        className,
      )}
    />
  );
}

export const EmptyState = { Root, Icon: StateIcon, Title, Description, Actions };
