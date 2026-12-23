import { connection } from 'next/server';
import { StartAnalytics } from './start-analytics';

/**
 * Product analytics for a signed-in page. R0-15 puts it in the signed-in layout, once that knows
 * the person and company. Never on a page before sign-in (R0-28.AC6).
 */
export async function Analytics(who: { companyId: string; personId: string }) {
  await connection();
  const analyticsKey = process.env.VENDOR_MODE === 'fake' ? undefined : process.env.POSTHOG_KEY;
  return <StartAnalytics analyticsKey={analyticsKey} {...who} />;
}
