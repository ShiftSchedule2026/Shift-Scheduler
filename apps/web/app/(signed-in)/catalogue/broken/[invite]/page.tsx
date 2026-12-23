import { AppShellContent, PageHeader } from '@app/ui';
import type { Metadata } from 'next';
import { onlyWhenEnabled } from '../../../../catalogue/only-when-enabled';
import { BreaksOnPurpose } from './example';

export const metadata: Metadata = { title: 'A page that breaks' };

/** Shows what an error report holds (R0-25.AC3). `?where=server` breaks it before it is sent. */
export default async function BrokenPage({
  searchParams,
}: {
  searchParams: Promise<{ where?: string }>;
}) {
  await onlyWhenEnabled();
  if ((await searchParams).where === 'server') throw new Error('Broken on purpose, on the server.');
  return (
    <>
      <PageHeader title="A page that breaks" />
      <AppShellContent>
        <BreaksOnPurpose />
      </AppShellContent>
    </>
  );
}
