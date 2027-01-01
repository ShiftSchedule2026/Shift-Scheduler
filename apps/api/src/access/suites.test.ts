import {
  type AccessRole,
  type Permission,
  accessRoles,
  permissions,
  scopeOf,
} from '@app/contracts';
import { membership, newId, withCompany } from '@app/db';
import { seed } from '@app/db/seed';
import { noDatabase } from '@app/db/test/test-database';
import { Controller, Get, Module, Param } from '@nestjs/common';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { Endpoint } from '../http/endpoint.js';
import { ApiProblem } from '../http/problem.js';
import { type Route, listRoutes } from '../http/routes.js';
import { seededApi } from '../test-seeded-api.js';
import { Requires } from './access.js';
import { type CompanyMember, CurrentMember } from './caller.js';

// The tenant isolation and permission matrix suites of docs/TESTING.md. Both read the route list, so
// a new endpoint joins them by itself. What one may need from its ticket is in the lists below.

/** A Meadowbrook record for each kind of route, by the first word of its path. */
const meadowbrookRecords: Record<string, string> = {};

/**
 * What a route needs besides the id in its path, all of it valid: a query or a body. An id in either
 * is a Meadowbrook record too. By route, such as `PATCH /v1/shifts/:id`.
 */
const examples: Record<string, { query?: Record<string, string>; body?: object }> = {};

/** Routes that take a record id and that the isolation suite cannot call, each with the reason. */
const skipped: Record<string, string> = {};

const nameOf = ({ method, path }: Route) => `${method} ${path}`;

/** Whether a route takes the id of a record: in its path, or as a field of its query or body. */
function takesRecordId({ path, schemas }: Route): boolean {
  const fields = [schemas?.query, schemas?.body].flatMap((schema) =>
    schema ? Object.keys(z.toJSONSchema(schema, { io: 'input' }).properties ?? {}) : [],
  );
  return path.includes(':') || fields.some((field) => /(^id|Ids?)$/.test(field));
}

const ok = z.object({ ok: z.boolean() });

/** One route for each permission of the catalogue: `GET /v1/may/schedule.publish`. */
class MayController {}
for (const permission of Object.keys(permissions) as Permission[]) {
  const handler = { value: () => ({ ok: true }), configurable: true, writable: true };
  Object.defineProperty(MayController.prototype, permission, handler);
  for (const decorate of [Get(permission), Requires(permission), Endpoint({ response: ok })]) {
    decorate(MayController.prototype, permission, handler);
  }
}
Controller('may')(MayController);

/** A route that keeps to its company, and one whose author forgot to. */
@Controller('test-people')
class PeopleController {
  @Get(':id')
  @Requires('people.edit')
  @Endpoint({ params: z.object({ id: z.uuid() }), response: ok })
  async read(@Param() { id }: { id: string }, @CurrentMember() member: CompanyMember) {
    const found = await withCompany(member, (tx) => tx.select().from(membership));
    if (!found.some((row) => row.id === id)) throw new ApiProblem('not_found');
    return { ok: true };
  }

  @Get(':id/careless')
  @Requires('people.edit')
  @Endpoint({ params: z.object({ id: z.uuid() }), response: ok })
  careless(@Param() { id }: { id: string }) {
    return { ok: id !== '' };
  }
}

@Module({ controllers: [MayController, PeopleController] })
class TestModule {}

const testOnly = (route: Route) => /^\/v1\/(may|test-people)\//.test(route.path);

describe.skipIf(noDatabase)('R0-15 suites over every route', { timeout: 60_000 }, () => {
  let api: Awaited<ReturnType<typeof seededApi>>;
  let routes: Route[];
  /** Somebody at Harbour Guard with each role, signed in. */
  const someone = {} as Record<AccessRole, Awaited<ReturnType<typeof api.signIn>>>;

  const inHarbour = { 'X-Company-Id': seed.as('Niamh Kelly').companyId };

  beforeAll(async () => {
    api = await seededApi('r0_15_suites', { imports: [TestModule] });
    routes = listRoutes(api.app);
    someone.owner = await api.signIn('Niamh Kelly');
    someone.admin = await api.signIn('Declan Walsh');
    someone.manager = await api.signIn('Aoife Byrne');
    someone.worker = await api.signIn('Sean Murphy');
    // The seed has no client viewer until R1-04, so one of the officers becomes one here.
    await api.admin.query(
      "update membership set access_role = 'client_viewer', client_id = $1 where id = $2",
      [newId(), seed.as('Orla Keane').membershipId],
    );
    someone.client_viewer = await api.signIn('Orla Keane');
  }, 90_000);

  afterAll(() => api.stop());

  /** Permissions whose scope nobody can have yet: no grants before ACC-07, no positions before R1-03. */
  const nobodyYet = ['own_sites_if_granted', 'own_if_position'];

  const allowed = (permission: Permission, role: AccessRole) => {
    const scope = scopeOf(permission, role);
    return scope !== null && !nobodyYet.includes(scope);
  };

  it.each(accessRoles)('R0-15.AC5 a role can do what the catalogue says: %s', async (role) => {
    for (const permission of Object.keys(permissions) as Permission[]) {
      const { status } = await someone[role].call('GET', `may/${permission}`, undefined, inHarbour);
      expect([permission, status]).toEqual([permission, allowed(permission, role) ? 200 : 403]);
    }
  });

  it('R0-15.AC5 every route refuses each role that lacks its permission', async () => {
    for (const { method, path, access } of routes) {
      if (access?.kind !== 'company') continue;
      const address = path.replace('/v1/', '').replaceAll(/:\w+/g, newId());
      for (const role of accessRoles.filter((one) => !allowed(access.permission, one))) {
        const { status } = await someone[role].call(method, address, undefined, inHarbour);
        expect([method, path, role, status]).toEqual([method, path, role, 403]);
      }
    }
  });

  /** Calls each route from Harbour Guard with a Meadowbrook id, and names those that do not answer 404. */
  async function reachable(some: Route[], records: Record<string, string>): Promise<string[]> {
    const problems: string[] = [];
    for (const route of some) {
      const { method, path, access } = route;
      const [, , kind = ''] = path.split('/');
      const { query, body } = examples[nameOf(route)] ?? {};
      const id = records[kind];
      if (path.includes(':') && id === undefined) {
        problems.push(`${nameOf(route)}: add a Meadowbrook record for "${kind}"`);
        continue;
      }
      const role =
        access?.kind !== 'company' || allowed(access.permission, 'owner') ? 'owner' : 'worker';
      const address = path.replace('/v1/', '').replaceAll(/:\w+/g, id ?? '');
      const search = query ? `?${new URLSearchParams(query).toString()}` : '';
      // Ignored by a route that needs none.
      const headers = { ...inHarbour, 'Idempotency-Key': newId() };
      const { status } = await someone[role].call(method, address + search, body, headers);
      if (status !== 404) problems.push(`${nameOf(route)}: answered ${status}, not 404`);
    }
    return problems;
  }

  it('R0-15.AC9 no route gives Harbour Guard a record of Meadowbrook', async () => {
    const some = routes.filter(
      (route) => takesRecordId(route) && !testOnly(route) && !(nameOf(route) in skipped),
    );
    expect(await reachable(some, meadowbrookRecords)).toEqual([]);
  });

  it('R0-15.AC9 the lists name only routes that exist', () => {
    const known = routes.map(nameOf);
    expect(known).toEqual(
      expect.arrayContaining([...Object.keys(skipped), ...Object.keys(examples)]),
    );
  });

  it('R0-15.AC9 the suite finds a route that forgets its company, and one it has no record for', async () => {
    const some = routes.filter(({ path }) => path.startsWith('/v1/test-people/'));
    const { membershipId } = seed.as('Grace Adeyemi');
    expect(some.map(takesRecordId)).toEqual([true, true]);
    expect(await reachable(some, { 'test-people': membershipId })).toEqual([
      'GET /v1/test-people/:id/careless: answered 200, not 404',
    ]);
    expect(await reachable(some, {})).toEqual([
      'GET /v1/test-people/:id: add a Meadowbrook record for "test-people"',
      'GET /v1/test-people/:id/careless: add a Meadowbrook record for "test-people"',
    ]);
  });
});
