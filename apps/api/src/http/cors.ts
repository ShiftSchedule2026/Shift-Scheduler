import type { IncomingMessage } from 'node:http';

type Env = Readonly<Record<string, string | undefined>>;

/** The web app's origins, from the comma-separated `WEB_ORIGINS` variable. */
export function readWebOrigins(env: Env): string[] {
  const raw = env['WEB_ORIGINS'] ?? '';
  const origins = raw
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item !== '');
  if (origins.length === 0) {
    throw new Error('WEB_ORIGINS must list the web app origins, comma-separated.');
  }
  for (const origin of origins) {
    let parsed: URL | undefined;
    try {
      parsed = new URL(origin);
    } catch {
      parsed = undefined;
    }
    if (parsed === undefined || parsed.origin !== origin) {
      throw new Error(
        `WEB_ORIGINS entries must be bare origins like https://app.example.com, got ${JSON.stringify(origin)}.`,
      );
    }
  }
  return origins;
}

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
