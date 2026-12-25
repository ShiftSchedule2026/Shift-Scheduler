'use client';
import { useRender } from '@base-ui/react/use-render';
import { type ComponentProps, createContext, use, useSyncExternalStore } from 'react';
import { cx } from './cx.js';
import { Icon, type SelectableIconName } from './icon.js';
import { Tooltip } from './tooltip.js';

/** `auto` follows the window: a rail, then open from `breakpoint-wide`. */
export type NavLayout = 'auto' | 'open' | 'rail';

const Layout = createContext<NavLayout>('auto');

let wide: MediaQueryList | undefined;
const wideWindow = () =>
  (wide ??= matchMedia(
    `(min-width: ${getComputedStyle(document.documentElement).getPropertyValue('--breakpoint-wide')})`,
  ));
function watchWidth(changed: () => void) {
  const query = wideWindow();
  query.addEventListener('change', changed);
  return () => query.removeEventListener('change', changed);
}

/** Whether the menu is open. Undefined on the server, where only the stylesheet can follow `auto`. */
export function useNavOpen(layout: NavLayout): boolean | undefined {
  const isWide = useSyncExternalStore<boolean | undefined>(
    watchWidth,
    () => wideWindow().matches,
    () => undefined,
  );
  return layout === 'auto' ? isWide : layout === 'open';
}

/*
 * The rail is the open menu with its words hidden: every word keeps its place, so a label or a
 * company name on two lines is as high in both, and no icon moves (R0-29.AC3).
 */
export const wordsClass: Record<NavLayout, string> = {
  auto: cx('nav-words grid:max-wide:invisible'),
  open: cx('nav-words'),
  rail: cx('grid:invisible'),
};
const railOnly: Record<NavLayout, string> = {
  auto: cx('wide:hidden'),
  open: cx('hidden'),
  rail: '',
};
const widths: Record<NavLayout, string> = {
  auto: cx('w-(--size-nav-item) grid:max-wide:w-(--size-nav-item-rail)'),
  open: cx('w-(--size-nav-item)'),
  rail: cx('w-(--size-nav-item-rail)'),
};

export interface NavRootProps extends Omit<ComponentProps<'nav'>, 'aria-label'> {
  label: string;
  layout?: NavLayout;
}

function Root({ label, layout = 'auto', ...props }: NavRootProps) {
  return (
    <Layout value={layout}>
      <nav {...props} aria-label={label} />
    </Layout>
  );
}

interface NavItemBaseProps extends Omit<useRender.ComponentProps<'a'>, 'children'> {
  icon: SelectableIconName;
  label: string;
  /** The place the person is in now. */
  active?: boolean;
  /** `attention` only when someone isn't where they should be right now (decision 88). */
  countTone?: 'default' | 'attention';
  className?: string;
}

interface NavItemCount {
  /** How many wait there. 0 shows nothing. */
  count: number;
  /** The count in words, for the item's name: "3 unread". */
  countLabel: string;
}

/** A count always comes with its words. */
export type NavItemProps = NavItemBaseProps &
  (NavItemCount | { [Name in keyof NavItemCount]?: never });

/** Drawn by CSS, as an avatar's initials are (decision 58): the item's name says it in words. */
const drawnCount = cx('before:content-[attr(data-count)]');
const attention = cx('bg-count-background-attention text-count-text-attention');
const pill = cx(
  'min-w-(--size-icon-small) items-center justify-center rounded-pill px-(--space-gap-tight) type-caption-md-semibold tabular',
);

/** One place to go. The router's link comes in through `render`. */
function Item({
  icon,
  label,
  active = false,
  count = 0,
  countLabel,
  countTone = 'default',
  className,
  render,
  ...props
}: NavItemProps) {
  const layout = use(Layout);
  const isOpen = useNavOpen(layout);
  const number = count > 99 ? '99+' : String(count);
  const link = useRender({
    defaultTagName: 'a',
    render,
    props: {
      ...props,
      'aria-label': count > 0 ? `${label}, ${countLabel}` : label,
      'aria-current': active ? ('page' as const) : undefined,
      className: cx(
        'relative block shrink-0 overflow-clip rounded-control-small focus-ring',
        'transition-[background-color,scale] duration-(--duration-hover) ease-feedback',
        'hover:bg-nav-item-hover active:scale-(--motion-scale-press) active:bg-nav-item-hover',
        active ? 'bg-nav-item-selected text-nav-text-selected' : 'text-nav-text-default',
        widths[layout],
        className,
      ),
      children: (
        <>
          <span
            className={cx(
              'flex min-h-(--size-row-nav-item) w-(--size-nav-item) items-start gap-(--space-nav-icon)',
              'px-(--space-inset-field) py-[calc((var(--size-row-nav-item)-var(--size-icon-default))/2)]',
              'type-body-md-medium',
            )}
          >
            <Icon name={icon} filled={active} className={active ? '' : cx('text-icon-default')} />
            <span
              data-nav-label=""
              className={cx('min-w-0 flex-1 wrap-anywhere', wordsClass[layout])}
            >
              {label}
            </span>
            {count > 0 ? (
              <span
                data-count={number}
                className={cx(
                  drawnCount,
                  wordsClass[layout],
                  countTone === 'attention'
                    ? cx(
                        'my-[calc((var(--size-icon-default)-var(--size-icon-small))/2)] flex',
                        pill,
                        attention,
                      )
                    : 'text-text-secondary tabular',
                )}
              />
            ) : null}
          </span>
          {count > 0 ? (
            <span
              className={cx(
                'absolute end-(--space-gap-tight) top-(--space-gap-tiny)',
                railOnly[layout],
              )}
            >
              <span
                data-count={number}
                className={cx(
                  'flex',
                  drawnCount,
                  pill,
                  countTone === 'attention'
                    ? attention
                    : 'bg-count-background-default text-count-text-default',
                )}
              />
            </span>
          ) : null}
        </>
      ),
    },
  });
  return (
    <Tooltip label={label} side="inline-end" disabled={isOpen !== false}>
      {link}
    </Tooltip>
  );
}

export interface NavGroupProps extends ComponentProps<'div'> {
  label: string;
}

/** Items that belong together. In the rail its name becomes a short line, in the same height. */
function Group({ label, className, children, ...props }: NavGroupProps) {
  const layout = use(Layout);
  return (
    <div
      {...props}
      role="group"
      aria-label={label}
      className={cx(
        'flex shrink-0 flex-col gap-(--space-gap-tiny) not-first:mt-(--space-gap-group)',
        className,
      )}
    >
      <div
        aria-hidden="true"
        className={cx(
          'relative mb-(--space-gap-tight) overflow-clip px-(--space-inset-field)',
          widths[layout],
        )}
      >
        <div
          className={cx(
            'w-(--size-nav-item) type-caption-md-medium text-text-secondary',
            wordsClass[layout],
          )}
        >
          {label}
        </div>
        <div
          data-nav-line=""
          className={cx(
            'absolute start-(--space-inset-field) top-1/2 w-(--size-icon-default)',
            'border-t-(length:--border-width-hairline) border-border-divider',
            railOnly[layout],
          )}
        />
      </div>
      {children}
    </div>
  );
}

export const Nav = { Root, Item, Group };
