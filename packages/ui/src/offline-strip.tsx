'use client';
import { type ReactNode, useEffect, useRef } from 'react';
import { cx } from './cx.js';
import { Icon } from './icon.js';

export interface OfflineStripProps {
  /** `hidden` keeps the empty region in the page, so its first sentence is read out. */
  state: 'hidden' | 'down' | 'back';
  /** One sentence. */
  children?: ReactNode;
  /** Read out after the sentence, not shown. */
  announcement?: ReactNode;
  /** A small secondary button. */
  action?: ReactNode;
}

/** Across the top of every page while the connection is gone. The frame mounts it once. */
export function OfflineStrip({ state, children, announcement, action }: OfflineStripProps) {
  const strip = useRef<HTMLDivElement>(null);
  const shown = state !== 'hidden';

  // What sticks to the top of the window sticks below the strip, however many lines it takes.
  useEffect(() => {
    const element = strip.current;
    if (!shown || !element) return;
    const root = document.documentElement.style;
    const observer = new ResizeObserver(() =>
      root.setProperty('--size-shell-offset', `${element.offsetHeight}px`),
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      root.removeProperty('--size-shell-offset');
    };
  }, [shown]);

  return (
    <div
      ref={strip}
      data-state={state}
      className={cx(
        shown &&
          'sticky top-(--space-gap-none) z-(--z-page-header) flex items-center justify-center gap-(--space-gap-close)',
        shown &&
          'px-(--space-inset-banner) py-(--space-gap-tight) transition-colors duration-(--duration-hover) ease-feedback',
        // The button's own hairline would vanish on this fill.
        '[--color-button-secondary-border:var(--color-button-secondary-border-hover)]',
        state === 'down' && 'bg-status-neutral-background text-status-neutral-text',
        state === 'back' && 'bg-status-success-background text-status-success-text',
      )}
    >
      {shown ? (
        <Icon
          name={state === 'back' ? 'check_circle' : 'wifi_off'}
          className={
            state === 'back' ? cx('text-status-success-icon') : cx('text-status-neutral-icon')
          }
        />
      ) : null}
      <p
        role="status"
        className={cx(
          'type-body-md-medium',
          shown && 'flex min-h-(--size-control-small) items-center',
        )}
      >
        <span>
          {shown ? children : null}
          {shown && announcement ? <span className={cx('sr-only')}> {announcement}</span> : null}
        </span>
      </p>
      {shown && action ? (
        <div className={cx('ms-(--space-gap-tight) shrink-0')}>{action}</div>
      ) : null}
    </div>
  );
}
