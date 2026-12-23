import type { ReactNode } from 'react';
import { SignedOutShell } from '../../src/shell';

export default function SignedOutLayout({ children }: { children: ReactNode }) {
  return <SignedOutShell>{children}</SignedOutShell>;
}
