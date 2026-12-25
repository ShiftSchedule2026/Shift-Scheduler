'use client';
import { Tooltip } from '@app/ui';
import type { ReactNode } from 'react';

/** Round the whole app, so that after one tooltip the next opens at once. */
export function Tooltips({ children }: { children: ReactNode }) {
  return <Tooltip.Provider>{children}</Tooltip.Provider>;
}
