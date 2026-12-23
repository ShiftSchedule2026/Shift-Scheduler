import { AppShellContent, PageHeader } from '@app/ui';
import type { Metadata } from 'next';
import { Analytics } from '../../../../src/analytics';
import { onlyWhenEnabled } from '../../../catalogue/only-when-enabled';
import { AnalyticsExample } from './example';

export const metadata: Metadata = { title: 'A page with analytics' };

/** A signed-in page with analytics on, until R0-15 gives the real ones a person and company. */
export default async function AnalyticsPage() {
  await onlyWhenEnabled();
  return (
    <>
      <Analytics
        companyId="00000000-0000-4000-8000-00000000c001"
        personId="00000000-0000-4000-8000-00000000a001"
      />
      <PageHeader title="A page with analytics" />
      <AppShellContent>
        <AnalyticsExample />
      </AppShellContent>
    </>
  );
}
