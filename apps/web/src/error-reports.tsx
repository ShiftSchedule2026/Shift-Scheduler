import { deployment } from '@app/vendors';
import { connection } from 'next/server';
import { ErrorReportSettings } from './report-error';

/** Gives every page what an error report needs. In the root layout, before the page itself. */
export async function ErrorReports() {
  await connection();
  const reportKey = process.env.VENDOR_MODE === 'fake' ? undefined : process.env.POSTHOG_KEY;
  return <ErrorReportSettings reportKey={reportKey} {...deployment(process.env)} />;
}
