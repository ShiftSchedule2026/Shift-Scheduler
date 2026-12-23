import { AppShellContent, EmptyState, PageHeader } from '@app/ui';
import type { Metadata } from 'next';
import { t } from '../../src/resources/t';

export const metadata: Metadata = { title: t('home.title') };

/** Empty until the first pages arrive in Release 1. */
export default function HomePage() {
  return (
    <>
      <PageHeader title={t('home.title')} />
      <AppShellContent>
        <EmptyState.Root layout="screen">
          <EmptyState.Title>{t('home.empty.title')}</EmptyState.Title>
          <EmptyState.Description>{t('home.empty.text')}</EmptyState.Description>
        </EmptyState.Root>
      </AppShellContent>
    </>
  );
}
