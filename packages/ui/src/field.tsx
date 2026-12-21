'use client';
import { Field as BaseField } from '@base-ui/react/field';
import { Fieldset as BaseFieldset } from '@base-ui/react/fieldset';
import { type ComponentProps, createContext, type ReactNode, useContext } from 'react';
import { cx } from './cx.js';
import { Icon } from './icon.js';

const FieldState = createContext({ invalid: false, warning: false });
type Styled<Props> = Omit<Props, 'className'> & { className?: string };

export interface FieldRootProps extends Styled<BaseField.Root.Props> {
  /** Shows `Field.Warning` in place of the help. The form can still be saved. */
  warning?: boolean;
}

function Root({ invalid = false, warning = false, className, ...props }: FieldRootProps) {
  return (
    <FieldState value={{ invalid, warning }}>
      <BaseField.Root {...props} invalid={invalid} className={cx('flex flex-col', className)} />
    </FieldState>
  );
}

export interface FieldLabelProps extends Styled<BaseField.Label.Props> {
  /** The word that marks a field as optional, such as "(optional)". */
  optional?: ReactNode;
}

function Label({ optional, className, children, ...props }: FieldLabelProps) {
  return (
    <BaseField.Label
      {...props}
      className={cx(
        'mb-(--space-gap-field) self-start type-body-md-medium data-disabled:text-text-disabled',
        className,
      )}
    >
      {children}
      {optional ? (
        <span className={cx('ms-(--space-gap-tight) type-body-md-regular text-text-secondary')}>
          {optional}
        </span>
      ) : null}
    </BaseField.Label>
  );
}

const line = cx('mt-(--space-gap-field) type-caption-md-regular');
const message = cx('flex items-start gap-(--space-gap-tight)');

function Description({ className, ...props }: Styled<BaseField.Description.Props>) {
  const { invalid, warning } = useContext(FieldState);
  if (invalid || warning) return null;
  return (
    <BaseField.Description {...props} className={cx(line, 'text-text-secondary', className)} />
  );
}

/** Shows while the field is `invalid`. The region is always there, so a late message is read out. */
function FieldError({ className, children, ...props }: Styled<BaseField.Error.Props>) {
  const { invalid } = useContext(FieldState);
  return (
    <div aria-live="polite">
      {invalid ? (
        <BaseField.Error
          {...props}
          match
          className={cx(line, message, 'text-text-error', className)}
        >
          <Icon name="error" size="small" />
          <span>{children}</span>
        </BaseField.Error>
      ) : null}
    </div>
  );
}

function Warning({ className, children, ...props }: Styled<BaseField.Description.Props>) {
  const { invalid, warning } = useContext(FieldState);
  return (
    <div aria-live="polite">
      {warning && !invalid ? (
        <BaseField.Description
          {...props}
          className={cx(line, message, 'text-text-warning', className)}
        >
          <Icon name="warning" size="small" />
          <span>{children}</span>
        </BaseField.Description>
      ) : null}
    </div>
  );
}

/** The frame round every input: label, control, then help or a message. */
export const Field = { Root, Label, Description, Error: FieldError, Warning };

function FieldsetRoot({ className, ...props }: Styled<BaseFieldset.Root.Props>) {
  return <BaseFieldset.Root {...props} className={cx('flex flex-col', className)} />;
}

function Legend({ className, ...props }: Styled<ComponentProps<typeof BaseFieldset.Legend>>) {
  return (
    <BaseFieldset.Legend
      {...props}
      className={cx('mb-(--space-gap-field) type-body-md-medium', className)}
    />
  );
}

/** Several controls under one name, such as a set of checkboxes or radios. */
export const Fieldset = { Root: FieldsetRoot, Legend };
