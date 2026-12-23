import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { errorRateWatch } from '../alerts/error-rate.js';
import { type JsonLogger, logContext } from '../logging/logger.js';
import { headersToLog } from '../logging/redact.js';

export const REQUEST_ID_HEADER = 'X-Request-Id';

type Next = (err?: unknown) => void;

/** The request id the API gave this response. */
export function requestIdOf(res: ServerResponse): string {
  const id = res.getHeader(REQUEST_ID_HEADER);
  return typeof id === 'string' ? id : 'req_unknown';
}

/**
 * First middleware on every request: gives it a new id (never the caller's),
 * sends it back as `X-Request-Id`, tags every log line written while the
 * request runs, and writes one `request` log line when the response finishes.
 */
export function requestContext(logger: JsonLogger) {
  const watchErrorRate = errorRateWatch();
  return (req: IncomingMessage, res: ServerResponse, next: Next): void => {
    const requestId = `req_${randomUUID().replaceAll('-', '')}`;
    const started = process.hrtime.bigint();
    // Read now: Express rewrites req.url while routing.
    const path = (req.url ?? '').split('?')[0];
    res.setHeader(REQUEST_ID_HEADER, requestId);

    logContext.run({ requestId }, () => {
      res.once('finish', () => {
        const durationMs = Number((process.hrtime.bigint() - started) / 1000n) / 1000;
        logger.info('request', {
          method: req.method,
          path,
          status: res.statusCode,
          durationMs,
          headers: headersToLog(req.headers),
        });
        watchErrorRate(res.statusCode);
      });
      next();
    });
  };
}
