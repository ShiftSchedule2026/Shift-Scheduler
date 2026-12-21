'use client';
import { Select as BaseSelect } from '@base-ui/react/select';
import type { ReactNode } from 'react';
import { cx } from './cx.js';
import { Icon } from './icon.js';
import { FromKeyboardProvider, useFromKeyboard, useKeyboardMark } from './overlay.js';
import { fieldBox } from './text-field.js';

type Styled<Props> = Omit<Props, 'className'> & { className?: string };

function Root<Value, Multiple extends boolean | undefined = false>({
  onOpenChange,
  ...props
}: BaseSelect.Root.Props<Value, Multiple>) {
  const [fromKeyboard, handleOpenChange] = useFromKeyboard(onOpenChange);
  return (
    <FromKeyboardProvider value={fromKeyboard}>
      <BaseSelect.Root {...props} onOpenChange={handleOpenChange} />
    </FromKeyboardProvider>
  );
}

export interface SelectTriggerProps extends Styled<Omit<BaseSelect.Trigger.Props, 'children'>> {
  /** Shown until something is chosen, such as "Choose position". */
  placeholder?: ReactNode;
}

function Trigger({ placeholder, className, ...props }: SelectTriggerProps) {
  return (
    <BaseSelect.Trigger
      {...props}
      className={cx(
        fieldBox,
        'justify-between text-start focus-ring data-popup-open:border-field-border-active',
        className,
      )}
    >
      <BaseSelect.Value
        placeholder={placeholder}
        className={cx('min-w-0 truncate data-placeholder:text-text-secondary')}
      />
      <Icon name="keyboard_arrow_down" className={cx('text-icon-default')} />
    </BaseSelect.Trigger>
  );
}

function Popup({ className, children, ...props }: Styled<BaseSelect.Popup.Props>) {
  const mark = useKeyboardMark();
  return (
    <BaseSelect.Portal>
      <BaseSelect.Positioner
        alignItemWithTrigger={false}
        align="start"
        className={cx('z-(--z-menu) py-(--space-gap-tight) outline-none')}
      >
        <BaseSelect.Popup
          {...mark}
          {...props}
          className={cx(
            'w-(--anchor-width) min-w-(--size-menu-min) rounded-menu bg-surface-overlay shadow-overlay',
            'origin-(--transform-origin) transition-[opacity,scale,translate] outline-none',
            'duration-(--duration-menu-open) ease-enter',
            'data-starting-style:scale-(--motion-scale-open) data-ending-style:scale-(--motion-scale-open)',
            'data-starting-style:-translate-y-(--motion-offset-open)',
            'data-starting-style:opacity-(--opacity-hidden) data-ending-style:opacity-(--opacity-hidden)',
            'data-ending-style:duration-(--duration-menu-close) data-ending-style:ease-exit',
            className,
          )}
        >
          <BaseSelect.List
            className={cx(
              'max-h-[min(var(--size-list-max),var(--available-height))] overflow-y-auto p-(--space-inset-menu)',
            )}
          >
            {children}
          </BaseSelect.List>
        </BaseSelect.Popup>
      </BaseSelect.Positioner>
    </BaseSelect.Portal>
  );
}

export interface SelectItemProps extends Styled<BaseSelect.Item.Props> {
  /** Why this can't be chosen. It stays in the list and can still be reached and read. */
  disabledReason?: ReactNode;
  /** What to know before choosing this. It can still be chosen. */
  warning?: ReactNode;
}

function Item({
  disabledReason,
  warning,
  disabled = Boolean(disabledReason),
  className,
  children,
  ...props
}: SelectItemProps) {
  const note = disabledReason ?? warning;
  return (
    <BaseSelect.Item
      {...props}
      disabled={disabled}
      className={cx(
        'flex min-h-(--size-row-menu-item) items-center gap-(--space-gap-icon) rounded-menu-item',
        'px-(--space-inset-menu-item) py-(--space-gap-tight) type-body-md-regular outline-none select-none',
        disabled
          ? 'text-text-secondary'
          : 'cursor-pointer data-highlighted:bg-surface-hover active:bg-surface-pressed',
        'focus-ring-inside data-selected:bg-surface-selected data-selected:type-body-md-semibold',
        'data-selected:text-text-selected',
        className,
      )}
    >
      <span className={cx('min-w-0 flex-1')}>
        <BaseSelect.ItemText>{children}</BaseSelect.ItemText>
        {note ? (
          <span
            className={cx(
              'flex items-center gap-(--space-gap-tight) type-caption-md-regular text-text-secondary',
            )}
          >
            <Icon
              name={disabledReason ? 'error' : 'warning'}
              size="small"
              className={
                disabledReason ? cx('text-status-danger-icon') : cx('text-status-warning-icon')
              }
            />
            {note}
          </span>
        ) : null}
      </span>
      <BaseSelect.ItemIndicator>
        <Icon name="check" className={cx('text-icon-selected')} />
      </BaseSelect.ItemIndicator>
    </BaseSelect.Item>
  );
}

function GroupLabel({ className, ...props }: Styled<BaseSelect.GroupLabel.Props>) {
  return (
    <BaseSelect.GroupLabel
      {...props}
      className={cx(
        'px-(--space-inset-menu-item) py-(--space-gap-tight) type-caption-md-semibold text-text-secondary',
        className,
      )}
    />
  );
}

export const Select = { Root, Trigger, Popup, Item, Group: BaseSelect.Group, GroupLabel };
