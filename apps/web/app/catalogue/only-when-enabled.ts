import { notFound } from 'next/navigation';
import { connection } from 'next/server';

/** First line of every catalogue page: off unless CATALOGUE_ENABLED is `true`. */
export async function onlyWhenEnabled(): Promise<void> {
  await connection();
  if (process.env.CATALOGUE_ENABLED !== 'true') notFound();
}
