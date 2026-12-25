import { connection } from 'next/server';
import type { ReactNode } from 'react';
import { ErrorReports } from '../src/error-reports';
import { Tooltips } from '../src/tooltips';
import './globals.css';

export default async function RootLayout({ children }: { children: ReactNode }) {
  // Every page is made per request: its scripts carry that request's nonce (src/csp.ts).
  await connection();
  return (
    <html lang="en-GB">
      <body>
        <ErrorReports />
        <Tooltips>{children}</Tooltips>
      </body>
    </html>
  );
}
