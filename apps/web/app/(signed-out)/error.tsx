'use client';
import { FailedState } from '../../src/states';

export default function CardError({ error, retry }: { error: unknown; retry: () => void }) {
  return <FailedState error={error} retry={retry} level="h1" />;
}
