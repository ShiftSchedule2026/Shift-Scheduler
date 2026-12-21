'use client';
import { Checkbox as BaseCheckbox } from '@base-ui/react/checkbox';
import { CheckboxGroup as BaseCheckboxGroup } from '@base-ui/react/checkbox-group';
import { Radio as BaseRadio } from '@base-ui/react/radio';
import { RadioGroup as BaseRadioGroup } from '@base-ui/react/radio-group';
import { type ReactNode, useId } from 'react';
import { cx } from './cx.js';
import { Icon } from './icon.js';

type Styled<Props> = Omit<Props, 'className'> & { className?: string };

interface ChoiceProps {
  /** The label. Written so that ticked means yes. */
  children: ReactNode;
  /** A second line that explains the choice. */
  description?: ReactNode;
}

const box = cx(
  'inline-flex size-(--size-checkbox-box) shrink-0 items-center justify-center',
  'border-(length:--border-width-control) border-field-border-default bg-field-background-default',
  'text-control-mark transition-[scale] duration-(--duration-press) focus-ring',
  'group-hover:border-field-border-hover active:scale-(--motion-scale-press)',
  'data-checked:border-control-checked-default data-checked:bg-control-checked-default',
  'group-hover:data-checked:border-control-checked-hover group-hover:data-checked:bg-control-checked-hover',
  'data-indeterminate:border-control-checked-default data-indeterminate:bg-control-checked-default',
  'data-invalid:border-(length:--border-width-error) data-invalid:border-field-border-error',
  'data-disabled:border-field-border-disabled data-disabled:bg-field-background-disabled',
  'data-disabled:data-checked:border-control-checked-disabled data-disabled:data-checked:bg-control-checked-disabled',
);

/** The label is part of the target, so the whole row can be pressed. */
function Choice({
  labelId,
  descriptionId,
  disabled,
  description,
  control,
  children,
}: ChoiceProps & {
  labelId: string;
  descriptionId: string;
  disabled: boolean | undefined;
  control: ReactNode;
}) {
  return (
    <div className={cx('flex flex-col')}>
      <label
        className={cx(
          'group flex min-h-(--size-control-target-min) items-center gap-(--space-gap-close)',
          'self-start type-body-md-regular',
          disabled ? 'cursor-not-allowed text-text-disabled' : 'cursor-pointer',
        )}
      >
        {control}
        <span id={labelId}>{children}</span>
      </label>
      {description ? (
        <span
          id={descriptionId}
          className={cx(
            'ms-[calc(var(--size-checkbox-box)+var(--space-gap-close))] type-caption-md-regular',
            disabled ? 'text-text-disabled' : 'text-text-secondary',
          )}
        >
          {description}
        </span>
      ) : null}
    </div>
  );
}

function useChoiceIds(description: ReactNode) {
  const id = useId();
  const labelId = `${id}label`;
  const descriptionId = `${id}description`;
  return {
    ids: { labelId, descriptionId },
    names: {
      'aria-labelledby': labelId,
      'aria-describedby': description ? descriptionId : undefined,
    },
  };
}

export type CheckboxProps = Styled<Omit<BaseCheckbox.Root.Props, 'children'>> & ChoiceProps;

export function Checkbox({ children, description, disabled, className, ...props }: CheckboxProps) {
  const { ids, names } = useChoiceIds(description);
  return (
    <Choice
      {...ids}
      disabled={disabled}
      description={description}
      control={
        <BaseCheckbox.Root
          {...names}
          {...props}
          disabled={disabled}
          className={cx(box, 'rounded-checkbox', className)}
        >
          <BaseCheckbox.Indicator>
            <Icon name={props.indeterminate ? 'check_indeterminate_small' : 'check'} size="small" />
          </BaseCheckbox.Indicator>
        </BaseCheckbox.Root>
      }
    >
      {children}
    </Choice>
  );
}

const group = cx('flex flex-col gap-(--space-gap-close)');

export function CheckboxGroup({ className, ...props }: Styled<BaseCheckboxGroup.Props>) {
  return <BaseCheckboxGroup {...props} className={cx(group, className)} />;
}

export type RadioProps = Styled<Omit<BaseRadio.Root.Props, 'children'>> & ChoiceProps;

export function Radio({ children, description, disabled, className, ...props }: RadioProps) {
  const { ids, names } = useChoiceIds(description);
  return (
    <Choice
      {...ids}
      disabled={disabled}
      description={description}
      control={
        <BaseRadio.Root
          {...names}
          {...props}
          disabled={disabled}
          className={cx(box, 'rounded-pill', className)}
        >
          <BaseRadio.Indicator className={cx('size-2/5 rounded-pill bg-control-mark')} />
        </BaseRadio.Root>
      }
    >
      {children}
    </Choice>
  );
}

export function RadioGroup<Value>({ className, ...props }: Styled<BaseRadioGroup.Props<Value>>) {
  return <BaseRadioGroup {...props} className={cx(group, className)} />;
}
