import { Client } from 'pg';
import { databaseUrl, ignoreLostConnection } from './company-context.js';

/** The caller promises an answer within 1 second (R0-27.AC3). */
const limitMs = 800;

/**
 * Resolves when the database answers and holds the job queue, and throws when it does not within
 * 0.8 seconds. It connects anew each time, so a busy pool or an old connection cannot hide the
 * truth. It holds no company data, so it needs no company.
 */
export async function checkDatabase(): Promise<void> {
  const client = new Client({
    connectionString: databaseUrl(),
    connectionTimeoutMillis: limitMs,
  });
  client.on('error', ignoreLostConnection);
  let timer: NodeJS.Timeout | undefined;
  const late = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(reject, limitMs, new Error(`No answer within ${limitMs} ms.`));
  });
  const asked = client.connect().then(() => client.query('select from pgboss.queue limit 1'));
  try {
    await Promise.race([asked, late]);
  } finally {
    clearTimeout(timer);
    // Not awaited: a database that hangs would not answer this either.
    client.end().catch(ignoreLostConnection);
  }
}
