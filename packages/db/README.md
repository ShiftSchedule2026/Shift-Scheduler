# @app/db

Drizzle schema, migrations and row-level security. The rules are in `docs/SCHEMA.md`
(Conventions, Tenancy and access) and `docs/TECHNICAL-DECISIONS.md` (Database migrations).

Neon Postgres version: **18**. CI and `compose.yaml` use the same major version. Chosen in
R0-05 (21 December 2026): it is Neon's default for new projects, in both EU regions, with
`btree_gist` 1.8. Create the staging project with it; changing the major version later means a
new Neon project and a data copy.

## Addresses

| Variable               | Signs in as        | Used by                                                                           |
| ---------------------- | ------------------ | --------------------------------------------------------------------------------- |
| `DATABASE_URL`         | `app_api`          | The API and jobs. Owns nothing, so policies apply                                 |
| `DATABASE_AUTH_URL`    | `app_auth`         | The sign-in module only: logins and security events                               |
| `DATABASE_MIGRATE_URL` | `app_owner`        | `pnpm db:migrate`. Owns the tables                                                |
| `DATABASE_ADMIN_URL`   | the server's admin | `pnpm db:migrate`, once per database, to create roles                             |
| `BACKUP_DATABASE_URL`  | `app_backup`       | The worker's nightly backup. Reads every row, past the policies, and changes none |

The API refuses to start when any of the last three is set. Locally they live in
`.env.migrate`, which only `pnpm db:migrate` reads.

## Read and write

Every query runs inside one of two functions. Lint refuses the database client anywhere else.

```ts
import { membership, withCompany } from '@app/db';

const people = await withCompany({ companyId, personId }, (tx) => tx.select().from(membership));
```

- `withCompany` reaches only that company's rows, in one transaction. It does not check that the
  person belongs to the company: the caller does. A background job passes `personId: null`.
- `withPerson({ personId }, fn)` is for calls made before a company is chosen. It reads that
  person's own memberships and nothing else.
- A call for the same company and person inside another joins its transaction, and an error in
  either undoes both. Any other nesting is refused.
- To create a company, pass its new id to `withCompany` and call `insertCompany` inside.
- A save of a record with a `version` goes through `saveVersion`, which refuses a stale one.
- `await` every query. One sent after the call has ended is refused.
- `audit_event` is written through `audit.record` in `apps/api`, last in the transaction: a trigger
  chains each entry, and the company's other changes wait there until the transaction ends.
- `countHit` is the one exception: it counts calls for the API's rate limits in `rate_limit`, which
  has no company.
- So are the four that pg-boss needs: `addJob`, `workerQueue`, `countJobs` and `openCompanyIds`. Only
  `apps/api/src/jobs` calls them. A feature calls `enqueue`.
- And `checkDatabase`, which `/health/ready` calls: it asks only whether the database and the job
  queue answer.
- And `recordDelivery` and `clearOldAddresses`: delivery reports and the clean-up of `message_log`
  reach every company's rows, through database functions that give no row back.

## Migrate

`pnpm db:migrate` applies every migration that has not run yet; a second run changes nothing.

On a new database, set all four addresses. The run creates each missing role with the password
in its address, then migrates as `app_owner`. After that, leave `DATABASE_ADMIN_URL` out. It
never changes an existing role, so change a password with `ALTER ROLE … PASSWORD`.

For a new staging or production database, `pnpm db:setup <environment>` does this with new passwords:
see `docs/runbooks/environments.md`.

On Neon:

- `DATABASE_ADMIN_URL` is the project's own `neondb_owner`. Do not create the `app_` roles in
  the Neon console: roles made there join `neon_superuser`, which can read past the policies.
- Use the direct address, not the pooled one, for both migration addresses.

## Seed

`pnpm db:seed` adds the two test companies of `docs/TESTING.md`. Who is in them, the password, what it
needs away from a laptop and how tests use them: `seed/README.md`.

## Add a migration

1. Define the table with `companyTable()` and export it from `src/schema.ts`. It brings the
   standard columns, `company_id`, `unique (company_id, id)`, row-level security and the policy.
2. `pnpm db:generate <ticket id>_<what>`, such as `pnpm db:generate R0-06_tenancy_tables`. It
   also adds `FORCE ROW LEVEL SECURITY`, which Drizzle Kit cannot. Add `--custom` for an empty
   migration to write by hand.
3. Add a `GRANT` for `app_api` or `app_auth`: neither can use a new table without one.
4. For a new company table, add rows for both companies to `test/two-companies.ts`. The
   isolation test fails until they are there.
5. Review the SQL and commit it with the `meta` files.

If the other founder's migration merges first, delete yours with its `meta` changes, rebase and
generate again. Do not just change its number: Drizzle skips a migration older than the last
one applied.

pg-boss's tables come from a migration too, because `app_api` may not create any. When an update of
pg-boss needs different tables, `src/r0-20.test.ts` fails. Generate a `--custom` migration and paste
in the SQL of pg-boss's `getMigrationPlans('pgboss', <version now>)`, without its `BEGIN` and `COMMIT`.

CI fails a migration that drops or renames a table or column, or makes a column required. When
that is the planned last step, add the `contract-migration` label, get the other founder's
approval on the latest commit, and re-run the `migration-safety` check.

## Tests

Database tests run when `DATABASE_ADMIN_URL` and the other three are set, and always in CI:

```bash
set -a; . ./.env; . ./.env.migrate; set +a; pnpm --filter @app/db test
```

They create their own database and drop it afterwards. The API's database tests
(`pnpm --filter @app/api test`) do the same with the same four addresses. Run `pnpm db:migrate`
once first, so the roles exist.
