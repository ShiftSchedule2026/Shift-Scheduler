import { connection } from 'next/server';
import type { ReactNode } from 'react';
import { ErrorReports } from '../src/error-reports';
import './globals.css';

export default async function RootLayout({ children }: { children: ReactNode }) {
  // Every page is made per request: its scripts carry that request's nonce (src/csp.ts).
  await connection();
  return (
    <html lang="en-GB">
      <body>
        <ErrorReports />
        {children}
      </body>
    </html>
  );
}
