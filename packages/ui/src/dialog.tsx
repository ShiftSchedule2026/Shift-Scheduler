'use client';
import { AlertDialog as BaseAlertDialog } from '@base-ui/react/alert-dialog';
import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import type { ComponentProps } from 'react';
import { closeButtonClass } from './button.js';
import { cx } from './cx.js';
import { Icon } from './icon.js';
import { FromKeyboardProvider, scrimClass, useFromKeyboard, useKeyboardMark } from './overlay.js';

type Styled<Props> = Omit<Props, 'className'> & { className?: string };

function DialogRoot({ onOpenChange, ...props }: BaseDialog.Root.Props) {
  const [fromKeyboard, handleOpenChange] = useFromKeyboard(onOpenChange);
  return (
    <FromKeyboardProvider value={fromKeyboard}>
      <BaseDialog.Root {...props} onOpenChange={handleOpenChange} />
    </FromKeyboardProvider>
  );
}

function AlertDialogRoot({ onOpenChange, ...props }: BaseAlertDialog.Root.Props) {
  const [fromKeyboard, handleOpenChange] = useFromKeyboard(onOpenChange);
  return (
    <FromKeyboardProvider value={fromKeyboard}>
      <BaseAlertDialog.Root {...props} onOpenChange={handleOpenChange} />
    </FromKeyboardProvider>
  );
}

export interface DialogPopupProps extends Styled<BaseDialog.Popup.Props> {
  size?: 'small' | 'default' | 'large';
  /** Names the cross in the corner. Leave it out where the actions are the only way on. */
  closeLabel?: string;
}

// Below `breakpoint-form` a small dialog stays a box and the others fill the screen.
const fill = cx('min-h-dvh form:min-h-0 form:rounded-dialog');
const sizes = {
  small: cx('m-(--space-inset-page) max-w-(--size-dialog-small) rounded-dialog'),
  default: cx(fill, 'form:max-w-(--size-dialog-default)'),
  large: cx(fill, 'form:max-w-(--size-dialog-large)'),
};

function Popup({ size = 'default', closeLabel, className, children, ...props }: DialogPopupProps) {
  const mark = useKeyboardMark();
  return (
    <BaseDialog.Portal>
      <BaseDialog.Backdrop
        {...mark}
        className={cx(
          scrimClass,
          'duration-(--duration-dialog-open) data-ending-style:duration-(--duration-dialog-close)',
        )}
      />
      <BaseDialog.Viewport
        className={cx('fixed inset-0 z-(--z-dialog) flex items-center justify-center')}
      >
        <BaseDialog.Popup
          {...mark}
          {...props}
          data-closable={closeLabel ? '' : undefined}
          className={cx(
            'relative flex max-h-dvh w-full flex-col bg-surface-overlay shadow-dialog outline-none',
            'form:max-h-[85dvh]',
            'transition-[opacity,scale] duration-(--duration-dialog-open) ease-enter',
            'data-starting-style:scale-(--motion-scale-open) data-ending-style:scale-(--motion-scale-open)',
            'data-starting-style:opacity-(--opacity-hidden) data-ending-style:opacity-(--opacity-hidden)',
            'data-ending-style:duration-(--duration-dialog-close) data-ending-style:ease-exit',
            sizes[size],
            className,
          )}
        >
          {children}
          {/* Last, so the first thing in the dialog gets the focus and not the way out of it. */}
          {closeLabel ? (
            <BaseDialog.Close
              aria-label={closeLabel}
              className={cx(
                closeButtonClass,
                'absolute end-(--space-inset-dialog) type-heading-md-semibold',
                // Level with the title.
                'top-[calc(var(--space-inset-dialog)+(1lh-var(--size-control-small))/2)]',
              )}
            >
              <Icon name="close" />
            </BaseDialog.Close>
          ) : null}
        </BaseDialog.Popup>
      </BaseDialog.Viewport>
    </BaseDialog.Portal>
  );
}

function Title({ className, ...props }: Styled<BaseDialog.Title.Props>) {
  return (
    <BaseDialog.Title
      {...props}
      className={cx(
        'px-(--space-inset-dialog) pt-(--space-inset-dialog) type-heading-md-semibold',
        'in-data-closable:pe-[calc(var(--space-inset-dialog)+var(--size-control-small)+var(--space-gap-close))]',
        className,
      )}
    />
  );
}

/** The middle. It scrolls when it is long, while the title and the actions stay. */
function Body({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      {...props}
      className={cx(
        'flex flex-1 flex-col gap-(--space-gap-form) overflow-y-auto px-(--space-inset-dialog) py-(--space-gap-related)',
        className,
      )}
    />
  );
}

function Description({ className, ...props }: Styled<BaseDialog.Description.Props>) {
  return <BaseDialog.Description {...props} className={cx('type-body-md-regular', className)} />;
}

/** The main action comes last. */
function Actions({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      {...props}
      className={cx(
        'flex flex-wrap justify-end gap-(--space-gap-close) p-(--space-inset-dialog) pt-(--space-gap-related)',
        className,
      )}
    />
  );
}

const parts = { Popup, Title, Body, Description, Actions, Close: BaseDialog.Close };

/** A short decision or form. A press outside closes it unless `disablePointerDismissal` is set. */
export const Dialog = { ...parts, Root: DialogRoot, Trigger: BaseDialog.Trigger };

/** Confirms something, or something that can't be undone. Only its actions or Escape close it. */
export const AlertDialog = {
  ...parts,
  Root: AlertDialogRoot,
  Trigger: BaseAlertDialog.Trigger,
};
