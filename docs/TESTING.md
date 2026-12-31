# Workforce scheduling — test plan

Dec 16, 2026 · @Michael

## Gates

Nothing merges, ships or launches on a promise: each gate below is a list of checks that pass or fail, mostly run by CI.

| Gate | Must pass |
| --- | --- |
| Every pull request | Type check, lint, unit and integration tests, the suites in the next sections, migrations applied to an empty database and to a staging copy, a named test for each of the ticket's acceptance criteria, and web smoke tests on the built app in CI |
| End of each release | Full end-to-end suite on staging, the release's QA checklist passed, an exploratory session per epic, that release's performance targets met, no open Severity 1 or 2 bugs, and the release's exit gate from the scope doc |
| Before pilots (Release 2) | A restore drill from a real backup, and every suite green on staging |
| Before launch (Release 6) | Independent WCAG 2.2 AA audit, penetration test, load test at launch capacity, rollback drill, and both app stores' approval |

## Test levels

Most tests run against a real Postgres database, not a mock, because the database's security policies and constraints are part of what is being tested.

| Level | Tool | Covers | Runs |
| --- | --- | --- | --- |
| Unit | Vitest | Rules engine, eligibility, time maths, label rendering, code generation: pure logic | On every push, in seconds |
| Integration | Vitest with Postgres: Docker on laptops, a Neon branch in CI | API endpoints through NestJS to the database, row-level security, constraints, background jobs, migrations | Every pull request |
| Contract | Vitest | Every response matches its Zod schema; the generated OpenAPI document changes only where the pull request says | Every pull request |
| Components and web shell | Playwright and axe on the component catalogue, the shell with its menu, and the page states: `pnpm test:e2e`. CI also runs the shell in WebKit and Firefox | Layout at 360 px and desktop, accessibility, keyboard use, touch sizes, reduced motion, text at 200% | Every pull request |
| End to end, web | Playwright | The main journeys in a real browser | Smoke set on every pull request, on the built app in CI; full suite nightly on staging |
| End to end, mobile | Chosen in Release 5 | Sign-in, my schedule, clock-in, offline clock-in | From Release 5 |
| Vendors | Wrappers in fake mode for every level above; real sandbox calls in staging | Email, SMS, push, storage, maps, payments | Fake on every run; sandbox nightly |

The whole suite also runs with the machine's time zone set to `Pacific/Chatham`, an unusual offset with a 45-minute shift, so any code that quietly uses the server's local time fails loudly.

## Suites every release keeps

These suites guard the failures that would end a customer relationship. They are written in Release 0 and 1 and grow with every release; a new endpoint or table joins them automatically wherever possible.

| Suite | What it proves | How |
| --- | --- | --- |
| Tenant isolation | No request can read or change another company's data | For every route in the API's route list, call it as the seed security company with the care company's record ids; expect `404` every time. New routes are picked up from the route list. A route's ticket adds a care company record for it to the lists in `apps/api/src/access/suites.test.ts` |
| Policy coverage | Every company table is protected by the database | Reads the database catalogue: each table with `company_id` has `FORCE ROW LEVEL SECURITY` and its policy |
| Permission matrix | Each role can do exactly what PRD section 3 allows | One table-driven test per row of the matrix, for every role, including a manager trying another site's records (`404`, and the attempt logged) |
| No self-approval | Nobody approves, corrects or verifies their own record | Own requests, clock times, timesheets and qualification checks, each refused |
| Sensitive fields | Workers and client viewers never see what they should not | A worker's calls never return another worker's absence reasons, pay, phone or email; client portal responses contain only allow-listed fields |
| Publishing | Workers see only published shifts, and publishing is all or nothing | Publish 1,000 changes; force a failure midway and check nothing changed and nothing was sent |
| Edit conflicts and claims | Two people acting at once never both win | Two managers save the same shift: one gets `409`. Two workers claim the last open place: exactly one succeeds |
| Retries | A repeated request does its work once | Same idempotency key twice gives one record and one message; same key with a new body gives `409` |
| Labels | Renames reach everything, safely | Rename Worker to Officer and check screens, email, SMS, CSV headers and calendar titles; a label containing HTML shows as text |
| Export reconciliation | Every exported figure matches the screen (PRD NFR-INT-06) | Same filters on screen and in the export, totals compared |
| Vendor failure | Scheduling and clock-in survive an outage (PRD NFR-REL-05) | Wrappers forced to fail; core actions still work, jobs retry, admins see the banner |

## Time and daylight saving

Every case below is a fixed test with a frozen clock, using the real 2027 change dates, so the suite never depends on the day it runs.

| Case | Example | Expected |
| --- | --- | --- |
| Spring forward overnight | Dublin site, shift Saturday 27 March 2027 22:00 to Sunday 28 March 06:00 | 7 hours, everywhere hours are shown or totalled |
| Fall back overnight | Dublin site, Saturday 30 October 2027 22:00 to Sunday 31 October 06:00 | 9 hours |
| A time that does not exist | Start at 01:30 on 28 March 2027 in Dublin or London | Refused with a clear message |
| A time that happens twice | Start at 01:30 on 31 October 2027 in Dublin or London | The form asks which 01:30 is meant |
| United States changes | New York site across 14 March and 7 November 2027 | 7 and 9 hours, as in Europe |
| Crossing midnight | 22:00 to 06:00 on an ordinary night | Belongs to its start date in every view, total and export |
| Sites in different zones | A Dublin manager opens a New York site's week | Times shown in New York time with its abbreviation |
| Week boundaries | Company week starting Sunday against Monday | Weekly hours and working-time totals use the company's week |
| Clash across sites | One worker given overlapping shifts at two sites | Refused, whichever site's grid is open |
| Expiry at the day boundary | A licence expiring 31 March 2027, shift 30 March 22:00 to 31 March 06:00 | Allowed, because it ends on the expiry date in the site's time zone, not after it. The same shift a night later is refused |

## Test data

One seed script builds two fictional companies, one per launch segment, with real-sounding people and places rather than codes like "U1", so a failing test or a QA step reads as a story anyone can follow. Tests, QA checklists and demos all use the same seed.

|  | Harbour Guard Security | Meadowbrook Care |
| --- | --- | --- |
| Country and zone | Ireland, Europe/Dublin | United Kingdom, Europe/London |
| Clients | On: Docklands Retail Park, Westpoint Office Campus | Off: every site sits under the company |
| Sites | Docklands Main Gate; Westpoint Reception; Westpoint Car Park | Meadowbrook House; Riverside Lodge |
| Positions | Door Supervisor, Static Guard, Control Room Operator | Registered Nurse, Care Assistant, Night Care Assistant |
| Qualifications | On. PSA licence Required | On. Nursing registration Required; Manual handling Record only |
| Owner and admin | Niamh Kelly (owner), Declan Walsh (admin) | Margaret Hughes (owner) |
| Managers | Aoife Byrne (Docklands), Tomasz Nowak (Westpoint) | Grace Adeyemi (Meadowbrook House) |
| Client viewer | Helen Doyle, Docklands Retail Park | None |
| Workers | 14 officers, including Sean Murphy (licence expired), Priya Sharma (renewal waiting for a check), Liam O'Connor (works at both clients) | 10 staff, including Joseph Mensah (nurse) and Fatima Begum (care assistant who also covers nights) |

Chidi Okafor works for both companies: two profiles, one login. He is one of the 14 officers and one of the 10 staff. Tests use him to prove each company sees only its own profile.

The seed also builds four weeks of shifts around a fixed date, including night shifts across the 2027 clock changes, published and draft. Extra people and sites for load tests come from a separate generator scaled to PRD NFR-PERF-08 (5,000 workers, 500 sites).

## From acceptance criteria to tests

Every acceptance criterion is a test before it is code, and CI can show which criteria have none.

1. Each ticket numbers its acceptance criteria: `SCH-03.AC1`, `SCH-03.AC2`. The PRD's edge cases for that feature are copied in as criteria too.
2. The agent writes the failing test first, named with the criterion: `it('SCH-03.AC2 refuses a save from a stale version', …)`. This matches the test-first approach in Superpowers, if you use it.
3. CI lists the ticket's criteria against test names and blocks the pull request if any criterion has no test.
4. A bug fix comes with a test that failed before the fix and passes after it, named with the bug's ticket ID.
5. Tests describe behaviour a manager or worker would recognise, not internal function names, so the test list reads as a description of the product.

## Manual QA, pilots and bugs

Automated tests prove the rules; people still need to try the product the way a manager on a Friday afternoon would.

- **QA checklist per release.** An Excel workbook with these columns: Check ID (the acceptance criterion ID, such as SCH-03.AC2), Area, Steps, Expected result, Result (Pass, Fail or Blocked), Tested by, Date, and Notes or bug link. One row per check, built from the release's acceptance criteria and main journeys and written with the seed people's names. The founder who did not build a feature runs its checks on staging.
- **Exploratory session.** One hour per epic at the end of each release, trying to break it; findings become tickets.
- **Pilot acceptance.** Each pilot customer gets a short script of their own real tasks, such as building next week's rota, publishing it and covering a sick call, plus a way to send feedback from inside the product.

| Severity | Meaning | Response |
| --- | --- | --- |
| 1 | Data seen by the wrong company or person, data lost, wrong hours sent to payroll, or clock-in down | Fix now; a hotfix outside the release cycle |
| 2 | A main feature broken with no workaround | Fixed before the release ships |
| 3 | Broken, but a workaround exists | Planned into a coming release |
| 4 | Cosmetic or wording | When convenient |

Any open Severity 1 or 2 bug blocks a release.

## Performance, accessibility, security, backups and vendors

Each target below comes from PRD section 18 and is checked when the feature it measures exists, not only before launch.

| Area | Check | When |
| --- | --- | --- |
| Speed | Scripted load against staging with the scaled seed: week view under 2 seconds and other reads under 300 milliseconds at the 95th percentile (NFR-PERF-01, NFR-PERF-04) | End of Release 1, then every release |
| Publishing | 1,000 changes publish in under 10 seconds (NFR-PERF-03) | End of Release 1 |
| Clock-in | Under 500 milliseconds at the 95th percentile, and 200 clock events a second at shift change (NFR-PERF-02, NFR-PERF-09) | Release 3, and at launch capacity before Release 6 |
| Cover and reports | First cover wave within 60 seconds; a month's coverage report across 100 sites under 5 seconds (NFR-PERF-05, NFR-PERF-06) | Release 4 |
| App start | Cold start under 3 seconds on a three-year-old mid-range phone (NFR-PERF-07) | Release 5 |
| Accessibility | Automated accessibility checks on every page in Playwright; a keyboard-only run of every drag action's alternative; independent WCAG 2.2 AA audit | Every release; audit before launch |
| Security | Dependency and secret scanning on every pull request; a review of each release's new endpoints against PRD section 21's abuse cases; penetration test | Every pull request and release; test before launch |
| Backups | Restore into a Neon branch twice, once from Neon's point-in-time restore and once from the nightly R2 dump, and run the export reconciliation against each (NFR-REL-03) | Before pilots, then every quarter |
| Rollback | Deploy the previous version against the current schema on staging, within 15 minutes (NFR-REL-06) | Every release |
| Vendors | Sandbox calls to Resend, Brevo, Expo push and Stripe in test mode | Nightly on staging |

The load-testing tool is chosen in Release 1; k6 is a common free option.
