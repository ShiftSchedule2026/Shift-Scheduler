import type { ComponentProps } from 'react';
import { cx } from './cx.js';
import { icons } from './icons.js';

export type IconName = keyof typeof icons;

export interface IconProps extends Omit<ComponentProps<'svg'>, 'name' | 'children'> {
  name: IconName;
  size?: 'small' | 'default' | 'large' | 'display';
}

const sizes = {
  small: cx('size-(--size-icon-small)'),
  default: cx('size-(--size-icon-default)'),
  large: cx('size-(--size-icon-large)'),
  display: cx('size-(--size-icon-display)'),
};

/** Always beside the words it stands for, so it is hidden from screen readers. */
export function Icon({ name, size = 'default', className, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 -960 960 960"
      aria-hidden="true"
      {...props}
      className={cx('shrink-0 fill-current', sizes[size], className)}
    >
      <path d={icons[name][size === 'small' ? 'small' : 'regular']} />
    </svg>
  );
}

export function Spinner({
  size = 'default',
  late = false,
}: {
  size?: 'small' | 'default';
  late?: boolean;
}) {
  return (
    <Icon
      name="progress_activity"
      size={size}
      className={late ? cx('spinner-late') : cx('spinner')}
    />
  );
}
