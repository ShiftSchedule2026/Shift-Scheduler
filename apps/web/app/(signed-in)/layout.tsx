import type { ReactNode } from 'react';
import { SignedInShell } from '../../src/signed-in-shell';

export default function SignedInLayout({ children }: { children: ReactNode }) {
  return <SignedInShell>{children}</SignedInShell>;
}
