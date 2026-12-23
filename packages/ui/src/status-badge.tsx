import type { ComponentProps } from 'react';
import { cx } from './cx.js';
import { Icon, type IconName } from './icon.js';

export type StatusVariant = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

export interface StatusBadgeProps extends ComponentProps<'span'> {
  variant?: StatusVariant;
  /** Neutral has no icon of its own; the others default to the one for their meaning. */
  icon?: IconName;
}

export const statusIcons = {
  neutral: undefined,
  info: 'info',
  success: 'check_circle',
  warning: 'warning',
  danger: 'error',
} as const;

const looks: Record<StatusVariant, string> = {
  neutral: cx('bg-status-neutral-background text-status-neutral-text'),
  info: cx('bg-status-info-background text-status-info-text'),
  success: cx('bg-status-success-background text-status-success-text'),
  warning: cx('bg-status-warning-background text-status-warning-text'),
  danger: cx('bg-status-danger-background text-status-danger-text'),
};

export const statusIconColours: Record<StatusVariant, string> = {
  neutral: cx('text-status-neutral-icon'),
  info: cx('text-status-info-icon'),
  success: cx('text-status-success-icon'),
  warning: cx('text-status-warning-icon'),
  danger: cx('text-status-danger-icon'),
};

/** The state of one record, in an icon and a word. Never pressed. */
export function StatusBadge({
  variant = 'neutral',
  icon = statusIcons[variant],
  className,
  children,
  ...props
}: StatusBadgeProps) {
  return (
    <span
      {...props}
      className={cx(
        'inline-flex min-h-(--size-badge) items-center gap-(--space-gap-tight) rounded-badge',
        'px-(--space-inset-badge) type-caption-md-semibold',
        looks[variant],
        className,
      )}
    >
      {icon ? <Icon name={icon} size="small" className={statusIconColours[variant]} /> : null}
      {children}
    </span>
  );
}
