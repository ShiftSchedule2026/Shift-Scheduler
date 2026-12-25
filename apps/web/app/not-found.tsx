import { AppShellContent, PageHeader } from '@app/ui';
import type { Metadata } from 'next';
import { t } from '../src/resources/t';
import { SignedInShell } from '../src/signed-in-shell';
import { NotFound } from '../src/states';

export const metadata: Metadata = { title: t('notFound.documentTitle') };

/** An address the app doesn't know. */
export default function NotFoundPage() {
  return (
    <SignedInShell>
      <PageHeader />
      <AppShellContent>
        <NotFound />
      </AppShellContent>
    </SignedInShell>
  );
}
