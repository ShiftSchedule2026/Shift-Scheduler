import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { createReadStream, createWriteStream, openAsBlob } from 'node:fs';
import { mkdtemp, open, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { deployment } from './monitoring.js';
import { r2 } from './r2.js';

// The hourly copies of the database (R0-26). Each one is encrypted here, before it leaves, so none
// can be stored that is not. How to get one back: docs/runbooks/restore.md.

/** Where backups are kept. */
export interface Bucket {
  put: (name: string, body: Blob, sha256: string) => Promise<void>;
  get: (name: string) => Promise<AsyncIterable<Uint8Array>>;
  list: (prefix: string) => Promise<string[]>;
  delete: (name: string) => Promise<void>;
}

type Bytes = AsyncIterable<Uint8Array>;

/**
 * Signature of `storeBackup`: encrypts the dump and stores it under this environment and the hour
 * of `at`, in UTC. A second one of the same hour takes the place of the first. If `dump` throws,
 * nothing is stored.
 */
export type StoreBackup = (dump: Bytes, at: Date) => Promise<{ name: string; bytes: number }>;

/**
 * Signature of `deleteOldBackups`: of this environment's, keeps each one of today and yesterday,
 * then the last one of each day for 35 days, and deletes the rest. Returns their names.
 */
export type DeleteOldBackups = (now: Date) => Promise<string[]>;

/**
 * Signature of `readBackup`: gives `use` the newest dump, or the newest of a day, such as
 * 2027-01-31, or of an hour in UTC, such as 2027-01-31T14. It is checked first, so `use` never sees one that is damaged. Returns the backup's name.
 */
export type ReadBackup = (use: (dump: Bytes) => Promise<void>, when?: string) => Promise<string>;

interface Options {
  bucket: Bucket;
  environment: string;
  key: string | undefined;
}

const keepDays = 35;
/** Today and yesterday. */
const keepEachForDays = 2;
// A backup is the nonce, the encrypted dump, then the tag that proves it whole (AES-256-GCM).
const cipher = 'aes-256-gcm';
const nonceBytes = 12;
const tagBytes = 16;

export function backupStore({ bucket, environment, key }: Options) {
  const prefix = `${environment}/backup-`;
  const suffix = '.dump.enc';
  const hourOf = (name: string) => {
    const hour = name.slice(prefix.length, -suffix.length);
    const isBackup = name === `${prefix}${hour}${suffix}` && /^\d{4}-\d\d-\d\dT\d\d$/.test(hour);
    return isBackup ? hour : null;
  };
  /** Every backup of this environment, oldest first. */
  const all = async () =>
    (await bucket.list(prefix))
      .flatMap((name) => {
        const hour = hourOf(name);
        return hour ? [{ name, hour, date: hour.slice(0, 10) }] : [];
      })
      .sort((a, b) => a.hour.localeCompare(b.hour));

  const storeBackup: StoreBackup = async (dump, at) => {
    const secret = keyBytes(key);
    const name = `${prefix}${at.toISOString().slice(0, 13)}${suffix}`;
    return withFile(async (file) => {
      const hash = createHash('sha256');
      let bytes = 0;
      await pipeline(
        encrypted(dump, secret),
        async function* (parts: Bytes) {
          for await (const part of parts) {
            hash.update(part);
            bytes += part.length;
            yield part;
          }
        },
        createWriteStream(file, { mode: 0o600 }),
      );
      await bucket.put(name, await openAsBlob(file), hash.digest('hex'));
      return { name, bytes };
    });
  };

  const deleteOldBackups: DeleteOldBackups = async (now) => {
    const today = Date.parse(now.toISOString().slice(0, 10));
    const backups = await all();
    // They are in order, so the last one of each day is the one that stays in the map.
    const lastOfDay = new Map(backups.map(({ date, name }) => [date, name]));
    const old = backups.filter(({ date, name }) => {
      const age = (today - Date.parse(date)) / 86_400_000;
      return age > keepDays || (age >= keepEachForDays && lastOfDay.get(date) !== name);
    });
    for (const { name } of old) await bucket.delete(name);
    return old.map(({ name }) => name);
  };

  const readBackup: ReadBackup = async (use, when = '') => {
    const secret = keyBytes(key);
    const found = (await all()).filter(({ hour }) => hour.startsWith(when)).at(-1);
    if (!found) throw new Error(`There is no backup${when && ` of ${when}`}.`);
    await withFile(async (file) => {
      await pipeline(await bucket.get(found.name), createWriteStream(file, { mode: 0o600 }));
      // Read twice: only its end proves that the rest is right.
      for await (const part of decrypted(file, secret)) void part;
      await use(decrypted(file, secret));
    });
    return found.name;
  };

  return { storeBackup, deleteOldBackups, readBackup };
}

function keyBytes(key = ''): Buffer {
  const bytes = Buffer.from(key, 'base64');
  if (bytes.length !== 32) throw new Error('BACKUP_ENCRYPTION_KEY must be 32 bytes in base64.');
  return bytes;
}

async function* encrypted(dump: Bytes, key: Buffer): AsyncGenerator<Buffer> {
  const nonce = randomBytes(nonceBytes);
  const encrypt = createCipheriv(cipher, key, nonce);
  yield nonce;
  for await (const part of dump) yield encrypt.update(part);
  yield encrypt.final();
  yield encrypt.getAuthTag();
}

async function* decrypted(file: string, key: Buffer): AsyncGenerator<Buffer> {
  const wrong = 'The backup was made with another key, or is damaged.';
  const nonce = Buffer.alloc(nonceBytes);
  const tag = Buffer.alloc(tagBytes);
  const handle = await open(file);
  const { size } = await handle.stat();
  const end = size - tagBytes;
  try {
    if (end <= nonceBytes) throw new Error(wrong);
    await handle.read(nonce, 0, nonceBytes, 0);
    await handle.read(tag, 0, tagBytes, end);
  } finally {
    await handle.close();
  }
  const decrypt = createDecipheriv(cipher, key, nonce, { authTagLength: tagBytes });
  decrypt.setAuthTag(tag);
  const middle: Bytes = createReadStream(file, { start: nonceBytes, end: end - 1 });
  for await (const part of middle) yield decrypt.update(part);
  let last: Buffer;
  try {
    last = decrypt.final();
  } catch (error) {
    throw new Error(wrong, { cause: error });
  }
  yield last;
}

/** A path in a folder of its own, deleted afterwards. Only encrypted bytes are written there. */
async function withFile<T>(work: (file: string) => Promise<T>): Promise<T> {
  const folder = await mkdtemp(join(tmpdir(), 'backup-'));
  try {
    return await work(join(folder, 'backup'));
  } finally {
    await rm(folder, { recursive: true });
  }
}

/** Keeps backups in memory, for tests. Never calls the network. */
export function createFakeBackups() {
  const objects = new Map<string, Buffer>();
  const whenWorking = () => {
    if (fake.failing) throw new Error('The fake bucket is down.');
  };
  const bucket: Bucket = {
    put: async (name, body) => {
      whenWorking();
      objects.set(name, Buffer.from(await body.arrayBuffer()));
    },
    get: (name) => Promise.resolve(new Blob([new Uint8Array(objects.get(name) ?? [])]).stream()),
    list: (prefix) =>
      Promise.resolve([...objects.keys()].filter((name) => name.startsWith(prefix))),
    delete: (name) => Promise.resolve(void objects.delete(name)),
  };
  /** Set `failing` to act as if the bucket takes no upload. */
  const fake = { objects, bucket, failing: false };
  return fake;
}

/** What the functions below use while R2_ENDPOINT is not set, or VENDOR_MODE is `fake`. */
export const fakeBackups = createFakeBackups();

// Read at each call, not once: the job checks the settings itself first and says which is missing.
function current() {
  const env = process.env;
  const endpoint = env['R2_ENDPOINT'];
  const live = env['VENDOR_MODE'] !== 'fake' && endpoint;
  return backupStore({
    bucket: live
      ? r2({
          endpoint,
          bucket: env['R2_BUCKET'] ?? '',
          keyId: env['R2_ACCESS_KEY_ID'] ?? '',
          secret: env['R2_SECRET_ACCESS_KEY'] ?? '',
        })
      : fakeBackups.bucket,
    environment: deployment(env).environment,
    key: env['BACKUP_ENCRYPTION_KEY'],
  });
}

/** See `StoreBackup`. Cloudflare R2's, once R2_ENDPOINT is set. */
export const storeBackup: StoreBackup = (...args) => current().storeBackup(...args);
/** See `DeleteOldBackups`. */
export const deleteOldBackups: DeleteOldBackups = (...args) => current().deleteOldBackups(...args);
/** See `ReadBackup`. */
export const readBackup: ReadBackup = (...args) => current().readBackup(...args);
