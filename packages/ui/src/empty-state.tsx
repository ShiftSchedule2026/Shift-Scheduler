import type { ComponentProps } from 'react';
import { cx } from './cx.js';
import { Icon, type IconProps } from './icon.js';

export interface EmptyStateRootProps extends ComponentProps<'div'> {
  /**
   * `panel` is the small version: no icon, from the left edge. `screen` stands in for a whole page,
   * under its header: an error, no permission, not found.
   */
  layout?: 'page' | 'panel' | 'screen';
}

function Root({ layout = 'page', className, ...props }: EmptyStateRootProps) {
  return (
    <div
      {...props}
      className={cx(
        'flex w-full max-w-(--size-empty-state-max) flex-col',
        layout === 'panel' ? 'items-start' : 'mx-auto items-center text-center',
        layout === 'screen' && 'pt-(--space-gap-region)',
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

/** `large` goes with the `screen` layout. */
function Title({
  level: Heading = 'h2',
  size = 'default',
  className,
  ...props
}: ComponentProps<'h2'> & { level?: 'h1' | 'h2' | 'h3'; size?: 'default' | 'large' }) {
  return (
    <Heading
      {...props}
      className={cx(
        size === 'large' ? 'type-heading-lg-semibold' : 'type-heading-sm-semibold',
        // A page's title takes focus when the page opens, but it is not a control.
        'outline-none',
        className,
      )}
    />
  );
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
        'max-form:flex-col max-form:self-stretch',
        className,
      )}
    />
  );
}

/** What to quote when asking for help, with a button that copies it. */
function Reference({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      {...props}
      className={cx(
        'mt-(--space-gap-section) flex flex-wrap items-center justify-center gap-(--space-gap-close)',
        'type-caption-md-regular wrap-anywhere text-text-secondary tabular',
        className,
      )}
    />
  );
}

export const EmptyState = { Root, Icon: StateIcon, Title, Description, Actions, Reference };
