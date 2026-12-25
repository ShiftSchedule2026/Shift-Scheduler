import { auditedRecords } from '@app/contracts';
import { asc, getTableColumns, getTableName, sql } from 'drizzle-orm';
import { type Client, Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { companyContext } from './company-context.js';
import { auditEvent, membership, newId } from './index.js';
import * as schema from './schema.js';
import { createTestDatabase, noDatabase, rows } from '../test/test-database.js';
import {
  auditEntry,
  createTwoCompanies,
  harbourGuard,
  meadowbrookCare,
} from '../test/two-companies.js';

const harbour = { companyId: harbourGuard.id, personId: null };
const meadowbrook = { companyId: meadowbrookCare.id, personId: null };
const refused = { cause: { code: '42501' } };

describe('R0-19 the record types', () => {
  it.each(Object.entries(auditedRecords))(
    'R0-19.AC8 %s is a table, and its sensitive fields are its columns',
    (type, { sensitive }) => {
      const table = Object.values(schema).find((one) => getTableName(one) === type);
      expect(table).toBeDefined();
      expect(Object.keys(table ? getTableColumns(table) : {})).toEqual(
        expect.arrayContaining([...sensitive]),
      );
    },
  );
});

describe.skipIf(noDatabase)('R0-19 audit_event', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let admin: Client;
  let pool: Pool;
  let context: ReturnType<typeof companyContext>;

  beforeAll(async () => {
    database = await createTestDatabase('r0_19');
    admin = await database.connect(database.env['DATABASE_ADMIN_URL']);
    pool = new Pool({ connectionString: database.env['DATABASE_URL'], max: 10 });
    context = companyContext(pool);
    await createTwoCompanies(context.withCompany);
  });

  afterAll(async () => {
    await pool.end();
    await database.drop();
  });

  const add = (values: Parameters<typeof auditEntry>[1] = {}) =>
    context.withCompany(harbour, (tx) =>
      tx.insert(auditEvent).values(auditEntry(harbour.companyId, values)),
    );
  const entries = () =>
    context.withCompany(harbour, (tx) =>
      tx.select().from(auditEvent).orderBy(asc(auditEvent.occurredAt)),
    );
  /** The entries whose hash is not that of their content. */
  const edited = () =>
    rows<{ id: string }>(admin, 'select id from audit_event a where hash <> audit_hash(a)');

  /** Each entry carries the hash of the one before it, and its own. */
  async function expectWholeChain(): Promise<void> {
    const chain = await entries();
    expect(chain.map(({ prevHash }) => prevHash)).toEqual([
      null,
      ...chain.slice(0, -1).map(({ hash }) => hash),
    ]);
    for (const { hash } of chain) expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(await edited()).toEqual([]);
  }

  it('R0-19.AC1 app_api adds and reads the entries of its own company only', async () => {
    const id = newId();
    await add({ id });
    expect((await entries()).map((entry) => entry.id)).toContain(id);
    const elsewhere = await context.withCompany(meadowbrook, (tx) => tx.select().from(auditEvent));
    expect(elsewhere.map(({ companyId }) => companyId)).toEqual([meadowbrook.companyId]);
    await expect(
      context.withCompany(meadowbrook, (tx) =>
        tx.insert(auditEvent).values(auditEntry(harbour.companyId)),
      ),
    ).rejects.toMatchObject(refused);
  });

  it('R0-19.AC1 the database refuses to change, delete or empty the log', async () => {
    for (const change of [
      sql`update audit_event set action = 'nothing.happened'`,
      sql`delete from audit_event`,
      sql`truncate audit_event`,
    ]) {
      await expect(context.withCompany(harbour, (tx) => tx.execute(change))).rejects.toMatchObject(
        refused,
      );
    }
  });

  it('R0-19.AC1 app_auth can neither read the log nor call its functions', async () => {
    const auth = await database.connect(database.env['DATABASE_AUTH_URL']);
    for (const call of ['select * from audit_event', 'select audit_hash(null::audit_event)']) {
      await expect(auth.query(call)).rejects.toMatchObject({ code: '42501' });
    }
  });

  it('R0-19.AC4 an entry by a person names their membership, and no other entry has one', async () => {
    const [someone] = await context.withCompany(harbour, (tx) => tx.select().from(membership));
    const actorMembershipId = someone?.id ?? '';
    await add({ actorKind: 'person', actorMembershipId });
    for (const wrong of [
      { actorKind: 'person' as const },
      { actorKind: 'system' as const, actorMembershipId },
    ]) {
      await expect(add(wrong)).rejects.toMatchObject({
        cause: { code: '23514', constraint: 'audit_event_actor_check' },
      });
    }
  });

  it('R0-19.AC4 the database sets the time and the hashes, whatever the insert says', async () => {
    const id = newId();
    const before = Date.now();
    const occurredAt = new Date('2020-01-01T00:00:00Z');
    await add({ id, occurredAt, prevHash: 'mine', hash: 'mine' });
    const last = (await entries()).at(-1);
    expect(last?.id).toBe(id);
    // The database's clock is not this machine's.
    expect(last?.occurredAt.getTime()).toBeGreaterThan(before - 60_000);
    await expectWholeChain();
  });

  it('R0-19.AC5 several entries in one transaction follow each other', async () => {
    await context.withCompany(harbour, async (tx) => {
      await tx
        .insert(auditEvent)
        .values([auditEntry(harbour.companyId), auditEntry(harbour.companyId)]);
      await tx.insert(auditEvent).values(auditEntry(harbour.companyId));
    });
    await expectWholeChain();
  });

  it('R0-19.AC5 the hash is the same in any time zone', async () => {
    const other = await database.connect(database.env['DATABASE_ADMIN_URL']);
    await other.query("set time zone 'Pacific/Chatham'");
    expect(await rows(other, 'select id from audit_event a where hash <> audit_hash(a)')).toEqual(
      [],
    );
  });

  it('R0-19.AC5 changing any column of an entry changes its hash', async () => {
    const changes = {
      occurred_at: "occurred_at + interval '1 microsecond'",
      actor_kind: "'support_session'",
      action: "'company.closed'",
      record_type: "'membership'",
      record_id: 'gen_random_uuid()',
      record_code: "'W4RT9Z'",
      before: `'{"name": null}'`,
      after: `'{"name": "Other"}'`,
      sensitive_fields: "'{name}'",
      request_id: "'req_other'",
      prev_hash: "'other'",
      created_at: "created_at + interval '1 microsecond'",
      created_by: 'gen_random_uuid()',
    };
    const id = newId();
    await add({ id });
    for (const [column, value] of Object.entries(changes)) {
      await admin.query('begin');
      await admin.query(`update audit_event set ${column} = ${value} where id = '${id}'`);
      expect(await edited(), column).toEqual([{ id }]);
      await admin.query('rollback');
    }
  });

  it('R0-19.AC6 20 changes at once each get an entry, in one unbroken chain', async () => {
    const already = (await entries()).length;
    await Promise.all(Array.from({ length: 20 }, () => add()));
    expect(await entries()).toHaveLength(already + 20);
    await expectWholeChain();
  });
});
