import { PageHeader } from '@app/ui';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { onlyWhenEnabled } from '../../../../catalogue/only-when-enabled';
import { Example } from './example';
import { examples } from './names';

export const metadata: Metadata = { title: 'Page state' };

/** Each standard page state in the signed-in frame. */
export default async function StatePage({ params }: { params: Promise<{ state: string }> }) {
  await onlyWhenEnabled();
  const { state } = await params;
  const example = examples.find((name) => name === state);
  if (!example) notFound();
  return (
    <>
      {/* These two bring the page's title themselves. */}
      <PageHeader
        title={example === 'no-permission' || example === 'not-found' ? undefined : 'Sites'}
      />
      <Example name={example} />
    </>
  );
}
