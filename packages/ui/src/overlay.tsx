'use client';
import { createContext, use, useState } from 'react';
import { cx } from './cx.js';

/** True when the last open or close came from the keyboard, so the overlay moves at once. */
const FromKeyboard = createContext(false);
export const FromKeyboardProvider = FromKeyboard.Provider;

/** Marks an overlay's parts for the "no animation from the keyboard" rule in styles.css. */
export function useKeyboardMark(): { 'data-keyboard'?: '' } {
  return use(FromKeyboard) ? { 'data-keyboard': '' } : {};
}

/** Watches an overlay's `onOpenChange`: a key event, or a click with no pointer, is the keyboard. */
export function useFromKeyboard<Details extends { event: Event }>(
  onOpenChange: ((open: boolean, details: Details) => void) | undefined,
) {
  const [fromKeyboard, setFromKeyboard] = useState(false);
  const handleOpenChange = (open: boolean, details: Details) => {
    const { event } = details;
    setFromKeyboard(
      event instanceof KeyboardEvent || (event instanceof MouseEvent && event.detail === 0),
    );
    onOpenChange?.(open, details);
  };
  return [fromKeyboard, handleOpenChange] as const;
}

export const scrimClass = cx(
  'fixed inset-0 z-(--z-dialog) bg-overlay-scrim transition-opacity',
  'data-starting-style:opacity-(--opacity-hidden) data-ending-style:opacity-(--opacity-hidden)',
);
