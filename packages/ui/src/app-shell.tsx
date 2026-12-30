'use client';
import {
  type ComponentProps,
  createContext,
  type MouseEvent,
  type ReactNode,
  use,
  useRef,
  useState,
} from 'react';
import { closeButtonClass } from './button.js';
import { cx } from './cx.js';
import { Icon } from './icon.js';
import { Nav, type NavLayout, useNavOpen, wordsClass } from './nav.js';
import { Tooltip } from './tooltip.js';

export interface AppShellProps {
  /** The offline strip. */
  strip?: ReactNode;
  /** The company's name; from Release 1, a switcher for people in more than one joins it. */
  company?: string | undefined;
  /** The places this person can go: `Nav.Item`s, in `Nav.Group`s. */
  navigation?: ReactNode;
  /** The Settings item, at the foot of the menu. */
  settings?: ReactNode;
  /** The account button's place, under Settings. */
  account?: ReactNode;
  /** Left out, the menu follows the width: a rail, then open from `breakpoint-wide`. */
  defaultNavOpen?: boolean | undefined;
  onNavOpenChange?: (open: boolean) => void;
  skipLabel: string;
  navLabel: string;
  /** The toggle's name, the same whether the menu is open or not. */
  toggleLabel: string;
  /** The toggle's tooltips: what a press will do. */
  expandLabel: string;
  collapseLabel: string;
  /** A page header, then the page in `AppShellContent`. */
  children: ReactNode;
}

const navWidths: Record<NavLayout, string> = {
  auto: cx('grid:w-(--size-layout-nav-rail) wide:w-(--size-layout-nav)'),
  open: cx('grid:w-(--size-layout-nav)'),
  rail: cx('grid:w-(--size-layout-nav-rail)'),
};
const whenOpen: Record<NavLayout, string> = {
  auto: cx('grid:max-wide:hidden'),
  open: '',
  rail: cx('hidden'),
};
const whenRail: Record<NavLayout, string> = {
  auto: cx('wide:hidden'),
  open: cx('hidden'),
  rail: '',
};

/** The first letters of the first two words: "HG" for Harbour Guard Security. */
const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0]?.toUpperCase())
    .join('');

const Toggle = createContext<ReactNode>(null);

/** The button that opens and closes the menu, for the page header. Nothing outside the shell. */
export const useNavToggle = () => use(Toggle);

/**
 * The frame round every signed-in page. From `breakpoint-grid` the menu sits on the frame, and the
 * page is a sheet on it that scrolls by itself. Below, it is the company row, then the page.
 */
export function AppShell({
  strip,
  company,
  navigation,
  settings,
  account,
  defaultNavOpen,
  onNavOpenChange,
  skipLabel,
  navLabel,
  toggleLabel,
  expandLabel,
  collapseLabel,
  children,
}: AppShellProps) {
  const [chosen, setChosen] = useState(defaultNavOpen);
  const [byPointer, setByPointer] = useState(false);
  const main = useRef<HTMLElement>(null);
  const layout: NavLayout = chosen === undefined ? 'auto' : chosen ? 'open' : 'rail';
  const isOpen = useNavOpen(layout);

  const toggle = (
    <Tooltip label={isOpen ? collapseLabel : expandLabel} side="bottom">
      <button
        type="button"
        aria-label={toggleLabel}
        aria-expanded={isOpen}
        onClick={({ detail }) => {
          setByPointer(detail > 0);
          setChosen(!isOpen);
          onNavOpenChange?.(!isOpen);
        }}
        className={cx(closeButtonClass, 'max-grid:hidden')}
      >
        <Icon name="left_panel_open" className={whenRail[layout]} />
        <Icon name="left_panel_close" className={whenOpen[layout]} />
      </button>
    </Tooltip>
  );

  const skip = (event: MouseEvent) => {
    const title = main.current?.querySelector('h1');
    if (!title) return; // The link itself goes to the page.
    event.preventDefault();
    title.tabIndex = -1;
    title.focus();
  };

  return (
    <div
      data-nav-toggled={byPointer ? '' : undefined}
      className={cx('isolate flex min-h-dvh flex-col grid:h-dvh')}
    >
      <a
        href="#content"
        onClick={skip}
        className={cx(
          'fixed start-(--space-gap-close) top-(--space-gap-close) z-(--z-skip-link) not-focus:sr-only',
          'inline-flex min-h-(--size-control-small) items-center rounded-control-small px-(--space-inset-control)',
          'border-(length:--border-width-control) border-button-secondary-border',
          'bg-button-secondary-background-default type-body-md-medium text-button-secondary-text focus-ring',
        )}
      >
        {skipLabel}
      </a>
      {strip}
      <div className={cx('flex flex-1 flex-col grid:min-h-(--spacing-0) grid:flex-row')}>
        <Nav.Root
          label={navLabel}
          layout={layout}
          className={cx(
            'shrink-0 grid:z-(--z-nav) grid:flex grid:flex-col grid:pt-(--space-gap-close)',
            navWidths[layout],
          )}
        >
          <div
            className={cx(
              'min-h-(--size-layout-page-header) shrink-0 items-center overflow-clip',
              'px-(--space-inset-page) grid:flex grid:px-(--space-nav-side)',
              company ? 'flex' : 'hidden',
            )}
          >
            {company ? (
              <div
                className={cx(
                  'flex min-w-0 items-center gap-(--space-gap-close)',
                  'grid:w-(--size-nav-item) grid:shrink-0 grid:ps-(--space-nav-side)',
                )}
              >
                <span
                  aria-hidden="true"
                  data-initials={initials(company)}
                  className={cx(
                    'size-(--size-avatar-small) shrink-0 items-center justify-center rounded-control-small',
                    'bg-nav-company-mark type-caption-md-medium text-text-inverse',
                    'before:content-[attr(data-initials)] max-grid:hidden grid:flex',
                  )}
                />
                <span
                  className={cx('min-w-0 type-body-md-medium wrap-anywhere', wordsClass[layout])}
                >
                  {company}
                </span>
              </div>
            ) : null}
          </div>
          <div
            data-nav-items=""
            className={cx(
              'relative flex flex-1 flex-col gap-(--space-gap-tiny) overflow-x-hidden overflow-y-auto',
              // A thin scrollbar fits beside a rail item.
              'px-(--space-nav-side) py-(--space-gap-tight) [scrollbar-width:thin] max-grid:hidden',
            )}
          >
            {navigation}
          </div>
          {settings || account ? (
            <div
              className={cx(
                'flex shrink-0 flex-col gap-(--space-gap-tiny) px-(--space-nav-side) py-(--space-gap-close)',
                'max-grid:hidden',
              )}
            >
              {settings}
              {account}
            </div>
          ) : null}
        </Nav.Root>
        <main
          ref={main}
          id="content"
          tabIndex={-1}
          className={cx(
            'relative min-w-0 flex-1 outline-none',
            'grid:me-(--space-gap-close) grid:my-(--space-gap-close) grid:overflow-y-auto',
            'grid:rounded-card grid:bg-surface-raised grid:shadow-raised',
            // The sheet starts under the offline strip, so nothing in it makes room for one.
            'grid:scroll-pt-(--size-shell-header) grid:[--size-shell-offset:var(--space-gap-none)]',
          )}
        >
          <Toggle value={toggle}>{children}</Toggle>
        </main>
      </div>
    </div>
  );
}

/**
 * Under the page header, and as wide as it, so a list never leaves an empty strip at the right.
 * A page of forms or settings adds `max-w-(--size-layout-page-max)`.
 */
export function AppShellContent({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div {...props} className={cx('px-(--space-inset-page) pb-(--space-inset-page)', className)} />
  );
}

/** The frame round every page before sign-in: one card, no navigation. */
export function SignedOutFrame({ strip, children }: { strip?: ReactNode; children: ReactNode }) {
  return (
    <div className={cx('isolate min-h-dvh')}>
      {strip}
      <main
        className={cx(
          'px-(--space-inset-page) py-(--space-inset-page) form:py-(--space-gap-region)',
        )}
      >
        <div
          className={cx(
            'mx-auto w-full max-w-(--size-dialog-small) rounded-card bg-surface-raised p-(--space-inset-dialog) shadow-raised',
          )}
        >
          {children}
        </div>
      </main>
    </div>
  );
}
