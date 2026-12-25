import { Button, PageHeader } from '@app/ui';
import type { Metadata } from 'next';
import { onlyWhenEnabled } from '../only-when-enabled';
import { Lines, OwnerShell } from './menus';

export const metadata: Metadata = { title: 'App shell' };

/** The signed-in frame and its menu, as an owner of a security company sees them. */
export default async function ShellPage() {
  await onlyWhenEnabled();
  return (
    <OwnerShell>
      <PageHeader
        title="Docklands Main Gate"
        actions={
          <>
            <Button>Copy week</Button>
            <Button variant="primary">Publish</Button>
          </>
        }
      />
      <Lines />
    </OwnerShell>
  );
}
