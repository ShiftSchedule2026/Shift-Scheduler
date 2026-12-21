import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { Catalogue } from './catalogue';

export const metadata: Metadata = { title: 'Component catalogue' };

/** Every component of @app/ui with realistic content. Off unless CATALOGUE_ENABLED is `true`. */
export default async function CataloguePage() {
  await connection();
  if (process.env.CATALOGUE_ENABLED !== 'true') notFound();
  return <Catalogue />;
}
