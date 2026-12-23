import type { Metadata } from 'next';
import { Catalogue } from './catalogue';
import { onlyWhenEnabled } from './only-when-enabled';

export const metadata: Metadata = { title: 'Component catalogue' };

/** Every component of @app/ui with realistic content. */
export default async function CataloguePage() {
  await onlyWhenEnabled();
  return <Catalogue />;
}
