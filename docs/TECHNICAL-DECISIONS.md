# Workforce scheduling — technical decisions

Dec 13, 2026 · @Michael

## Purpose

The product is built in TypeScript end to end, on low-cost managed services hosted in the EU, by two founders each working with their own Claude Code agent in one shared repository. This doc records which tools we use and the rules every change follows, so both agents build the same way.

A choice here changes only when both founders agree. The change is made in this doc first, then in CLAUDE.md, then in code.

The rules below are repeated in CLAUDE.md at the root of the repository, which both agents read before every task.

## Stack

| Area | Tool | Why |
| --- | --- | --- |
| Language | TypeScript | One language across web, mobile and API; shared types catch contract breaks at build time |
| Code layout | One repository: pnpm workspaces and Turborepo | Web, mobile, API and shared packages change together in one pull request |
| Web app | Next.js (React) | Widely used; Claude Code writes it well |
| Mobile apps | React Native with Expo | One codebase for iOS and Android; offline storage and push built in |
| Backend API | NestJS on Node | Fixed module structure keeps two agents' code consistent; serves web and mobile alike |
| Shared types and validation | Zod | One schema checks data at every boundary, and generates the shared types and the OpenAPI document (`z.toJSONSchema`, no separate generator) |
| Database | PostgreSQL on Neon, EU region | Free to start, pay per use after; moving plans is a billing change, not a migration |
| Tenant isolation | Postgres row-level security | Each company's rows are kept apart by the database, not only by code |
| Database access | Drizzle ORM | Typed queries and migrations in TypeScript |
| Background jobs | pg-boss | Reminders, expiry alerts, imports and cover waves run on the same Postgres, no Redis |
| Sign-in | Better Auth | Open source, runs in our API; passwords, with an emailed code on a new device (PRD D34), no authenticator app (PRD D35), SSO later; users stay in our database |
| Email | Resend | Free while building; paid plan from the first pilot |
| SMS | Brevo | Cheaper than Twilio in the UK and Ireland, with no monthly minimum found; behind one wrapper. Replaced Plivo on 23 December 2026: Plivo's site now asks for at least $1,000 a month for UK SMS (R0-21) |
| Push | Expo push | Free; sends through Apple's and Google's services |
| File storage | Cloudflare R2 | Licence and qualification documents; S3-compatible |
| Maps | Mapbox, subject to an address test: see Maps provider, below | Site pins and radius, from Release 3 (PRD D42); the free allowance should cover admin use, and permanent lookups cost $5 per 1,000 |
| Calendar sync | Google Calendar API and Microsoft Graph | Worker calendars |
| Payments | Stripe Billing and Stripe Tax | Per-seat subscriptions and VAT, from Release 6 |
| Analytics, feature flags, error tracking | PostHog, EU cloud | One free vendor for all three |
| Alerts to the founders | Slack (free plan) and email, both sent by PostHog | PostHog posts to Slack itself, so there is nothing to build. Only for our own alerts, never for customers (R0-25) |
| Uptime monitor and status page | HetrixTools, free plan | Checks every minute from outside our hosting, posts updates to customers, and allows our own domain. Nothing to build. Someone has to log in every 90 days (R0-27) |
| Hosting | Railway, EU region, API and web app in Docker. Scheduled jobs run in pg-boss, never the host's cron, and every setting lives in environment variables, so a move to Render or AWS stays about a day's work | Cheap and simple; Docker keeps a later move to AWS short |
| Code and CI | GitHub and GitHub Actions | Pull requests, reviews and checks |
| Web styling and components | Tailwind CSS with only the designer's tokens in its theme; Base UI and Sonner under our own components in `packages/ui` (R0-17) | One look from one set of values; keyboard and screen-reader behaviour comes tested |
| Testing | Vitest and Playwright | Unit and integration tests; end-to-end tests on the web app |
| Domain and DNS | Cloudflare |  |

## Maps provider

**Mapbox, subject to the test below.** Decided 24 December 2026. The reasons were checked on 23 December 2026 against each provider's own pages. This is a reading of the terms, not legal advice.

**Do Google's storage rules allow our pins? Not clearly.** We keep a site's coordinates for as long as the site exists, and the whole company uses them.

- **Coordinates from an address lookup: no.** They must be deleted after 30 days. The one lasting exception needs the data kept apart for the single user it belongs to and never used across users ([service terms](https://cloud.google.com/maps-platform/terms/maps-service-terms) 6.3; [EEA terms](https://cloud.google.com/terms/maps-platform/eea/maps-service-terms) 6.2). A site is shared by everyone in the company.
- **A pin an admin places by hand on a Google map: the terms don't say.** They forbid making content based on Google's maps ([agreement](https://cloud.google.com/maps-platform/terms), No Creating Content), and give no exception for a placed pin. Using Google would need its written answer first.

**Mapbox allows lookups to be stored for good** when they are asked for as permanent ([geocoding](https://docs.mapbox.com/api/search/geocoding/)), at $5 per 1,000 with no free allowance ([pricing](https://www.mapbox.com/pricing)).

| | Mapbox | Google Maps |
| --- | --- | --- |
| Web map loads, free each month | 50,000 | 10,000 |
| Maps in the mobile apps | 25,000 monthly users free | Free |
| Time zone lookup | None found | Yes |

**Before epic 3.3 starts:**

- **Test about 20 real Irish and UK addresses,** some by Eircode or postcode alone. Neither provider's pages confirm that Eircodes work. Proposed pass mark: 18 of 20 land within 150 metres, the default radius. An admin can move any pin by hand, so a near miss costs seconds.
- **Read Mapbox's product terms,** a PDF that wasn't read for this check, for limits on storing lookups or on the map they are shown with.

If either fails, this choice opens again. Google then needs its written answer on stored pins first.

## How the web app and the API share a sign-in

**The web app passes every `/v1` call from the browser on to the API.** The browser talks to the web app's address only, so the session cookie belongs to that address. Decided 31 December 2026 by the Lane A founder; R0-12 builds it.

- **Why:** a cookie goes only to the address that set it. The web server needs it to know the person and company. Staging's web app and API are also on two addresses that browsers treat as different sites, so nobody would stay signed in there.
- **Not chosen:** the web app and the API each on their own address under the product's domain, which leaves the web server without the cookie; or one cookie for that whole domain, which sends everyone's session to every address on it.
- **Cost:** each call takes one more step, and the web app must tell the API the caller's real address, which rate limits and the security log need.

The API still makes every access check itself, and the phone apps (Release 5) call it directly. What to watch while building is in `docs/tickets/R0-12.md`, under Decided.

## Rules every change follows

1. **Vendors behind wrappers.** Email, SMS, push, maps, payments and file storage are each called from one module in the API (`sendEmail`, `sendSms`, `sendPush` and so on). No feature imports a vendor's library. Each wrapper holds the cost limits, logging, retries and a fake mode for tests.
2. **Every customer row is tenant-scoped.** Every table holding customer data has `company_id`, and a row-level security policy that limits reads and writes to the signed-in user's company. No exceptions, including background jobs.
3. **Contracts before code.** An API endpoint, a shared type or a database table another lane depends on is merged first as a contract: schema and types only. The other lane builds against it the same day. A change to a merged contract is also its own small pull request, and updates every ticket it affects.
4. **One ticket, one branch, one pull request.** Branch and commit names carry the ticket ID. The exception is a contract merged first, whose branch leaves the ID out (`docs/tickets/README.md`, Contracts to merge first). Nothing outside the ticket's scope is built; anything found along the way becomes a new ticket.
5. **Blocked means stop.** If a ticket needs something that does not exist yet, the agent stops and says so. It does not build the missing piece itself.
6. **CI decides what can merge, a founder decides when.** Every change goes through a pull request and merges only when CI passes: types, lint, tests and migrations. The other founder's approval is not needed (PRD D45).
7. **Time is stored in UTC.** Shifts are shown in the site's time zone. Daylight saving changes are covered by tests.
8. **Every change to a record is audited.** Writes go through the audit log (SEC-01); nothing approves its own change (SEC-02).
9. **Words come from labels and resource files.** No user-facing string is typed into a screen; labels follow the company's settings.
10. **Unfinished work hides behind a feature flag.** Main is always deployable.

## Repository and environments

```
apps/
  web/        Next.js web app
  mobile/     Expo app (from Release 5)
  api/        NestJS API and background jobs
packages/
  contracts/  Zod schemas and shared types: the API contract
  db/         Drizzle schema, migrations, row-level security policies
  vendors/    one wrapper per vendor
  ui/         shared design tokens and components
docs/
  PRD.md                  product requirements
  FEATURE-LIST.md         every feature and its ID
  SCOPE.md                scope and release plan
  TECHNICAL-DECISIONS.md  this doc
  SCHEMA.md               database schema design
  API-CONVENTIONS.md      API conventions
  TESTING.md              test plan
  NOTIFICATIONS.md        notification spec
  tickets/                one markdown file per ticket
CLAUDE.md
```

| Environment | Purpose | Data |
| --- | --- | --- |
| Local | Each founder's machine | Seed data; vendors in fake mode |
| Preview | One per pull request, from Release 1 | Seed data; a Neon branch per pull request |
| Staging | Main branch, always deployed | Seed data; real vendors in test mode |
| Production | Pilots and customers | Real data; two API instances in one EU region; Neon point-in-time restore plus a nightly encrypted dump to R2 kept 35 days, restore tested every quarter |

Secrets live in the hosting platform's settings, never in the repository. The one that lives elsewhere is the address migrations use (`DATABASE_MIGRATE_URL`): the API must never have it, so it is a GitHub Actions secret that only the migrate job reads. One secret also has a second copy: the key that encrypts the backups is in the founders' password manager too, because without it no backup can be read (R0-26).

## Database migrations

Every schema change is a reviewed SQL migration that the code already running in production can still work with, because the database changes before the new code goes live and two people change it in parallel.

1. **Generated, committed, reviewed.** Drizzle Kit generates each migration from `packages/db`; the SQL is committed and reviewed in the pull request like any code. A merged migration is never edited: mistakes are fixed by a new one.
2. **One per pull request.** Named `<number>_<ticket id>_<what>.sql`. If both founders' branches add one, whoever merges second rebases and regenerates the number.
3. **Expand, then contract.** A change the running code would trip over is split across releases:
   1. Add new tables, nullable columns, columns with a default and indexes. Safe at any time.
   2. Move data with a background job, while the code writes to both old and new for one release.
   3. Remove or rename the old column in a later release, once no running code reads it.

   A column is never renamed, dropped or made required in the same pull request that stops using it.
4. **Tenant tables arrive complete.** A new company table ships in one migration with `company_id`, its composite foreign keys, `ENABLE` and `FORCE ROW LEVEL SECURITY` and its policy. CI fails any table without them.
5. **Big tables.** Indexes on large tables are built `CONCURRENTLY`, in a migration of their own. Backfills run as batched jobs, never inside a migration.
6. **Tested twice.** CI applies every migration to an empty database and to a Neon branch copied from staging. From Release 1, each pull request's preview environment runs on its own branch.
7. **Deploy order.** Migrate first, then deploy code: CI migrates, and the host deploys only once CI has passed. A failed migration stops the deploy and the old code keeps running on the unchanged schema.
8. **Forward only.** There are no down migrations. A bad change is fixed by a new migration; lost data comes back from the tested backup.
9. **CI only.** Production migrations run from CI, never from a laptop.

## Running costs

Building (Releases 0 to 2) costs about $5 to $10 a month, mostly hosting, while staging's job worker is off except for tests. Once staging needs jobs all day, such as for sign-in emails, add about $19 a month for Neon and a little for the worker on Railway: the worker's polling keeps the database awake, about 183 CU-hours a month at 0.25 CU. The founders decide when (R0-20). Pilots cost roughly $40 to $80 a month plus SMS. Fixed costs are the Apple developer account (about $99 a year) and Google Play (about $25 once), both unverified.

| Item | Free allowance | When we start paying |
| --- | --- | --- |
| Neon | 100 CU-hours and 1 GB per project a month | Past the allowance: pay per use, no monthly minimum |
| Railway | Railway Hobby includes $5 of usage | From the first deploy |
| PostHog | 1M events, 1M flag requests, 100K exceptions a month | Unlikely before launch |
| Expo | 30 builds a month | If we need faster or more builds |
| Resend | 3,000 emails a month, 100 a day | First pilot: about $20 a month |
| Brevo | None for SMS | Per message, from credits bought in advance: about $0.04 in the UK, about $0.06 in Ireland. Its terms say credits last 12 months |
| Cloudflare R2 | 10 GB stored, 1M writes and 10M reads a month; downloads and deletes are always free | Past 10 GB: $0.0185 per GB a month. 36 backups are kept. Staging's, about 0.1 MB each, cost nothing |
| HetrixTools | 15 monitors, checked every minute | Not expected. Paid plans start at $9.95 a month |
| Stripe | No monthly fee | A share of each payment, from Release 6 |

**What the nightly backup costs in production** is almost nothing. The same copy made every hour would not be: each one reads the whole database again, so most of the price is for moving data. An estimate, with the dump compressed to a quarter:

| Data in the database | Nightly, a month | Hourly, a month |
| --- | --- | --- |
| 0.1 GB | about $0 | about $1 |
| 1 GB | about $0.40 | about $29 |
| 10 GB | about $5 | about $700 |

It counts Neon's price for data sent past 500 GB a month ($0.09 per GB), Railway's for sending to R2 ($0.05 per GB), and R2's storage. So the backup stays nightly (PRD D48).

SMS is the cost that grows with every worker. The PRD's notification rules keep it down: no SMS sign-in codes (D34), push and email first, and an SMS allowance in each plan.

SOC 2 tooling and audits are not bought until a customer asks for them. Until then we write the policies, run access reviews and keep evidence ourselves.

Prices checked on 13 December 2026: [Neon](https://neon.com/faqs/free-plan-limits-and-quotas), [PostHog](https://posthog.com/pricing), [Expo](https://expo.dev/pricing), [Resend](https://resend.com/pricing), [Railway](https://blog.railway.com/p/best-cloud-hosting-platforms-2026). SMS prices checked on 23 December 2026: [Brevo](https://www.brevo.com/features/sms-marketing/), [Brevo's terms](https://www.brevo.com/legal/termsofuse/), [Twilio UK](https://www.twilio.com/en-us/sms/pricing/gb), [Twilio Ireland](https://www.twilio.com/en-us/sms/pricing/ie), [Plivo's minimum](https://www.plivo.com/docs/messaging/sms-availability). Cloudflare R2 checked on 1 January 2027, the day its storage price rose from $0.015: [its pricing](https://developers.cloudflare.com/r2/pricing/). Data sent, the same day: [Neon](https://neon.com/docs/introduction/network-transfer), [Railway](https://docs.railway.com/reference/pricing/plans). HetrixTools checked on 31 December 2026: [its plans](https://hetrixtools.com/pricing/uptime-monitor/).

## When to revisit a choice

Postgres and Better Auth are expected to stay for the life of the product. The others are swapped by rewriting one wrapper or moving one deployment.

| Choice | Revisit when |
| --- | --- |
| Railway | A customer contract or security review requires AWS or more than one availability zone, monthly uptime falls below 99.9%, hosting costs pass what AWS would cost, or the monthly Railway bill passes Render's flat price for the same services |
| Neon | A customer requires the database in their own cloud account |
| Brevo | It does not allow a product like ours to send for its customers, delivery or support is poor in the pilots, or SMS spend becomes significant. Twilio is the next choice |
| PostHog error tracking | We need deeper debugging than it gives; then add Sentry |
| Resend | Email costs rise past alternatives such as Amazon SES |
