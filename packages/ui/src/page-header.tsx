'use client';
import { type ComponentProps, type ReactNode, useEffect, useRef, useState } from 'react';
import { useNavToggle } from './app-shell.js';
import { cx } from './cx.js';

export interface PageHeaderProps extends Omit<ComponentProps<'header'>, 'title' | 'ref'> {
  /** The page's level 1 heading. Left out when the page's content brings its own, as not found does. */
  title?: ReactNode;
  /** A link back to the list this page came from. */
  back?: ReactNode;
  /** Up to three buttons, with at most one primary, last. */
  actions?: ReactNode;
}

/**
 * The bar at the top of a page. It stays in view, and gains a line once the page scrolls. In the
 * app shell the menu's toggle comes first in it.
 */
export function PageHeader({ title, back, actions, className, ...props }: PageHeaderProps) {
  const header = useRef<HTMLElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const toggle = useNavToggle();

  useEffect(() => {
    // The page scrolls in its sheet, or in the window below `breakpoint-grid`. A scroll doesn't
    // bubble, but the document sees every one on its way down.
    const sheet = header.current?.closest('main');
    const update = () => setScrolled(window.scrollY > 0 || (sheet?.scrollTop ?? 0) > 0);
    update();
    const options = { capture: true, passive: true };
    document.addEventListener('scroll', update, options);
    return () => document.removeEventListener('scroll', update, options);
  }, []);

  // A control that takes focus stops below the header, however many lines its title takes.
  useEffect(() => {
    const element = header.current;
    if (!element) return;
    const root = document.documentElement.style;
    const observer = new ResizeObserver(() =>
      root.setProperty('--size-shell-header', `${element.offsetHeight}px`),
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      root.removeProperty('--size-shell-header');
    };
  }, []);

  return (
    <header
      {...props}
      ref={header}
      className={cx(
        'sticky top-(--size-shell-offset) z-(--z-page-header) min-h-(--size-layout-page-header) flex-wrap',
        'items-center justify-between gap-x-(--space-gap-group) gap-y-(--space-gap-close) bg-surface-page',
        'border-b-(length:--border-width-hairline) pe-(--space-inset-page) py-(--space-gap-close)',
        'ps-(--space-inset-page)',
        toggle ? 'grid:bg-surface-raised grid:ps-(--space-nav-side)' : '',
        // With only the toggle in it, it goes where the toggle does.
        title || back || actions ? 'flex' : 'hidden grid:flex',
        scrolled ? 'border-border-divider' : 'border-transparent',
        className,
      )}
    >
      <div className={cx('flex min-w-0 items-center gap-(--space-gap-close)')}>
        {toggle}
        <div className={cx('min-w-0')}>
          {back}
          {title ? (
            <h1 className={cx('type-heading-lg-semibold wrap-break-word outline-none')}>{title}</h1>
          ) : null}
        </div>
      </div>
      {actions ? (
        <div className={cx('flex flex-wrap gap-(--space-gap-close) grid:ms-auto')}>{actions}</div>
      ) : null}
    </header>
  );
}
