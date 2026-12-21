'use client';
import { type ExternalToast, toast as sonner, Toaster as SonnerToaster } from 'sonner';
import type { ReactNode } from 'react';
import { closeButtonClass } from './button.js';
import { cx } from './cx.js';
import { Icon, Spinner } from './icon.js';

type ToastOptions = Pick<ExternalToast, 'id' | 'action' | 'duration'>;

/**
 * Confirms something that has just happened. `loading` stays until `success` or `error` is called
 * with the same `id`; `error` stays until it is closed.
 */
export const toast = {
  success: (message: ReactNode, options?: ToastOptions) => sonner.success(message, options),
  error: (message: ReactNode, options?: ToastOptions) =>
    sonner.error(message, { duration: Infinity, ...options }),
  loading: (message: ReactNode, options?: ToastOptions) => sonner.loading(message, options),
};

export interface ToasterProps {
  /** Names the region that holds the toasts, such as "Notifications". */
  label: string;
  closeLabel: string;
}

/** Put one in the app's layout. F6 moves to the toasts. */
export function Toaster({ label, closeLabel }: ToasterProps) {
  return (
    <SonnerToaster
      position="bottom-right"
      hotkey={['F6']}
      visibleToasts={3}
      // duration-toast-visible; Sonner takes a number and can't read the token.
      duration={6000}
      offset="var(--space-toast-edge)"
      mobileOffset="var(--space-inset-page)"
      closeButton
      containerAriaLabel={label}
      icons={{
        success: <Icon name="check_circle" className={cx('text-status-success-icon')} />,
        error: <Icon name="error" className={cx('text-status-danger-icon')} />,
        loading: <Spinner />,
        close: <Icon name="close" />,
      }}
      toastOptions={{
        unstyled: true,
        closeButtonAriaLabel: closeLabel,
        classNames: {
          toast: cx(
            'flex w-full items-center gap-(--space-gap-close) rounded-banner bg-surface-overlay shadow-overlay',
            'px-(--space-inset-banner) py-(--space-banner-y) type-body-md-medium text-text-primary focus-ring',
          ),
          content: cx('min-w-0 flex-1'),
          actionButton: cx(
            'min-h-(--size-control-small) shrink-0 rounded-control-small px-(--space-gap-close)',
            'type-body-md-semibold text-link-default hover:bg-surface-hover active:bg-surface-pressed focus-ring',
          ),
          closeButton: cx(closeButtonClass, 'order-last'),
        },
      }}
    />
  );
}
