'use client';
import { Input as BaseInput } from '@base-ui/react/input';
import { type ComponentProps, createContext, useContext, useRef } from 'react';
import { cx } from './cx.js';
import { Icon, Spinner } from './icon.js';

type Shared = Pick<
  BaseInput.Props,
  'value' | 'defaultValue' | 'onValueChange' | 'disabled' | 'readOnly'
>;
const InputProps = createContext<Shared & { invalid?: boolean | undefined }>({});

export interface TextFieldRootProps extends Shared, Omit<ComponentProps<'div'>, 'defaultValue'> {
  /** Follows `Field.Root` when it is inside one, so it is only needed without a field. */
  invalid?: boolean;
  busy?: boolean;
}

export const fieldBox = cx(
  'flex w-full items-center gap-(--space-gap-icon) px-(--space-inset-field) type-body-md-regular',
  'min-h-(--size-control-default) rounded-control border-(length:--border-width-control)',
  'border-field-border-default bg-field-background-default text-text-primary',
  'transition-colors duration-(--duration-hover) ease-feedback hover:border-field-border-hover',
  'data-disabled:cursor-not-allowed data-disabled:border-field-border-disabled',
  'data-disabled:bg-field-background-disabled data-disabled:text-text-disabled',
  'data-readonly:border-field-border-default data-readonly:bg-field-background-read-only',
  'has-data-invalid:border-field-border-error data-invalid:border-field-border-error',
  'has-data-invalid:border-(length:--border-width-error) data-invalid:border-(length:--border-width-error)',
);

function Root({
  value,
  defaultValue,
  onValueChange,
  disabled,
  readOnly,
  invalid,
  busy,
  className,
  children,
  ...props
}: TextFieldRootProps) {
  const box = useRef<HTMLDivElement>(null);
  return (
    <InputProps value={{ value, defaultValue, onValueChange, disabled, readOnly, invalid }}>
      <div
        {...props}
        ref={box}
        data-disabled={disabled ? '' : undefined}
        data-readonly={readOnly ? '' : undefined}
        // The icon, the unit and the padding all count as the field.
        onMouseDown={(event) => {
          if ((event.target as Element).closest('input, button')) return;
          event.preventDefault();
          box.current?.querySelector('input')?.focus();
        }}
        className={cx(
          fieldBox,
          'focus-ring-within has-focus-visible:border-field-border-active',
          className,
        )}
      >
        {children}
        {busy ? <Spinner /> : null}
        {readOnly ? <Icon name="lock" className={cx('text-icon-default')} /> : null}
      </div>
    </InputProps>
  );
}

function Input({
  className,
  ...props
}: Omit<BaseInput.Props, 'className'> & { className?: string }) {
  const { invalid, ...shared } = useContext(InputProps);
  // An undefined prop would hide what `Field.Root` says, so only the given ones are passed on.
  const given = Object.fromEntries(
    Object.entries({
      ...shared,
      'aria-invalid': invalid || undefined,
      'data-invalid': invalid ? '' : undefined,
    }).filter(([, value]) => value !== undefined),
  );
  return (
    <BaseInput
      {...given}
      {...props}
      className={cx(
        'min-w-0 flex-1 self-stretch bg-transparent outline-none placeholder:text-text-secondary',
        'disabled:cursor-not-allowed',
        className,
      )}
    />
  );
}

/** A leading icon or prefix, or a trailing unit or button. */
function Affix({ className, ...props }: ComponentProps<'span'>) {
  return (
    <span
      {...props}
      className={cx('inline-flex shrink-0 items-center text-text-secondary', className)}
    />
  );
}

export const TextField = { Root, Start: Affix, Input, End: Affix };
