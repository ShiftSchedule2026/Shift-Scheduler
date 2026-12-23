'use client';
import { useEffect, useState } from 'react';
import { Button } from './button.js';
import { cx } from './cx.js';
import { Icon } from './icon.js';

export interface CopyButtonProps {
  /** What is copied. */
  value: string;
  label: string;
  /** On the button for 2 seconds after a copy. */
  copiedLabel: string;
  /** Read out after a copy. */
  copiedMessage: string;
}

export function CopyButton({ value, label, copiedLabel, copiedMessage }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);
  return (
    <>
      <Button
        size="small"
        onClick={({ currentTarget }) => {
          // "Copied" is the shorter word; the button keeps its width.
          currentTarget.style.minWidth = `${currentTarget.offsetWidth}px`;
          navigator.clipboard.writeText(value).then(
            () => setCopied(true),
            () => undefined, // The browser refused. The text is still there to select.
          );
        }}
      >
        <Icon name={copied ? 'check' : 'content_copy'} />
        {copied ? copiedLabel : label}
      </Button>
      <span role="status" className={cx('sr-only')}>
        {copied ? copiedMessage : null}
      </span>
    </>
  );
}
