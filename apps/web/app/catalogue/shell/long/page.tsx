import { Button, PageHeader } from '@app/ui';
import type { Metadata } from 'next';
import { onlyWhenEnabled } from '../../only-when-enabled';
import { Lines, LongShell } from '../menus';

export const metadata: Metadata = { title: 'App shell with long names' };

/** The same frame with the shortest and longest names a company can give, and long titles. */
export default async function LongShellPage() {
  await onlyWhenEnabled();
  return (
    <LongShell>
      <PageHeader
        title="Docklands Main Gate, North Quay Reception and the Visitors’ Car Park, Weekend Nights"
        actions={<Button variant="primary">Publish</Button>}
      />
      <Lines />
    </LongShell>
  );
}
