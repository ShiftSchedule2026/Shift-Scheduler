import { AppShellContent, Button, PageHeader } from '@app/ui';
import type { Metadata } from 'next';
import { Shell } from '../../../src/shell';
import { onlyWhenEnabled } from '../only-when-enabled';

export const metadata: Metadata = { title: 'App shell' };

/** The signed-in frame as it looks once a company's name is known. */
export default async function ShellPage() {
  await onlyWhenEnabled();
  return (
    <Shell company="Harbour Guard Security">
      <PageHeader
        title="Docklands Main Gate"
        actions={
          <>
            <Button>Copy week</Button>
            <Button variant="primary">Publish</Button>
          </>
        }
      />
      <AppShellContent className="flex flex-col gap-(--space-gap-group)">
        {Array.from({ length: 40 }, (_, index) => (
          <p key={index}>
            Line {index + 1}. <a href="#content">Back to the top</a>
          </p>
        ))}
      </AppShellContent>
    </Shell>
  );
}
