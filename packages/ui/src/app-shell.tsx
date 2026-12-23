'use client';
import { type ComponentProps, type ReactNode, useRef, useState } from 'react';
import { closeButtonClass } from './button.js';
import { cx } from './cx.js';
import { Icon } from './icon.js';

export interface AppShellProps {
  /** The offline strip. */
  strip?: ReactNode;
  /** The company's name; from Release 1, the switcher for people in more than one. */
  company?: ReactNode;
  /** The places this person can go. */
  navigation?: ReactNode;
  /** Left out, the navigation follows the width: a rail, then open from `breakpoint-wide`. */
  defaultNavOpen?: boolean | undefined;
  onNavOpenChange?: (open: boolean) => void;
  skipLabel: string;
  navLabel: string;
  expandLabel: string;
  collapseLabel: string;
  /** A page header, then the page in `AppShellContent`. */
  children: ReactNode;
}

type Width = 'auto' | 'open' | 'rail';

const navWidths: Record<Width, string> = {
  auto: cx('grid:w-(--size-layout-nav-rail) wide:w-(--size-layout-nav)'),
  open: cx('grid:w-(--size-layout-nav)'),
  rail: cx('grid:w-(--size-layout-nav-rail)'),
};
/** The toggle sits at the end of the open row, and in the middle of the rail. */
const rows: Record<Width, string> = {
  auto: cx('justify-center wide:justify-between'),
  open: cx('justify-between'),
  rail: cx('justify-center'),
};
/** What only the open navigation shows, and what only the rail does. */
const whenOpen: Record<Width, string> = {
  auto: cx('grid:hidden wide:block'),
  open: '',
  rail: cx('grid:hidden'),
};
const whenRail: Record<Width, string> = {
  auto: cx('wide:hidden'),
  open: cx('hidden'),
  rail: '',
};

/**
 * The frame round every signed-in page. Below `breakpoint-grid` it is the company row, then the
 * page: what the navigation looks like there is not designed yet, so it doesn't show.
 */
export function AppShell({
  strip,
  company,
  navigation,
  defaultNavOpen,
  onNavOpenChange,
  skipLabel,
  navLabel,
  expandLabel,
  collapseLabel,
  children,
}: AppShellProps) {
  const [navOpen, setNavOpen] = useState(defaultNavOpen);
  const collapse = useRef<HTMLSpanElement>(null);
  const width: Width = navOpen === undefined ? 'auto' : navOpen ? 'open' : 'rail';

  const toggle = () => {
    // Until the person has chosen, only the stylesheet knows which one shows at this width.
    const open = !collapse.current?.checkVisibility();
    setNavOpen(open);
    onNavOpenChange?.(open);
  };

  return (
    <div className={cx('isolate flex min-h-dvh flex-col')}>
      <a
        href="#content"
        className={cx(
          'fixed start-(--space-gap-close) top-(--space-gap-close) z-(--z-skip-link) not-focus:sr-only',
          'inline-flex min-h-(--size-control-small) items-center rounded-control-small px-(--space-inset-control)',
          'border-(length:--border-width-control) border-button-secondary-border',
          'bg-button-secondary-background-default type-body-md-semibold text-button-secondary-text focus-ring',
        )}
      >
        {skipLabel}
      </a>
      {strip}
      <div className={cx('flex flex-1 flex-col grid:flex-row')}>
        <nav
          aria-label={navLabel}
          className={cx(
            'shrink-0 px-(--space-inset-page) grid:sticky grid:top-(--size-shell-offset) grid:z-(--z-nav)',
            'grid:h-[calc(100dvh-var(--size-shell-offset))] grid:overflow-y-auto grid:px-(--space-nav-side)',
            navWidths[width],
          )}
        >
          <div
            className={cx(
              'min-h-(--size-layout-page-header) items-center gap-(--space-gap-close) grid:flex',
              company ? 'flex' : 'hidden',
              rows[width],
            )}
          >
            <div
              className={cx('min-w-0 flex-1 type-body-md-semibold wrap-anywhere', whenOpen[width])}
            >
              {company}
            </div>
            <button
              type="button"
              onClick={toggle}
              className={cx(closeButtonClass, 'max-grid:hidden')}
            >
              <span className={whenRail[width]}>
                <Icon name="left_panel_open" />
                <span className={cx('sr-only')}>{expandLabel}</span>
              </span>
              <span ref={collapse} className={whenOpen[width]}>
                <Icon name="left_panel_close" />
                <span className={cx('sr-only')}>{collapseLabel}</span>
              </span>
            </button>
          </div>
          <div className={cx('max-grid:hidden')}>{navigation}</div>
        </nav>
        <main id="content" tabIndex={-1} className={cx('min-w-0 flex-1 outline-none')}>
          {children}
        </main>
      </div>
    </div>
  );
}

/** Under the page header. Forms, lists and reports stop at a width that is easy to read. */
export function AppShellContent({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      {...props}
      className={cx(
        'max-w-(--size-layout-page-max) px-(--space-inset-page) pb-(--space-inset-page)',
        className,
      )}
    />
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
