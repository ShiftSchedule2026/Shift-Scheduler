'use client';
import { Button as BaseButton } from '@base-ui/react/button';
import {
  Children,
  isValidElement,
  type MouseEvent,
  type ReactNode,
  type Ref,
  useId,
  useLayoutEffect,
  useRef,
} from 'react';
import { cx } from './cx.js';
import { Icon, Spinner } from './icon.js';

export type ButtonVariant = 'primary' | 'secondary' | 'quiet' | 'danger';

export interface ButtonProps extends Omit<BaseButton.Props, 'className' | 'ref'> {
  variant?: ButtonVariant;
  size?: 'default' | 'small';
  /** Working on it: keeps its width and focus, shows a spinner and ignores presses. */
  busy?: boolean;
  /** Why the button can't be used, shown under it. Give one with every `disabled`. */
  disabledReason?: ReactNode;
  className?: string;
  ref?: Ref<HTMLElement>;
}

const variants: Record<ButtonVariant, string> = {
  primary: cx(
    'border-transparent bg-button-primary-background-default text-button-primary-text',
    'hover:bg-button-primary-background-hover active:bg-button-primary-background-pressed',
  ),
  secondary: cx(
    'border-button-secondary-border bg-button-secondary-background-default text-button-secondary-text',
    'hover:border-button-secondary-border-hover hover:bg-button-secondary-background-hover',
    'active:border-button-secondary-border-hover active:bg-button-secondary-background-pressed',
  ),
  quiet: cx(
    'border-transparent bg-button-quiet-background-default text-button-quiet-text',
    'hover:bg-button-quiet-background-hover active:bg-button-quiet-background-pressed',
  ),
  danger: cx(
    'border-transparent bg-button-danger-background-default text-button-danger-text',
    'hover:bg-button-danger-background-hover active:bg-button-danger-background-pressed',
  ),
};

const isIcon = (node: ReactNode) => isValidElement(node) && node.type === Icon;

export function Button({
  variant = 'secondary',
  size = 'default',
  busy = false,
  disabled = false,
  disabledReason,
  focusableWhenDisabled = Boolean(disabledReason),
  className,
  children,
  onClick,
  ref,
  ...props
}: ButtonProps) {
  const reasonId = useId();
  const element = useRef<HTMLElement | null>(null);
  const restingWidth = useRef(0);
  const parts = Children.toArray(children);
  const iconFirst = isIcon(parts[0]);
  const iconLast = parts.length > 1 && isIcon(parts.at(-1));

  // Busy words are often shorter or longer than the label; the button never gets narrower.
  useLayoutEffect(() => {
    if (!element.current) return;
    if (!busy) restingWidth.current = element.current.offsetWidth;
    element.current.style.minWidth = busy ? `${restingWidth.current}px` : '';
  }, [busy, children]);

  const button = (
    <BaseButton
      {...props}
      ref={(node: HTMLElement | null) => {
        element.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      }}
      disabled={disabled}
      focusableWhenDisabled={focusableWhenDisabled}
      aria-busy={busy || undefined}
      aria-describedby={disabled && disabledReason ? reasonId : props['aria-describedby']}
      onClick={(event: MouseEvent<HTMLButtonElement> & { preventBaseUIHandler: () => void }) => {
        if (busy) event.preventDefault();
        else onClick?.(event);
      }}
      className={cx(
        'inline-flex items-center justify-center gap-(--space-gap-icon) text-center type-body-md-semibold',
        'min-w-(--size-button-min) border-(length:--border-width-control) focus-ring',
        'transition-[background-color,border-color,scale] duration-(--duration-hover) ease-feedback',
        size === 'small'
          ? 'min-h-(--size-control-small) rounded-control-small'
          : 'min-h-(--size-control-default) rounded-control',
        iconFirst || busy ? 'ps-(--space-inset-control-icon-side)' : 'ps-(--space-inset-control)',
        iconLast ? 'pe-(--space-inset-control-icon-side)' : 'pe-(--space-inset-control)',
        disabled
          ? 'cursor-not-allowed border-transparent text-button-disabled-text'
          : variants[variant],
        disabled && variant !== 'quiet' && 'bg-button-disabled-background',
        !disabled && !busy && 'active:scale-(--motion-scale-press)',
        className,
      )}
    >
      {busy ? (
        <>
          <Spinner />
          {iconFirst ? parts.slice(1) : children}
        </>
      ) : (
        children
      )}
    </BaseButton>
  );

  if (!disabled || !disabledReason) return button;
  return (
    <span className={cx('inline-flex flex-col items-start gap-(--space-gap-field)')}>
      {button}
      <span id={reasonId} className={cx('type-caption-md-regular text-text-secondary')}>
        {disabledReason}
      </span>
    </span>
  );
}

/** The small cross that closes a dialog, banner or toast. Its name comes from the caller. */
export const closeButtonClass = cx(
  'inline-flex size-(--size-control-small) shrink-0 items-center justify-center rounded-control-small',
  'text-icon-default hover:bg-button-quiet-background-hover active:bg-button-quiet-background-pressed',
  'transition-colors duration-(--duration-hover) ease-feedback focus-ring',
);
