import { Button } from '@app/ui';
import type { Metadata } from 'next';
import { onlyWhenEnabled } from '../../../catalogue/only-when-enabled';

export const metadata: Metadata = { title: 'Signed-out frame' };

/** The frame for pages before sign-in. The real ones come with R0-12. */
export default async function SignedOutPage() {
  await onlyWhenEnabled();
  return (
    <div className="flex flex-col gap-(--space-gap-section)">
      <h1 className="type-heading-lg-semibold">Example card</h1>
      <p>One card in the middle, and no navigation.</p>
      <Button variant="primary">Continue</Button>
    </div>
  );
}
