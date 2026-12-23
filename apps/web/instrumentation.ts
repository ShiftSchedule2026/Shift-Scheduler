import type { Instrumentation } from 'next';

/** Next.js calls this once, before the server takes its first request. */
export async function register() {
  // Written this way round, Next.js leaves the import out of its edge build.
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { stopOnBadEnv } = await import('./src/env');
    stopOnBadEnv();
  }
}

/** Next.js calls this with every error it meets while it makes a page. */
export const onRequestError: Instrumentation.onRequestError = async (error, _request, context) => {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { trackError } = await import('@app/vendors');
    // The route as the code has it, `/people/[id]`: the request has the address itself.
    trackError(error, { app: 'web', route: context.routePath });
  }
};
