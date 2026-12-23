import { AppShellContent, PageHeader } from '@app/ui';
import type { Metadata } from 'next';
import { onlyWhenEnabled } from '../../../catalogue/only-when-enabled';
import { HealthExample } from './health-example';

export const metadata: Metadata = { title: 'A page that asks the API' };

/** The API client and the page states working together, on the one endpoint there is so far. */
export default async function RequestPage() {
  await onlyWhenEnabled();
  return (
    <>
      <PageHeader title="A page that asks the API" />
      <AppShellContent>
        <HealthExample />
      </AppShellContent>
    </>
  );
}
