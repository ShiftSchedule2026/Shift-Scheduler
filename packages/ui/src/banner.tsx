'use client';
import { type ComponentProps, createContext, use } from 'react';
import { closeButtonClass } from './button.js';
import { cx } from './cx.js';
import { Icon } from './icon.js';
import { statusIconColours, statusIcons } from './status-badge.js';

export type BannerVariant = 'info' | 'success' | 'warning' | 'danger' | 'offline';

// A warning or a failure stays until its cause goes, so only info and success can be closed.
type Closing =
  | { variant?: 'info' | 'success'; onClose: () => void; closeLabel: string }
  | { variant?: BannerVariant; onClose?: never; closeLabel?: never };

export type BannerRootProps = Omit<ComponentProps<'div'>, 'children'> &
  Pick<ComponentProps<'div'>, 'children'> &
  Closing;

const looks: Record<BannerVariant, string> = {
  info: cx('border-status-info-border bg-status-info-background-subtle'),
  success: cx('border-status-success-border bg-status-success-background-subtle'),
  warning: cx('border-status-warning-border bg-status-warning-background-subtle'),
  danger: cx('border-status-danger-border bg-status-danger-background-subtle'),
  offline: cx('border-status-neutral-border bg-status-neutral-background-subtle'),
};

const titles: Record<BannerVariant, string> = {
  info: cx('text-status-info-text'),
  success: cx('text-status-success-text'),
  warning: cx('text-status-warning-text'),
  danger: cx('text-status-danger-text'),
  offline: cx('text-status-neutral-text'),
};

const Variant = createContext<BannerVariant>('info');

function Root({
  variant = 'info',
  onClose,
  closeLabel,
  className,
  children,
  ...props
}: BannerRootProps) {
  const status = variant === 'offline' ? 'neutral' : variant;
  return (
    <Variant value={variant}>
      <div
        role={variant === 'danger' ? 'alert' : 'status'}
        {...props}
        className={cx(
          'flex w-full items-start gap-(--space-gap-close) px-(--space-inset-banner) py-(--space-banner-y) type-body-md-regular',
          'rounded-banner border-(length:--border-width-hairline)',
          looks[variant],
          className,
        )}
      >
        <Icon
          name={variant === 'offline' ? 'wifi_off' : (statusIcons[status] ?? 'info')}
          className={statusIconColours[status]}
        />
        <div
          className={cx(
            'flex min-w-0 flex-1 flex-col gap-x-(--space-gap-group) gap-y-(--space-gap-close)',
            'form:flex-row form:flex-wrap form:items-center form:justify-between',
          )}
        >
          {children}
        </div>
        {onClose ? (
          <button
            type="button"
            aria-label={closeLabel}
            onClick={onClose}
            className={cx(closeButtonClass, 'my-[calc((1lh-var(--size-control-small))/2)]')}
          >
            <Icon name="close" />
          </button>
        ) : null}
      </div>
    </Variant>
  );
}

/** The title and the text. */
function Text({ className, ...props }: ComponentProps<'div'>) {
  return <div {...props} className={cx('max-w-(--size-layout-text-max)', className)} />;
}

function Title({ className, ...props }: ComponentProps<'p'>) {
  return <p {...props} className={cx('type-body-md-semibold', titles[use(Variant)], className)} />;
}

function Description({ className, ...props }: ComponentProps<'p'>) {
  return <p {...props} className={cx('type-body-md-regular text-text-primary', className)} />;
}

/** One action, two at most: a small secondary button or a link. */
function Action({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      {...props}
      className={cx(
        'flex flex-wrap gap-(--space-gap-close)',
        // Beside the title, the button must not push it off the icon's line.
        'form:my-[calc((1lh-var(--size-control-small))/2)]',
        className,
      )}
    />
  );
}

export const Banner = { Root, Text, Title, Description, Action };
