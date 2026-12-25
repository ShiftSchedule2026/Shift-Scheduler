'use client';
import { AppShellContent, PageHeader } from '@app/ui';
import { FailedState } from '../../src/states';

/** Replaces a page that threw. The frame stays. */
export default function PageError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <>
      <PageHeader />
      <AppShellContent>
        <FailedState error={error} retry={retry} level="h1" />
      </AppShellContent>
    </>
  );
}
