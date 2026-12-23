'use client';
import { startAnalytics } from '@app/vendors/browser';
import { useEffect } from 'react';

export function StartAnalytics({
  analyticsKey,
  companyId,
  personId,
}: {
  analyticsKey: string | undefined;
  companyId: string;
  personId: string;
}) {
  useEffect(
    () => startAnalytics({ key: analyticsKey, who: { companyId, personId } }),
    [analyticsKey, companyId, personId],
  );
  return null;
}
