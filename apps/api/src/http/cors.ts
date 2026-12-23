import type { IncomingMessage } from 'node:http';

interface CorsOptions {
  origin: boolean | string;
  credentials: boolean;
  methods?: string[];
  maxAge?: number;
  exposedHeaders?: string[];
}

/**
 * CORS options per request: a listed origin gets CORS headers with
 * credentials; any other origin gets no CORS headers at all.
 */
export function corsFor(origins: readonly string[]) {
  const allowed = new Set(origins);
  return (
    req: IncomingMessage,
    callback: (err: Error | null, options: CorsOptions) => void,
  ): void => {
    const origin = req.headers.origin;
    if (origin !== undefined && allowed.has(origin)) {
      callback(null, {
        origin,
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
        maxAge: 600,
        // Browsers hide this one from the web app unless it is named.
        exposedHeaders: ['Retry-After'],
      });
    } else {
      callback(null, { origin: false, credentials: false });
    }
  };
}
