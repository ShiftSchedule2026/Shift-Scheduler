'use client';
import { type ComponentProps, type ReactNode, useEffect, useState } from 'react';
import { cx } from './cx.js';

export interface PageHeaderProps extends Omit<ComponentProps<'header'>, 'title'> {
  /** The page's level 1 heading. */
  title: ReactNode;
  /** A link back to the list this page came from. */
  back?: ReactNode;
  /** Up to three buttons, with at most one primary, last. */
  actions?: ReactNode;
}

/** The bar at the top of a page. It stays in view, and gains a line once the page scrolls. */
export function PageHeader({ title, back, actions, className, ...props }: PageHeaderProps) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 0);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);
  return (
    <header
      {...props}
      className={cx(
        'sticky top-(--size-shell-offset) z-(--z-page-header) flex min-h-(--size-layout-page-header) flex-wrap',
        'items-center justify-between gap-x-(--space-gap-group) gap-y-(--space-gap-close) bg-surface-page',
        'border-b-(length:--border-width-hairline) px-(--space-inset-page) py-(--space-gap-close)',
        scrolled ? 'border-border-divider' : 'border-transparent',
        className,
      )}
    >
      <div className={cx('min-w-0')}>
        {back}
        <h1 className={cx('type-heading-lg-semibold wrap-break-word')}>{title}</h1>
      </div>
      {actions ? (
        <div className={cx('flex flex-wrap gap-(--space-gap-close)')}>{actions}</div>
      ) : null}
    </header>
  );
}
