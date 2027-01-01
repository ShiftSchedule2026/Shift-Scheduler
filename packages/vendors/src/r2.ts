import { createHash, createHmac } from 'node:crypto';
import type { Bucket } from './backups.js';

// Cloudflare R2 through its S3-compatible API (docs/runbooks/environments.md, Backups). Five kinds
// of call need no SDK: Amazon's signature is a few lines, checked against its own examples.

interface Keys {
  keyId: string;
  secret: string;
}

interface Call extends Keys {
  method: string;
  url: URL;
  headers?: Record<string, string>;
  /** SHA-256 of the body, in hex. */
  bodyHash?: string;
  /** Only tests change these two. */
  region?: string;
  now?: Date;
}

const sha256 = (text: string) => createHash('sha256').update(text).digest('hex');
const hmac = (key: string | Buffer, text: string) =>
  createHmac('sha256', key).update(text).digest();

/** The headers that prove who calls (AWS Signature Version 4). `url` has its query in order. */
export function signedHeaders(call: Call): Record<string, string> {
  const { keyId, secret, method, url, bodyHash = sha256(''), region = 'auto' } = call;
  const time = (call.now ?? new Date()).toISOString().replace(/[-:]|\.\d+/g, '');
  const day = time.slice(0, 8);
  const headers: Record<string, string> = {
    ...call.headers,
    host: url.host,
    'x-amz-content-sha256': bodyHash,
    'x-amz-date': time,
  };
  const names = Object.keys(headers).sort();
  const signed = names.join(';');
  const request = [
    method,
    url.pathname,
    url.search.slice(1),
    ...names.map((name) => `${name}:${headers[name] ?? ''}`),
    '',
    signed,
    bodyHash,
  ].join('\n');
  const scope = `${day}/${region}/s3/aws4_request`;
  const key = [day, region, 's3', 'aws4_request'].reduce<string | Buffer>(hmac, `AWS4${secret}`);
  const signature = hmac(
    key,
    ['AWS4-HMAC-SHA256', time, scope, sha256(request)].join('\n'),
  ).toString('hex');
  return {
    ...headers,
    Authorization: `AWS4-HMAC-SHA256 Credential=${keyId}/${scope},SignedHeaders=${signed},Signature=${signature}`,
  };
}

interface Options extends Keys {
  /** `https://<account>.eu.r2.cloudflarestorage.com`: only this one reaches a bucket kept in the EU. */
  endpoint: string;
  bucket: string;
}

/** A private bucket. Errors name R2's code, never a key. */
export function r2({ endpoint, bucket, ...keys }: Options): Bucket {
  async function call(
    method: string,
    path: string,
    { body, bodyHash, minutes = 1 }: { body?: Blob; bodyHash?: string; minutes?: number } = {},
  ): Promise<Response> {
    const url = new URL(`/${bucket}${path}`, endpoint);
    const headers = signedHeaders({ ...keys, method, url, ...(bodyHash && { bodyHash }) });
    // `fetch` sets it itself.
    delete headers['host'];
    const response = await fetch(url, {
      method,
      headers,
      ...(body && { body }),
      signal: AbortSignal.timeout(minutes * 60_000),
    }).catch((error: unknown) => {
      const why = error instanceof Error ? error.name : 'unknown';
      throw new Error(`R2 could not be reached (${why}).`, { cause: error });
    });
    if (response.ok) return response;
    const code = /<Code>(\w{1,60})<\/Code>/.exec(await response.text())?.[1] ?? 'no code';
    throw new Error(`R2 answered ${response.status} (${code}) to ${method}.`);
  }

  return {
    put: async (name, body, bodyHash) => {
      await call('PUT', `/${name}`, { body, bodyHash, minutes: 5 });
    },
    get: async (name) => {
      const { body } = await call('GET', `/${name}`, { minutes: 5 });
      if (!body) throw new Error('R2 answered with nothing.');
      return body;
    },
    // One answer names up to 1,000 objects, and a bucket holds about 36 for each environment.
    list: async (prefix) => {
      const answer = await call('GET', `?list-type=2&prefix=${encodeURIComponent(prefix)}`);
      return [...(await answer.text()).matchAll(/<Key>([^<]+)<\/Key>/g)].map(
        ([, name]) => name ?? '',
      );
    },
    delete: async (name) => {
      await call('DELETE', `/${name}`);
    },
  };
}
