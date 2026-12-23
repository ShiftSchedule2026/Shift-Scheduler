'use client';
import { Drawer } from '@base-ui/react/drawer';
import { type ReactNode, useId, useRef } from 'react';
import { cx } from './cx.js';
import { Icon, type IconName } from './icon.js';
import { FromKeyboardProvider, scrimClass, useFromKeyboard, useKeyboardMark } from './overlay.js';

type Styled<Props> = Omit<Props, 'className'> & { className?: string };

function Root({ onOpenChange, ...props }: Omit<Drawer.Root.Props, 'swipeDirection'>) {
  const [fromKeyboard, handleOpenChange] = useFromKeyboard(onOpenChange);
  return (
    <FromKeyboardProvider value={fromKeyboard}>
      <Drawer.Root {...props} onOpenChange={handleOpenChange} />
    </FromKeyboardProvider>
  );
}

export interface ActionSheetPopupProps extends Omit<Drawer.Popup.Props, 'className' | 'title'> {
  /** The thing the actions are about. It names the sheet. */
  title: ReactNode;
  description?: ReactNode;
  className?: string;
  /** The word on the button that closes the sheet and does nothing. */
  cancelLabel: ReactNode;
}

function Popup({
  title,
  description,
  cancelLabel,
  className,
  children,
  ...props
}: ActionSheetPopupProps) {
  const mark = useKeyboardMark();
  const heading = useRef<HTMLHeadingElement>(null);
  return (
    <Drawer.Portal>
      <Drawer.Backdrop
        {...mark}
        className={cx(
          scrimClass,
          'duration-(--duration-panel-open) data-ending-style:duration-(--duration-panel-close)',
        )}
      />
      <Drawer.Viewport className={cx('fixed inset-0 z-(--z-dialog) flex items-end')}>
        <Drawer.Popup
          initialFocus={heading}
          {...mark}
          {...props}
          className={cx(
            'flex max-h-[85dvh] w-full flex-col rounded-t-dialog bg-surface-overlay shadow-dialog outline-none',
            'pb-[env(safe-area-inset-bottom)] [translate:0_var(--drawer-swipe-movement-y,0)]',
            'transition-[translate,opacity] duration-(--duration-panel-open) ease-slide data-swiping:transition-none',
            'motion-safe:data-starting-style:[translate:0_100%] motion-safe:data-ending-style:[translate:0_100%]',
            'motion-reduce:data-starting-style:opacity-(--opacity-hidden) motion-reduce:data-ending-style:opacity-(--opacity-hidden)',
            'data-ending-style:duration-(--duration-panel-close)',
            className,
          )}
        >
          <span
            aria-hidden="true"
            className={cx(
              'mx-auto mt-(--space-gap-close) h-(--size-sheet-handle-height) w-(--size-sheet-handle-width)',
              'shrink-0 rounded-pill bg-border-divider',
            )}
          />
          <div className={cx('px-(--space-inset-panel) py-(--space-gap-related)')}>
            <Drawer.Title
              ref={heading}
              tabIndex={-1}
              className={cx('type-body-md-semibold outline-none')}
            >
              {title}
            </Drawer.Title>
            {description ? (
              <Drawer.Description className={cx('type-caption-md-regular text-text-secondary')}>
                {description}
              </Drawer.Description>
            ) : null}
          </div>
          <Drawer.Content className={cx('min-h-0 flex-1 overflow-y-auto')}>
            {children}
          </Drawer.Content>
          <Drawer.Close
            className={cx(
              row,
              'mt-(--space-gap-close) justify-center border-t-(length:--border-width-hairline)',
              'border-border-divider type-body-md-semibold hover:bg-surface-hover active:bg-surface-pressed',
            )}
          >
            {cancelLabel}
          </Drawer.Close>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  );
}

const row = cx(
  'flex min-h-(--size-row-menu-item) w-full shrink-0 items-center gap-(--space-gap-related) text-start',
  'px-(--space-inset-panel) py-(--space-gap-tight) focus-ring-inside',
);

export interface ActionSheetItemProps extends Styled<Drawer.Close.Props> {
  icon?: IconName;
  /** The current choice, where the sheet is a choice and not a set of actions. */
  selected?: boolean;
  /** For something that removes a record. Put it last. */
  variant?: 'default' | 'danger';
  /** Why this can't be chosen now. It stays in the sheet and can still be reached and read. */
  disabledReason?: ReactNode;
}

/** Does its action, then the sheet closes. */
function Item({
  icon,
  selected,
  variant = 'default',
  disabledReason,
  className,
  children,
  ...props
}: ActionSheetItemProps) {
  const reasonId = useId();
  const content = (
    <>
      {icon ? <Icon name={icon} /> : null}
      <span className={cx('min-w-0 flex-1')}>
        {children}
        {disabledReason ? (
          <span id={reasonId} className={cx('block type-caption-md-regular text-text-secondary')}>
            {disabledReason}
          </span>
        ) : null}
      </span>
      {selected ? <Icon name="check" className={cx('text-icon-selected')} /> : null}
    </>
  );
  const look = cx(
    row,
    selected ? 'type-body-md-semibold' : 'type-body-md-regular',
    disabledReason
      ? 'cursor-not-allowed text-text-secondary'
      : 'hover:bg-surface-hover active:bg-surface-pressed',
    !disabledReason && variant === 'danger' && 'mt-(--space-gap-related) text-status-danger-text',
    className,
  );
  if (disabledReason) {
    return (
      <button type="button" aria-disabled="true" aria-describedby={reasonId} className={look}>
        {content}
      </button>
    );
  }
  return (
    <Drawer.Close {...props} aria-current={selected || undefined} className={look}>
      {content}
    </Drawer.Close>
  );
}

/** Actions within thumb reach, for touch. */
export const ActionSheet = { Root, Trigger: Drawer.Trigger, Popup, Item };
