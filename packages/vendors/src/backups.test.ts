import { randomBytes } from 'node:crypto';
import { createServer, type IncomingHttpHeaders } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Readable } from 'node:stream';
import { buffer } from 'node:stream/consumers';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { type Bucket, backupStore, createFakeBackups } from './backups.js';
import { r2, signedHeaders } from './r2.js';

const key = () => randomBytes(32).toString('base64');
const night = new Date('2027-01-31T02:00:00Z');
const dump = 'PGDMP Niamh Kelly, niamh.kelly@example.com';

const store = (bucket: Bucket, encryptionKey: string) =>
  backupStore({ bucket, environment: 'staging', key: encryptionKey });
const read = async (...[bucket, encryptionKey, date]: [Bucket, string, string?]) => {
  const parts: Uint8Array[] = [];
  await store(bucket, encryptionKey).readBackup(async (source) => {
    for await (const part of source) parts.push(part);
  }, date);
  return Buffer.concat(parts).toString();
};

describe('R0-26 a stored backup', () => {
  it('R0-26.AC1 is named after the environment, the date and the hour in UTC', async () => {
    const fake = createFakeBackups();
    const late = new Date('2027-01-31T23:30:00-05:00');
    const stored = await store(fake.bucket, key()).storeBackup(Readable.from([dump]), late);
    expect(stored.name).toBe('staging/backup-2027-02-01T04.dump.enc');
    expect([...fake.objects.keys()]).toEqual([stored.name]);
    expect(stored.bytes).toBe(fake.objects.get(stored.name)?.length);
  });

  it('R0-26.AC2 is read with its key, and with no other', async () => {
    const fake = createFakeBackups();
    const right = key();
    const { name } = await store(fake.bucket, right).storeBackup(Readable.from([dump]), night);

    const kept = fake.objects.get(name) ?? Buffer.alloc(0);
    expect(kept.toString('latin1')).not.toContain('PGDMP');
    expect(kept.toString('latin1')).not.toContain('Niamh');
    expect(await read(fake.bucket, right)).toBe(dump);
    await expect(read(fake.bucket, key())).rejects.toThrow('another key, or is damaged');
  });

  it('R0-26.AC2 is refused when a byte of it was changed or is missing', async () => {
    const fake = createFakeBackups();
    const right = key();
    const { name } = await store(fake.bucket, right).storeBackup(Readable.from([dump]), night);
    const kept = fake.objects.get(name) ?? Buffer.alloc(0);

    const changed = Buffer.from(kept);
    changed.writeUInt8(changed.readUInt8(20) ^ 1, 20);
    for (const damaged of [changed, kept.subarray(0, -1), kept.subarray(0, 10)]) {
      fake.objects.set(name, damaged);
      await expect(read(fake.bucket, right)).rejects.toThrow('another key, or is damaged');
    }
  });

  it('R0-26.AC2 reads a large dump back whole, whatever the sizes of its parts', async () => {
    const fake = createFakeBackups();
    const right = key();
    const large = randomBytes(3_000_001);
    const parts = [large.subarray(0, 5), large.subarray(5, 2_000_000), large.subarray(2_000_000)];
    await store(fake.bucket, right).storeBackup(Readable.from(parts), night);
    let whole = Buffer.alloc(0);
    await store(fake.bucket, right).readBackup(async (source) => {
      whole = await buffer(source);
    });
    expect(whole.equals(large)).toBe(true);
  });

  it('R0-26.AC2 is never made without a proper key', async () => {
    const fake = createFakeBackups();
    for (const bad of ['', 'short', randomBytes(16).toString('base64')]) {
      await expect(
        store(fake.bucket, bad).storeBackup(Readable.from([dump]), night),
      ).rejects.toThrow('BACKUP_ENCRYPTION_KEY must be 32 bytes in base64.');
    }
    expect(fake.objects.size).toBe(0);
  });

  it('R0-26.AC5 is the newest one, unless a day or an hour is given', async () => {
    const fake = createFakeBackups();
    const right = key();
    for (const hour of ['2027-01-30T09', '2027-01-31T02', '2027-01-30T23', '2027-01-30T10']) {
      const at = new Date(`${hour}:00:00Z`);
      await store(fake.bucket, right).storeBackup(Readable.from([hour]), at);
    }
    expect(await read(fake.bucket, right)).toBe('2027-01-31T02');
    expect(await read(fake.bucket, right, '2027-01-30')).toBe('2027-01-30T23');
    expect(await read(fake.bucket, right, '2027-01-30T09')).toBe('2027-01-30T09');
    await expect(read(fake.bucket, right, '2027-01-01')).rejects.toThrow('no backup of 2027-01-01');
    await expect(read(createFakeBackups().bucket, right)).rejects.toThrow('no backup');
  });
});

describe('R0-26 old backups', () => {
  const now = new Date('2027-02-05T02:00:00Z');
  const daysAgo = (days: number) =>
    new Date(now.getTime() - days * 86_400_000).toISOString().slice(0, 10);

  it('R0-26.AC3 are deleted after 35 days: one of 34 or 35 days stays, one of 36 goes', async () => {
    const fake = createFakeBackups();
    const name = (days: number) => `staging/backup-${daysAgo(days)}T23.dump.enc`;
    for (const days of [0, 34, 35, 36, 400]) fake.objects.set(name(days), Buffer.from('x'));

    const deleted = await store(fake.bucket, key()).deleteOldBackups(now);
    expect(deleted.toSorted()).toEqual([name(400), name(36)].toSorted());
    expect([...fake.objects.keys()]).toEqual([name(0), name(34), name(35)]);
  });

  it('R0-26.AC3 stay, each hour of today and yesterday, then only the last of each day', async () => {
    const fake = createFakeBackups();
    const name = (days: number, hour: string) => `staging/backup-${daysAgo(days)}T${hour}.dump.enc`;
    const kept = [name(2, '22'), name(1, '00'), name(1, '23'), name(0, '01'), name(0, '02')];
    for (const each of [name(2, '00'), name(2, '21'), ...kept]) {
      fake.objects.set(each, Buffer.from('x'));
    }
    await store(fake.bucket, key()).deleteOldBackups(now);
    expect([...fake.objects.keys()]).toEqual(kept);
  });

  it('R0-26.AC3 leaves everything that is not a backup of this environment', async () => {
    const fake = createFakeBackups();
    const others = [
      `production/backup-${daysAgo(100)}T02.dump.enc`,
      `staging/notes-${daysAgo(100)}.txt`,
      `staging/backup-${daysAgo(100)}T02.dump.enc.copy`,
    ];
    for (const name of others) fake.objects.set(name, Buffer.from('x'));
    expect(await store(fake.bucket, key()).deleteOldBackups(now)).toEqual([]);
    expect([...fake.objects.keys()]).toEqual(others);
  });
});

describe('R0-26 Cloudflare R2', () => {
  const objects = new Map<string, Buffer>();
  const calls: { method: string; url: string; headers: IncomingHttpHeaders }[] = [];
  let refuse: { status: number; body: string } | undefined;
  /** Stands in for R2, on this machine. */
  const server = createServer((request, response) => {
    void buffer(request).then((body) => {
      const { method = '', url = '', headers } = request;
      calls.push({ method, url, headers });
      if (refuse) return response.writeHead(refuse.status).end(refuse.body);
      const { pathname, searchParams } = new URL(url, 'http://r2.test');
      const name = pathname.replace('/backups/', '');
      if (method === 'PUT') objects.set(name, body);
      if (method === 'DELETE') objects.delete(name);
      if (searchParams.has('list-type')) {
        const found = [...objects.keys()].filter((each) =>
          each.startsWith(searchParams.get('prefix') ?? ''),
        );
        return response.end(
          `<ListBucketResult>${found.map((each) => `<Contents><Key>${each}</Key></Contents>`).join('')}</ListBucketResult>`,
        );
      }
      return response.end(method === 'GET' ? objects.get(name) : undefined);
    });
  });
  const keys = { keyId: 'the-key-id', secret: 'the-secret-value' };
  let bucket: Bucket;

  beforeAll(async () => {
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
    const { port } = server.address() as AddressInfo;
    bucket = r2({ endpoint: `http://127.0.0.1:${port}`, bucket: 'backups', ...keys });
  });
  afterAll(() => void server.close());

  it('R0-26.AC1 signs each call as Amazon documents it', () => {
    // The worked examples in "Authenticating Requests: Using the Authorization Header", Amazon S3.
    const example = {
      keyId: 'AKIAIOSFODNN7EXAMPLE',
      secret: ['wJalrXUtnFEMI', 'K7MDENG', 'bPxRfiCYEXAMPLEKEY'].join('/'),
      region: 'us-east-1',
      method: 'GET',
      now: new Date('2013-05-24T00:00:00Z'),
    };
    const signature = (url: string, headers?: Record<string, string>) =>
      signedHeaders({ ...example, url: new URL(url), ...(headers && { headers }) })[
        'Authorization'
      ]?.split('Signature=')[1];
    expect(
      signature('https://examplebucket.s3.amazonaws.com/test.txt', { range: 'bytes=0-9' }),
    ).toBe('f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41');
    expect(signature('https://examplebucket.s3.amazonaws.com/?max-keys=2&prefix=J')).toBe(
      '34b48302e7b5fa45bde8084f4b7868a86f0a534bc59db6670ed5711ef69dc6f7',
    );
  });

  it('R0-26.AC1 stores, lists, reads and deletes, with every call signed', async () => {
    const right = key();
    const backups = store(bucket, right);
    const { name, bytes } = await backups.storeBackup(Readable.from([dump]), night);
    expect(objects.get(name)).toHaveLength(bytes);
    expect(await read(bucket, right)).toBe(dump);
    expect(await backups.deleteOldBackups(new Date('2027-06-01T02:00:00Z'))).toEqual([name]);
    expect(objects.size).toBe(0);

    expect(calls.map(({ method }) => method)).toEqual(['PUT', 'GET', 'GET', 'GET', 'DELETE']);
    expect(calls[0]?.headers['content-length']).toBe(String(bytes));
    for (const { headers } of calls) {
      expect(headers.authorization).toMatch(/^AWS4-HMAC-SHA256 Credential=the-key-id\//);
      expect(JSON.stringify(headers)).not.toContain(keys.secret);
    }
  });

  it('R0-26.AC4 R0-26.AC7 a refused upload throws R2’s code, and names no key', async () => {
    refuse = { status: 403, body: '<Error><Code>AccessDenied</Code><Message>x</Message></Error>' };
    const failed = store(bucket, key()).storeBackup(Readable.from([dump]), night);
    await expect(failed).rejects.toThrow(/^R2 answered 403 \(AccessDenied\) to PUT\.$/);
    refuse = { status: 502, body: '<html>' };
    await expect(bucket.list('staging/')).rejects.toThrow('R2 answered 502 (no code) to GET.');
    refuse = undefined;
    const nowhere = r2({ endpoint: 'http://127.0.0.1:1', bucket: 'backups', ...keys });
    const error = await nowhere.list('').catch((reason: unknown) => reason as Error);
    expect(String(error)).toContain('R2 could not be reached');
    expect(String(error)).not.toMatch(/the-key-id|the-secret-value/);
  });
});
