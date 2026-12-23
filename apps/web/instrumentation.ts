/** Next.js calls this once, before the server takes its first request. */
export async function register() {
  // Written this way round, Next.js leaves the import out of its edge build.
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { stopOnBadEnv } = await import('./src/env');
    stopOnBadEnv();
  }
}
