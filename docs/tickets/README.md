# Tickets

One file per ticket, `<ID>.md`, in the format in CLAUDE.md. Start a chat with "Work on ticket R0-05"; the agent reads the ticket, checks **Blocked by**, and follows CLAUDE.md.

## Release 0: Foundation

30 tickets across the 9 epics in docs/SCOPE.md. Release 0 ships no product features; it builds what every feature stands on. It is done when every exit check in docs/SCOPE.md passes on staging, the Release 0 checklist is ticked, and both founders have each shipped a reviewed change to the web app.

| Ticket | Title | Epic | Lane | Size | Blocked by |
| --- | --- | --- | --- | --- | --- |
| [R0-01](R0-01.md) | Monorepo skeleton | 0.1 | A | M | none |
| [R0-02](R0-02.md) | CI gates on every pull request | 0.1 | B | M | R0-01 |
| [R0-03](R0-03.md) | Staging environment | 0.1 | B | M | R0-01, R0-02, Railway and Neon accounts |
| [R0-04](R0-04.md) | Ticket and pull request templates | 0.1 | B | S | R0-01 |
| [R0-05](R0-05.md) | Database package, roles and migration tooling | 0.2 | A | M | R0-01, R0-02 |
| [R0-06](R0-06.md) | Tenancy tables: company, company counter, membership | 0.2 | A | M | R0-05 |
| [R0-07](R0-07.md) | Company context for requests and jobs | 0.2 | A | M | R0-06 |
| [R0-08](R0-08.md) | Seed data: Harbour Guard Security and Meadowbrook Care | 0.2 | A | S | R0-06, R0-09 |
| [R0-09](R0-09.md) | Sign-in: accounts, email verification, password reset, sessions | 0.3 | B | L | R0-05, R0-13, R0-21 |
| [R0-10](R0-10.md) | Sign-in codes by email (MSG-03) | 0.3 | B | M | R0-09, R0-21, R0-22 |
| [R0-11](R0-11.md) | Emailed code on a new device | 0.3 | B | M | R0-06, R0-09, R0-10 |
| [R0-12](R0-12.md) | Web sign-in screens | 0.3 | B | M | R0-08, R0-09, R0-10, R0-11, R0-15, R0-18, R0-29, designer's screens |
| [R0-13](R0-13.md) | API skeleton: errors, validation, logging, rate limits, headers | 0.4 | A | L | R0-01 |
| [R0-14](R0-14.md) | Contracts package and generated OpenAPI | 0.4 | A | M | R0-13 |
| [R0-15](R0-15.md) | Company header, permission guard and isolation suites | 0.4 | A | L | R0-07, R0-08, R0-09, R0-11, R0-14 |
| [R0-16](R0-16.md) | Safe writes: idempotency keys and version conflicts | 0.4 | A | M | R0-15, R0-20 |
| [R0-17](R0-17.md) | Design tokens and core components | 0.5 | B | L | R0-01, designer's token files |
| [R0-18](R0-18.md) | Web app shell, resource files and page states | 0.5 | B | M | R0-17 |
| [R0-19](R0-19.md) | Audit log: append-only, chained, written on every change | 0.6 | B | M | R0-07, R0-13, R0-20 |
| [R0-20](R0-20.md) | Background jobs with pg-boss | 0.6 | B | M | R0-05, R0-07 |
| [R0-21](R0-21.md) | Vendor wrappers: base, email (Resend) and SMS (Brevo) | 0.6 | B | M | R0-06, R0-20 |
| [R0-22](R0-22.md) | Notification pipeline and template renderer | 0.6 | B | L | R0-20, R0-21, R0-23, R0-24 |
| [R0-23](R0-23.md) | Label engine | 0.7 | A | M | R0-06 |
| [R0-24](R0-24.md) | Time zone and duration utilities | 0.7 | A | M | R0-01 |
| [R0-25](R0-25.md) | Error tracking, metrics and alerts | 0.8 | A | M | R0-03, R0-13, R0-18, R0-20, PostHog project |
| [R0-26](R0-26.md) | Backups and a tested restore | 0.8 | A | M | R0-03, R0-20, R0-21, R2 bucket |
| [R0-27](R0-27.md) | Uptime monitor, status page and secrets runbook | 0.8 | A | S | R0-03, R0-25, monitor tool picked |
| [R0-28](R0-28.md) | Product analytics and feature flags | 0.9 | B | S | R0-13, R0-18, PostHog project |
| [R0-29](R0-29.md) | App shell and menu, as decision 88 draws them | 0.5 | B | M | R0-17, R0-18 |
| [R0-30](R0-30.md) | Seed staging with a private password | 0.2 | A | S | R0-08 |

Lane A has 15 tickets and Lane B 15. Epics keep the lanes docs/SCOPE.md gives them; epic 0.1 is "Both", so its tickets are split, with R0-03 in Lane B so Lane B has work while Lane A lays the database.

## Build order

Each step can start once every ticket in the steps before it that it depends on is merged. Tickets in the same step can be built at the same time.

| Step | Lane A | Lane B |
| --- | --- | --- |
| 1 | R0-01 | Release 0 checklist: accounts, PostHog, domain; work with the designer on tokens |
| 2 | R0-13, R0-24 | R0-02, R0-04, R0-17 |
| 3 | R0-05, R0-14 | R0-03, R0-18 |
| 4 | R0-06 | R0-28 |
| 5 | R0-07, R0-23 | (review Lane A; start R0-20 against R0-07's merged contract) |
| 6 | review Lane B | R0-20 |
| 7 | R0-25 | R0-19, R0-21 |
| 8 | R0-26, R0-27 | R0-09, R0-22 |
| 9 | R0-08 | R0-10, R0-29 |
| 10 | R0-30, review Lane B | R0-11 |
| 11 | R0-15 | R0-12 |
| 12 | R0-16 | (review Lane A) |

The longest chain is R0-01, R0-02, R0-05, R0-06, R0-07, R0-20, R0-21, R0-09, R0-10, R0-11, R0-15, R0-16: sign-in needs email, email needs jobs, and jobs need the company context. Merging contracts early (next section) is how both lanes avoid waiting on it.

## Contracts to merge first

These tickets publish an interface the other lane builds against (CLAUDE.md rule 3). Merge the signature, types or migration as its own small pull request before the implementation. Name its branch `contract-<short-name>`, without the ticket ID: CI demands a test for every criterion of a ticket named in the branch, and a contract has nothing to test yet. The ID goes in the commit and the pull request title.

| Ticket | Contract | Used by |
| --- | --- | --- |
| R0-07 | `withCompany`, `withPerson` | R0-15, R0-19, R0-20 |
| R0-15 | Permission catalogue and `@Requires` | Every endpoint |
| R0-19 | `audit.record(tx, …)` and the `audit_event` migration | Every write |
| R0-20 | `defineJob`, `enqueue` | R0-16, R0-19, R0-21, R0-22, R0-26 |
| R0-21 | `sendEmail`, `sendSms` and the `message_log` migration | R0-09, R0-10, R0-22, R0-26 |
| R0-09 | The sign-in tables, `security_event` and the sign-in calls' schemas | R0-08, R0-10, R0-11, R0-12, R0-15 |
| R0-22 | `notify(…)` and the `notification` migration | R0-10, every Release 1 message |

## Exit checks and the tickets that close them

| Epic | Exit check in docs/SCOPE.md | Closed by |
| --- | --- | --- |
| 0.1 | Lint, type check, unit tests and the Pacific/Chatham pass on every pull request; merging needs a passing run; main deploys to staging on its own | R0-02, R0-03, branch protection (checklist) |
| 0.2 | Migrations build an empty database in CI; a test fails a company table without forced row-level security; no API call can reach another company's data | R0-05, R0-07, R0-15 |
| 0.3 | Sign up, verify email, sign in with a password and an emailed code on a new device, then the password alone on a remembered one, reset password, sign out; sign-in rate limited | R0-09, R0-10, R0-11, R0-12 |
| 0.4 | Every endpoint takes its input schema from packages/contracts; endpoints deny by default | R0-14, R0-15 |
| 0.5 | App shell and every component work at 360 px and on desktop with no serious accessibility issues | R0-17, R0-18, R0-29 |
| 0.6 | A write with no audit entry fails a test; a job runs, retries and fails; a test message arrives by email from the product domain | R0-19, R0-20, R0-22 |
| 0.7 | Labels in all three forms; time zone tests across daylight saving and in Pacific/Chatham | R0-23, R0-24 |
| 0.8 | Backup restored and timed; staging error alerts both founders; CI fails on a committed secret; status page live | R0-25, R0-26, R0-27 |
| 0.9 | Each success-metric event reaches PostHog with no personal data | R0-28 |
| Team | Both builders have each shipped a reviewed change to the web app | R0-12 or R0-18 (Lane B), and one web change from Lane A, such as the R0-25 web error reporting |

## Decisions needed before the ticket starts

Each is written in its ticket under **Decisions needed**, with a proposal. Both founders confirm in the ticket's pull request, or before it starts where marked.

| Ticket | Decision | When |
| --- | --- | --- |
| R0-05 | Postgres major version on Neon | In the pull request |
| R0-09 | Server sessions instead of NFR-SEC-04's 15-minute tokens; PRD updated to match | Decided 25 December 2026 (PRD D47) |
| R0-09 | Breached-password check as an outside call through a wrapper | Built through the wrapper in R0-09's pull request |
| R0-09 | Wording of the sign-up, reset and "already registered" emails, added to NOTIFICATIONS.md | Decided 25 December 2026 (MSG-61 to MSG-63) |
| R0-09 | Where security events are kept, and for how long | Decided 25 December 2026 (PRD D46) |
| R0-11 | The company setting "require the second step for everyone" is left out | Decided 29 December 2026 |
| R0-29 | Who builds the account button and its menu | Decided 25 December 2026: R0-12 (Lane A founder) |
| R0-15 | Who puts analytics and feature flags in the signed-in web pages | Decided 31 December 2026: R0-12 (Lane A founder) |
| R0-12 | How the web app and the API share a sign-in | Decided 31 December 2026: the web app passes the calls on to the API (Lane A founder) |
| R0-12 | Which company opens for someone in two | Decided 31 December 2026: the first in their list, until the switcher (Lane A founder) |
| R0-14 | OpenAPI generator | In the pull request |
| R0-16 | New `idempotency_key` table. Its company is never null: sign-up works out the new company's id from the person and the key | Decided 1 January 2027 by the Lane A founder; the other's yes is needed in the pull request |
| R0-19 | `prev_hash` and `hash` columns on `audit_event`, and `sensitive_fields` for AC8. Both agreed | In the contract's pull request |
| R0-20 | Who creates pg-boss's tables; how a job lists every open company; the worker on staging and when to pay for Neon | In the pull request |
| R0-21 | Nullable company on `message_log` for emailed sign-in codes; Brevo instead of Plivo for SMS; SMS limits and sender name | In the contract's pull request |
| R0-23 | Preset plural and clock-out labels | In the pull request |
| R0-24 | Date-time library | In the pull request |
| R0-26 | The role `pg_dump` signs in as; staging's worker at night; production's Neon plan; a second copy of the encryption key | Before the live checks. Production's plan: when production is created |
| R0-30 | The inbox for the seed people's emails on staging, and where the private password is kept | Before staging is seeded |

## Release 1: Run a rota

Its tickets are written as the release comes closer. So far:

| Ticket | Title | Epic | Lane | Size | Blocked by |
| --- | --- | --- | --- | --- | --- |
| [R1-01](R1-01.md) | The week as a list below 768 px | 1.6 | A | M | R1-02, R1-10, designer's drawing |
| [R1-02](R1-02.md) | Schedule grid: week, month and hours | 1.6 | A | L | R0-15, R0-23, R0-24, R0-29, R1-03, R1-06 |
| [R1-03](R1-03.md) | Sites and positions | 1.3 | A | L | R0-08, R0-15, R0-16, R0-19, R0-23, R0-24, R0-29, R1-10 for its screens |
| [R1-04](R1-04.md) | Clients, for companies that staff other businesses' sites | 1.3 | A | S | R1-03, the settings endpoint (epic 1.2, no ticket yet) |
| [R1-05](R1-05.md) | Changing a site that already has shifts | 1.3 | A | S | R1-02, R1-03 |
| [R1-06](R1-06.md) | People and their worker profiles | 1.4 | A | L | R1-03, R1-10 for its screens |
| [R1-07](R1-07.md) | Invites | 1.4 | A | L | R1-06, R0-09, R0-10, R0-11, R0-12, R0-16, R0-21, R0-22 |
| [R1-08](R1-08.md) | Import people from a CSV file | 1.4 | A | M | R1-06, designer's screens |
| [R1-09](R1-09.md) | Deactivate a person | 1.4 | A | S | R1-02, R1-06, R1-07 |
| [R1-10](R1-10.md) | The managers' phone frame and the tab bar | 1.10 | B | M | R0-12, R0-23, R0-29 |
| [R1-13](R1-13.md) | A company can ask for a code at every sign-in | 1.1 | B | S | R0-11, R0-12, R0-15, R0-19, the settings endpoint (epic 1.2, no ticket yet) |

Lane A's order is R1-03, R1-06, then R1-02 with R1-07 and R1-08 alongside it. R1-01, R1-04, R1-05 and R1-09 follow. Lane B builds R1-10 first, because the screens of R1-03 and R1-06 need it.

## Not in Release 0

Things a reader might expect here, and where they are instead: company sign-up and the setup checklist (Release 1 and 6), Google and Microsoft sign-in (ACC-01, Release 1), the audit log screen and session revoke (Release 1, epic 1.11), sites, positions and every other business table (Release 1), push and the mobile apps (Release 5), a preview environment for each pull request (Release 1), the production environment (before the first pilot).
