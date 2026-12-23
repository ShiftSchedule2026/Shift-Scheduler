import { cookies } from 'next/headers';
import type { ReactNode } from 'react';
import { navCookie } from './nav-cookie';
import { Shell } from './shell';

/** The signed-in frame. Reads the navigation's width on the server, so it doesn't jump. */
export async function SignedInShell({ children }: { children: ReactNode }) {
  const open = (await cookies()).get(navCookie)?.value;
  return (
    <Shell defaultNavOpen={open === undefined ? undefined : open === 'true'}>{children}</Shell>
  );
}
