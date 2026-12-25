'use client';
import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import type { ReactElement, ReactNode } from 'react';
import { cx } from './cx.js';

/** Once, at the app's root. The first tooltip waits; the next one nearby opens at once. */
function Provider(props: BaseTooltip.Provider.Props) {
  // The token `duration-tooltip-delay`: Base UI takes a number.
  return <BaseTooltip.Provider delay={500} timeout={400} {...props} />;
}

export interface TooltipPopupProps extends Omit<BaseTooltip.Popup.Props, 'className'> {
  side?: BaseTooltip.Positioner.Props['side'];
  className?: string;
}

function Popup({ side = 'top', className, ...props }: TooltipPopupProps) {
  return (
    <BaseTooltip.Portal>
      <BaseTooltip.Positioner
        side={side}
        // Pixels: more than the focus ring reaches out, so the two never touch.
        sideOffset={6}
        className={cx('z-(--z-tooltip)')}
      >
        <BaseTooltip.Popup
          data-tooltip=""
          {...props}
          className={cx(
            'max-w-(--size-tooltip-max) rounded-tooltip bg-tooltip-background p-(--space-inset-tooltip)',
            'type-body-sm-medium wrap-anywhere text-tooltip-text shadow-overlay',
            'transition-opacity duration-(--duration-tooltip-open) ease-enter data-instant:transition-none',
            'data-starting-style:opacity-(--opacity-hidden) data-ending-style:opacity-(--opacity-hidden)',
            className,
          )}
        />
      </BaseTooltip.Positioner>
    </BaseTooltip.Portal>
  );
}

export interface TooltipProps {
  /** Also the trigger's own name or description: a screen reader never hears the tooltip. */
  label: ReactNode;
  side?: TooltipPopupProps['side'];
  disabled?: boolean;
  /** One button or link. */
  children: ReactElement;
}

/** A name on hover and focus. A finger never opens it, so nobody may need what it says. */
function Shorthand({ label, side, disabled = false, children }: TooltipProps) {
  return (
    <BaseTooltip.Root disabled={disabled}>
      <BaseTooltip.Trigger render={children} />
      <Popup side={side}>{label}</Popup>
    </BaseTooltip.Root>
  );
}

export const Tooltip = Object.assign(Shorthand, {
  Provider,
  Root: BaseTooltip.Root,
  Trigger: BaseTooltip.Trigger,
  Popup,
});
