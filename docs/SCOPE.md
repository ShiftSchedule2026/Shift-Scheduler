# Workforce scheduling — scope and release plan

Dec 11, 2026 · @Michael

Version 1.0 is the 133 features the PRD places in the MVP plus 9 for switching from other tools and 1 for identity at clock-in, 143 in all, delivered in seven releases, web app first and native apps before launch. It is built first for security contractors and residential care providers. Each release is finished, tested and usable before the next one starts.

## Principle: depth before breadth

A product sold to companies is judged on whether what it does can be trusted, not on how much it does on day one. So nothing in version 1.0 is cut from the PRD's MVP. The scope sets the order, and holds every release to the full quality bar.

- A release contains whole features only. Until Release 5, a whole feature works in the web app on desktop and in a phone's browser; from Release 5, on iOS and Android too.
- Real companies use every release from Release 1 onwards. Their use is the test that the release is done.
- Security, tenant isolation, audit logging and labels are built in Release 0, because they cannot be added safely later.
- Money is charged only at Release 6. Pilots before that are free and run under a signed pilot agreement and data processing agreement.

## Target market: security and residential care

Version 1.0 is built for, piloted with and sold first to two kinds of company: private security contractors, and residential care providers such as care homes and supported living services. Every pilot comes from these two. Companies in other industries can still sign up, but nothing is tuned for them until after 1.0.

|  | Security contractors | Residential care providers |
| --- | --- | --- |
| Buyer | Operations director or contracts manager | Registered manager or operations director |
| Daily problem | A post left uncovered on a client's site | A shift left short, then filled late by costly agency staff |
| Must work from day one | Licence check on every assignment, client sites, posts covered day and night | Training and check expiry, day and night shifts, minimum staff on every shift |
| PRD features that fit best | Client layer, client portal, location check, coverage by time window | Qualifications, cover finding, working-time rules, coverage by time window |

What this changes in the scope:

- **Licence and qualification checks move from Release 3 to Release 1 (SET-09).** In the UK, an employer who pays someone to do security work without the right SIA licence can be fined or jailed ([GOV.UK](https://www.gov.uk/check-a-private-security-licence)). In Ireland, door supervisors and static security guards must hold a PSA licence ([Oireachtas](https://www.oireachtas.ie/ga/debates/question/2011-10-18/360/)). A security pilot cannot use a rota that lets an unlicensed officer be scheduled. Admins set each qualification type to Required or Record only, and the Security preset sets the licence to Required.
- **The client layer moves from Release 4 to Release 1 (SET-03).** Security contractors staff their clients' sites, so sites belong to clients from the first rota. Contracts and the client portal stay in Release 4.
- **The Security and Care presets are set up for pilots in Release 1.** The preset choice at sign-up, with all seven presets, still ships in Release 6 (ACC-10).
- **Home care is out of scope.** Domiciliary care runs visits to people's homes, with travel time and routes between them. That is a different product from shift scheduling, and pilots must not pull the scope towards it.

## Release plan

Seven releases take the product from foundation to paying customers: 143 features in all.

```mermaid
flowchart LR
  R0["Release 0<br/>Foundation<br/>No features<br/>Team only"] --> R1["Release 1<br/>Run a rota<br/>47 features<br/>Shadow run"]
  R1 --> R2["Release 2<br/>Change a shift<br/>33 features<br/>2 to 3 pilots"]
  R2 --> R3["Release 3<br/>Clock in<br/>15 features<br/>2 to 3 pilots"]
  R3 --> R4["Release 4<br/>Prove cover<br/>18 features<br/>2 to 3 pilots"]
  R4 --> R5["Release 5<br/>Go mobile<br/>10 features<br/>Pilot workers"]
  R5 --> R6["Release 6<br/>Sell it: v1.0<br/>20 features<br/>Customers pay"]
```

A release starts only when the one before it has passed its exit gate.

| Release | Goal | Exit gate |
| --- | --- | --- |
| 0 Foundation | The platform every feature stands on: sign-in, tenancy, permissions, audit log, labels, design system, operations, CI | Every Release 0 exit check passes, every item on the Release 0 checklist is ticked, and the Release 0 track work is done. |
| 1 Run a rota | A company imports its data from its current tool, then builds and publishes a schedule, and workers see it in their phone's browser | The design partner runs a shadow rota for two real weeks alongside its current tool, and the two match. A new owner publishes a first week in under 30 minutes. |
| 2 Change a shift | Every way a shift changes hands, with availability, time off and working-time rules | Pilots switch off their old tool for scheduling, and complete each of the five change flows with no data fixed by hand. |
| 3 Clock in | Attendance from the phone's browser, location check, timesheets, payroll export, calendar sync | One pay period is approved and exported, and matches the pilot's own payroll figures. |
| 4 Prove cover | Coverage by time window, dashboards, client portal, automatic cover finding | Coverage figures match a hand check for one pilot month. Time to find cover is measured. |
| 5 Go mobile | iOS and Android apps with every function, native push notifications, and clock-in hardened in the app | Both app stores approve. Every row of the PRD's parity checklist passes on web, iOS and Android. Pilots' workers have moved to the apps. |
| 6 Sell it: v1.0 | Self-serve sign-up, billing, platform admin, privacy tools, launch hardening | Penetration test shows no high findings. Legal documents are lawyer-reviewed. The first invoice is paid. |

## Features in each release

IDs refer to the [full feature list](FEATURE-LIST.md). Every MVP feature appears once, plus eight switching features (MIG) that are new in this plan.

| Release | Features | Count |
| --- | --- | --- |
| 1 Run a rota | Accounts: ACC-01, 04, 05, 06, 08, 09. Setup: SET-01, 02, 03, 06 to 13, 15. Schedule: SCH-01 to 12, 14 to 17. Notifications: NOT-02, 03, 07. Security: SEC-01, 02, 03. Switching: MIG-01 to 06, MIG-11 | 47 |
| 2 Change a shift | Shift changes: CHG-01 to 15. Availability and time off: AVL-01 to 07. Rules: WTR-01 to 04. Access: ACC-07, 11. Notifications: NOT-04, 05, 06, 10. Switching: MIG-07 | 33 |
| 3 Clock in | Attendance: ATT-01 to 04, 07, 08, 10 to 13. Calendar: CAL-01 to 05 | 15 |
| 4 Prove cover | Contracts and requirements: SET-04, 05. Coverage strip: SCH-13. Coverage, dashboards, portal, reports: COV-01 to 08, 10. Cover finding: CVR-01 to 06 | 18 |
| 5 Go mobile | Apps: MOB-01, 02, 03. Phone schedule views: SCH-18. Push: NOT-01, 08. Clock-in in the app: ATT-05, 06, 09. Identity at clock-in: ATT-17 | 10 |
| 6 Sell it: v1.0 | Onboarding: ACC-02, 03, 10. Custom fields: SET-14. Billing: BIL-01 to 05. Platform admin: PLT-01 to 05. Privacy: SEC-04 to 08. Switching: MIG-08 | 20 |

Three points about the order:

- Licence checks and the client layer are in Release 1 because the target market needs them from the first rota.
- The working-time rules engine is in Release 2, not with cover finding in Release 4. Every change flow is then built against it once, and none has to be reopened later.
- The web app comes first and works on desktop and in a phone's browser, so workers use it on their phones from Release 1. The native apps follow in Release 5, before anyone pays, because officers and carers work from their phones.
- Until Release 5, workers get email and in-app messages, plus SMS for urgent events from Release 2. Location checks in Release 3 run in the phone's browser, which cannot detect fake locations, so pilots use Flag mode until the app ships.
- In Release 1, the save-time checks (SCH-04) cover eligibility, licences, clashes and time off. Working-time rules join the same check in Release 2.

## Switching from other tools

Most buyers already schedule in When I Work, Deputy, RotaCloud or a spreadsheet. Switching must take an afternoon, not a project, and must never surprise a worker. For every pilot, we run the first import together with the customer.

### What we accept

- **Files:** CSV (comma or semicolon separated, UTF-8) and Excel (.xlsx), up to 20 MB and 50,000 rows per file. Several files can make up one import, because some tools cap their exports; When I Work's schedule export holds up to 4,000 rows ([When I Work](https://help.wheniwork.com/articles/exporting-schedules)).
- **Records:** people, sites, positions, shift templates and upcoming shifts, both assigned and open. Time off and availability follow in Release 2.
- **Not imported:** past shifts, timesheets and pay. History stays in the old tool, and the customer exports it for its own records.
- **Dropped on import:** fields we have no use for, such as pay rates, bank details and national insurance numbers, are discarded and never stored.

### What the main tools export

| Tool | What it exports | Points to handle |
| --- | --- | --- |
| When I Work | Users, schedules, job sites, shift templates and time off requests ([reporting reference](https://help.wheniwork.com/articles/reporting-reference-computer)) | The schedule export holds published and unpublished shifts but not time off, which is a separate export ([exporting schedules](https://help.wheniwork.com/articles/exporting-schedules)). Only current users are exported; archived users must be reactivated first ([exporting users](https://help.wheniwork.com/articles/exporting-users)). |
| Deputy | Employees, rosters, leave and other records as CSV or XLSX ([data export](https://help.deputy.com/hc/en-au/articles/4755408081167)) | Its exports use the same layout as its import templates ([bulk import](https://whatsnew.deputy.com/the-all-new-bulk-import-KwQlW)), so one mapping covers both. |
| RotaCloud | Employees, locations, roles, leave, timesheets, and shifts through its reports, as CSV ([data export](https://help.rotacloud.com/en/articles/10037503-how-do-i-export-data-from-rotacloud)) | Shifts come from a report, not a schedule export. |
| Spreadsheet | Whatever the customer keeps | We publish a template for each record type. |

### How imported data appears

| Imported | Lands as | Rule |
| --- | --- | --- |
| People | Worker profiles, not yet invited | Matched to existing people by email, then mobile number. Invites go out only when the owner chooses. |
| Locations, job sites | Sites | Each needs a time zone, and a client for contractors, before shifts are imported into it. |
| Roles, positions | Positions | Each source value is mapped to a position or creates one. Licence or qualification requirements are set before shifts are imported. |
| Shift templates | Shift templates | Times are kept in the site's time zone. |
| Upcoming shifts | Draft shifts, marked Imported | Nothing is published and no worker is told until a manager publishes. Shifts already published in the old tool are still drafts here. |
| Unassigned shifts | Open shifts, as drafts | Offered to workers only once published. |
| Time off (Release 2) | Approved time off | Sick leave arrives as a sensitive type, shown to colleagues as Unavailable. |
| Availability (Release 2) | Weekly availability | A guide only, like availability entered by hand. |

- Every imported shift goes through the same eligibility and working-time checks as one added by hand. A shift that fails, such as an officer without a valid licence, still imports but is flagged Needs review and cannot be published until it is fixed.
- Times are read in the site's time zone. A time inside a daylight saving change is flagged for the manager to confirm.
- Importing the same file again updates the shifts it created instead of duplicating them.
- An import can be undone as one batch for 7 days, as long as none of its shifts has been published.
- Every import is written to the audit log with the file name, who ran it and the counts. The uploaded file is deleted when the import completes.

### Steps

1. Choose the source: When I Work, Deputy, RotaCloud or a spreadsheet.
2. Upload one or more files.
3. Check the column mapping. From Release 6, the named tools arrive already mapped; before that, a mapping is saved after its first use.
4. Map each source location to a site and each role to a position.
5. Review the preview: counts, errors per row, and shifts that need review. Nothing is saved yet.
6. Import. Shifts appear in the schedule as drafts marked Imported.
7. Run the new rota alongside the old tool, then publish and invite workers.

### Switching features

| ID | Feature | Release |
| --- | --- | --- |
| MIG-01 | Import wizard: CSV or Excel upload, column mapping, saved mappings | 1 |
| MIG-02 | Import sites and positions, with value mapping | 1 |
| MIG-03 | Import upcoming shifts as drafts, including open shifts | 1 |
| MIG-04 | Import shift templates | 1 |
| MIG-05 | Preview with row-level errors and shifts needing review | 1 |
| MIG-06 | Undo an import as one batch | 1 |
| MIG-07 | Import time off and availability | 2 |
| MIG-08 | Ready-made mappings for When I Work, Deputy and RotaCloud, and spreadsheet templates | 6 |

People import is SET-11, already in Release 1.

## Not in version 1.0

These are decided, not forgotten. Nobody builds them, or groundwork for them beyond what the PRD's data model already holds, until a scope change is approved.

| When | Features |
| --- | --- |
| v1.1 | Single sign-on (ACC-12), repeating rota patterns (SCH-19), bulk edit (SCH-20), native tablet grid (SCH-21), leave balances (AVL-08), blackout dates (AVL-09), QR and tablet clock-in (ATT-14), overtime rules (ATT-15), announcements (NOT-09), monthly client report email (COV-09), scheduled report emails (COV-11), labour cost (COV-12), under-18 and more country rule presets (WTR-05), direct import from another tool's API, import of past shifts and timesheets, qualification sync from HR systems (SET-16) |
| v2 | Automatic first-draft schedule (DRF-01), payroll integrations (ATT-16), US late-change pack (WTR-06), face matching against an enrolled face, consent-based (ATT-19) |
| Never, unless revisited | Paying wages, in-app chat, lesson or room timetabling, clinical safe-staffing, a cross-company worker marketplace, demand forecasting, background location tracking, home care visit scheduling |

## Quality bar for every release

A release is done when every feature in it meets all of these. The detail is in PRD sections 18 and 22.

- Works in the web app on desktop and in a phone's browser. From Release 5, it also works in the iOS and Android apps, with the same result on each.
- Every acceptance criterion in the PRD for that feature has an automated test that passes.
- Every endpoint has an input schema, a permission check, a tenant-isolation test and a rate limit.
- Every change to data is in the audit log.
- Empty, loading, error and offline states are designed and built, not left to defaults.
- Meets WCAG 2.2 AA, and all text comes through the label and translation layer.
- Performance targets in PRD section 18.3 are met under load test.
- Reviewed and approved by the builder who did not write it.
- Used by a pilot company for at least two weeks with no open severity-1 or severity-2 defect.

## Parallel tracks

Three tracks run beside the code, each with a named owner. A release's exit gate includes that release's track work.

| Release | Design | Compliance | Go to market |
| --- | --- | --- | --- |
| 0 | Design system; Release 1 screens finished before Release 1 starts | Security policies written; product DPIA; sub-processor list; pilot agreement and data processing agreement drafted with a lawyer | 10 interviews each with security and care operators; design partner signed |
| 1 | Release 2 screens | Security policies in force; access reviews and evidence kept from the design partner's first data, with no paid compliance platform | 2 or 3 pilots recruited for Release 2; pricing drafted |
| 2 | Release 3 screens | Quarterly access review; first security questionnaire answers | Pricing tested with pilots and decided |
| 3 | Release 4 screens; marketing website design | Location-check DPIA template for customers | Website and demo environment live |
| 4 | Release 5 screens; help centre layout | Security questionnaire answers updated for launch | Help centre written; 2 pilot case studies |
| 5 | Release 6 screens; app store screenshots | Privacy disclosures for both app stores | App store listings; pilots' workers move to the apps |
| 6 | Launch polish | Penetration test. A SOC 2 audit is bought only when a customer requires it | Launch; trial emails; support channel and response times; sales deck |

The SOC 2 Type II report covers months of evidence, so its clock starts in Release 1, not at launch.

## Feature breakdown

Version 1.0 is 59 epics. Sizes are relative: S is a few tickets, M about 5 to 10, L more than 10. Sizes become time estimates only after Release 0, once the pace of two builders is known. Lanes A and B are the two builders; each epic has one owner, and the other reviews it. Tickets are written per epic, one or two weeks before it starts.

Lane A owns the core of scheduling: sites, positions, people, eligibility, licences, shifts and the grid. Lane B owns everything around it: sign-in and accounts, labels, publishing and notifications, worker views, import, exports and the audit log. Most dependencies then run one way, from Lane B to Lane A, and Lane B starts on sign-in, accounts and audit while Lane A builds the core.

### Release 0: Foundation

| Epic | What it delivers | Size | Lane |
| --- | --- | --- | --- |
| 0.1 | Repository, CI gates, test and staging environments, CLAUDE.md and ticket template | M | Both |
| 0.2 | Data model, migrations and tenant isolation in the database | L | A |
| 0.3 | Sign-in, sessions and two-factor on the web | L | B |
| 0.4 | API contract, shared types and the permission layer | M | A |
| 0.5 | Design system and web app shell, responsive down to phone size | L | Designer and B |
| 0.6 | Audit log, job queue and notification pipeline | M | B |
| 0.7 | Label engine and time zone utilities | M | A |
| 0.8 | Operations: monitoring, alerting, error tracking, backups with a tested restore, secrets management, status page | M | A |
| 0.9 | Product analytics for the PRD's success metrics | S | B |

#### Release 0 exit checks

Each epic is done when its check passes on staging. A check that says "a test" means an automated test that runs in CI on every pull request.

| Epic | Exit check |
| --- | --- |
| 0.1 | Every pull request runs lint, type check, unit tests and the Pacific/Chatham time zone pass. Merging into main needs a passing run. Main deploys to staging on its own. |
| 0.2 | Migrations build an empty database up to the latest version in CI. A test fails if any company table lacks forced row-level security. A test proves no API call can read or change another company's data. |
| 0.3 | A user can sign up, verify their email, sign in with a password and an emailed code on a new device, sign in with the password alone on a remembered one, reset their password and sign out. Sign-in attempts are rate limited. |
| 0.4 | Every endpoint takes its input schema from packages/contracts. Endpoints deny by default, and a test fails if any endpoint has no permission check. |
| 0.5 | The app shell and every design-system component work at 360 px wide and on desktop, and pass automated accessibility checks with no serious or critical issues. |
| 0.6 | A test fails if a write to company data leaves no audit entry. A pg-boss job runs, retries after a failure, and is marked failed after its last try. A test message goes through the notification pipeline and arrives by email, sent from the product domain. |
| 0.7 | Labels render in all three forms (lower case, Capitalised, plural) from a company's settings. Time zone tests pass across daylight-saving changes and in Pacific/Chatham. |
| 0.8 | A backup has been restored into a separate database, the time it took recorded, and the steps written in the repo. An error thrown on staging shows in error tracking and alerts both founders. CI fails if a secret is committed. The status page is live. |
| 0.9 | An event for each PRD success metric fires on staging and appears in PostHog, with no names, email addresses or phone numbers in its properties. |
| Team | Both builders have each shipped a reviewed change to the web app. |

#### Release 0 checklist

Setup work outside the tickets. This list is the one place it lives; other documents point here.

| Done | Task | Owner | Needed by |
| --- | --- | --- | --- |
| [x] | Create a GitHub organisation, move the repo into it and turn on branch protection | Michael | Epic 0.1 |
| [ ] | Open the Railway and Neon accounts in the EU region, and connect Railway to the GitHub repository | Michael | Ticket R0-03 |
| [x] | Decide which founder takes Lane A and which takes Lane B: Lane A is `ShiftSchedule2026`, Lane B is `hermers` (GitHub accounts) | Both founders | Before epic 0.2 starts |
| [x] | Pick the product name: Okwa | Both founders, Michael leads | Before the domain is bought |
| [x] | Buy the product domain and set up its DNS in Cloudflare: `getokwa.com` | Michael | Before epic 0.6 |
| [x] | Verify the domain in Resend so email can be sent from it, with open and click tracking off | Lane B builder | Epic 0.6 |
| [ ] | Open the Brevo account, ask Brevo in writing whether our software may send work SMS to our customers' staff under one sender name, and register that name for the UK and Ireland (R0-21) | Both founders | Before the first real SMS, in Release 1 |
| [ ] | Test Mapbox with about 20 real Irish and UK addresses, and read its product terms (TECHNICAL-DECISIONS.md, Maps provider) | Lane A builder | Before epic 3.3 |
| [x] | Check Cloudflare R2 pricing: nothing for our backups (TECHNICAL-DECISIONS.md, Running costs) | Lane A builder | Before Release 0 ends |
| [x] | Pick an uptime monitor and status page tool, free tier: HetrixTools | Lane A builder | Epic 0.8 |
| [x] | Set up the PostHog project in the EU cloud | Lane B builder | Epic 0.9 |

### Release 1: Run a rota

| Epic | What it delivers | Features | Size | Lane |
| --- | --- | --- | --- | --- |
| 1.1 | Sign-up, company and record codes, access roles, multi-company login | ACC-01, 04, 05, 06, 08 | M | B |
| 1.2 | Label settings | ACC-09 | S | B |
| 1.3 | Sites, clients and positions | SET-01, 02, 03, 06 | M | A |
| 1.4 | People: invites, CSV import, profiles, deactivation | SET-10 to 13 | L | A |
| 1.5 | Eligibility rule and position override | SET-07, 08 | M | A |
| 1.6 | Schedule grid | SCH-01, 02, 14 | L | A |
| 1.7 | Shift form, templates, save-time checks, conflict protection, lock at start | SCH-03, 04, 15, 16, SET-15 | L | A |
| 1.8 | Drafts, publish, email and in-app notifications | SCH-05, 06, NOT-02, 03, 07 | L | B |
| 1.9 | Moving shifts: drag and drop, tap actions, gap-first, multi-select, undo, copy week | SCH-07 to 12 | L | A |
| 1.10 | The phone's frame with its tab bar, for workers and for managers; worker views in the phone's browser: my schedule and inbox | Uses SCH-05, NOT-02 | M | B |
| 1.11 | Exports, audit log screen, no self-approval, session revoke | SCH-17, SEC-01 to 03 | M | B |
| 1.12 | Licence and qualification checks: module on or off per company, Required or Record only per type, expiry alerts (30 days, 7 days, on the day), renewals count only once an admin verifies them | SET-09 | M | A |
| 1.13 | Import and switching: wizard, sites, positions, shifts, templates, preview, undo | MIG-01 to 06, MIG-11 | L | B |

### Release 2: Change a shift

| Epic | What it delivers | Features | Size | Lane |
| --- | --- | --- | --- | --- |
| 2.1 | Working-time rules engine, presets, breach handling | WTR-01 to 04 | L | A |
| 2.2 | Open shifts and the three pickup rules | CHG-01 to 05 | L | A |
| 2.3 | Can't make it, in three modes | CHG-06 to 09 | L | B |
| 2.4 | Report absence and sensitive-data grants | CHG-10, 11, ACC-07 | M | B |
| 2.5 | Swaps | CHG-12 | M | B |
| 2.6 | Reassign and split | CHG-13 | M | A |
| 2.7 | Shift change log, pickup and release limits | CHG-14, 15 | M | A |
| 2.8 | Availability | AVL-01 to 03 | M | B |
| 2.9 | Time off | AVL-04 to 07 | M | B |
| 2.10 | SMS, notification preferences, quiet hours, shift reminders, colleague visibility | NOT-04, 05, 06, 10, ACC-11 | M | A |
| 2.11 | Import time off and availability | MIG-07 | S | B |

### Release 3: Clock in

| Epic | What it delivers | Features | Size | Lane |
| --- | --- | --- | --- | --- |
| 3.1 | Clock in and out, thresholds, unscheduled time; clock-in blocked when a required licence has expired | ATT-01 to 03 | L | A |
| 3.2 | Breaks | ATT-04 | M | A |
| 3.3 | Location check: each site's map pin and radius (the rest of SET-01, PRD D42), the maps wrapper, accuracy rule, Flag only while pilots clock in from the phone's browser; notices | ATT-07, 08 | L | A |
| 3.4 | Exceptions and corrections | ATT-10, 11 | M | B |
| 3.5 | Timesheets and payroll export | ATT-12, 13 | L | B |
| 3.6 | Calendar sync: Google, Microsoft, private link | CAL-01 to 05 | L | B |

### Release 4: Prove cover

| Epic | What it delivers | Features | Size | Lane |
| --- | --- | --- | --- | --- |
| 4.1 | Contracts and staffing requirements | SET-04, 05 | M | B |
| 4.2 | Coverage engine and coverage strip | COV-01, 02, SCH-13 | L | A |
| 4.3 | Hours against contract, and reports | COV-03, 10 | M | B |
| 4.4 | Manager and leadership dashboards | COV-04, 05 | M | B |
| 4.5 | Client portal | COV-06 to 08 | L | B |
| 4.6 | Cover finding: triggers, candidate pool, ranking | CVR-01 to 03 | L | A |
| 4.7 | Cover finding: waves, accepting, partial cover, log | CVR-04 to 06 | L | A |

### Release 5: Go mobile

| Epic | What it delivers | Features | Size | Lane |
| --- | --- | --- | --- | --- |
| 5.1 | iOS and Android app shells, sign-in, device registration, TestFlight and Play test tracks, push certificates | ATT-06 | L | A |
| 5.2 | Worker app: schedule, open shifts, shift changes, availability, time off, calendar | MOB-01, 02 | L | B |
| 5.3 | Clock-in in the app: phone Face ID or fingerprint check with enrolment-change block, offline events, fake-location detection on Android and iOS, rooted and jailbroken devices flagged, Block mode, location check from the app only | ATT-05, 09, 17 | L | A |
| 5.4 | Manager app: Day, Week and Person views, tap actions, approvals | SCH-18 | L | A |
| 5.5 | Native push, and approve from a notification | NOT-01, 08 | M | B |
| 5.6 | Admin, setup and billing views in the app; parity checklist passed on every row | MOB-03 | L | B |

### Release 6: Sell it

| Epic | What it delivers | Features | Size | Lane |
| --- | --- | --- | --- | --- |
| 6.1 | Plans, payments, subscription lifecycle, trial, company export | BIL-01 to 05, ACC-03 | L | A |
| 6.2 | Platform admin console and support access | PLT-01 to 05 | L | B |
| 6.3 | Setup checklist and industry presets | ACC-02, 10 | M | B |
| 6.4 | Custom fields | SET-14 | M | B |
| 6.5 | Privacy tools: personal export, erasure, retention, agreement, notice templates | SEC-04 to 08 | M | A |
| 6.6 | Launch hardening: penetration test, load test, accessibility audit, app store submission | All | L | Both |
| 6.7 | Ready-made import mappings for When I Work, Deputy and RotaCloud, and spreadsheet templates | MIG-08 | M | B |

## How scope changes

1. Any new idea, from a founder, a pilot or an agent, goes to the Later list first. Nobody builds it.
2. A change to this scope is a short written record: what, why, what it costs, and what moves out to make room.
3. Both founders approve it. Without both, the scope stands.
4. The PRD, the feature list and this document are updated in the same change, so they never disagree.
5. An agent that meets a gap or a conflict in a spec stops and asks. It never fills the gap itself.
6. Pilot feedback is reviewed at each exit gate, not during a release, unless it is a defect.

## Decisions needed before Release 0 starts

Decided on 11 December 2026: the target market is security contractors and residential care providers.

- [x] Both founders agree the Release 1 cut of 47 features.
- [x] Each founder gives 12 hours a week, 24 in total.
- [ ] Name the design partner: a security contractor or care provider that will run a shadow rota on Release 1.
- [x] Lane A owns the core of scheduling, Lane B everything around it (decided). Track owners: design, the co-founder; compliance and go to market, Michael (decided). Which founder takes which lane is on the Release 0 checklist (decided).
- [x] Confirm the working-time rules engine belongs in Release 2.
- [ ] Sign the founders' agreement.
- [ ] Draft the pilot agreement and data processing agreement before pilots sign, and decide then whether a lawyer reviews them.
- [ ] Decide pricing before pilots sign, so they know what they will pay after the pilot. Include an SMS allowance in each plan and a price for SMS beyond it, so heavy SMS use is paid for by the customer who sends it.
- [ ] Start Google and Microsoft app verification for calendar sync during Release 1, and open the Apple and Google developer accounts by Release 4. Each takes weeks.
- [x] Hosting: Railway, EU region (PRD D29). Maps: Mapbox, subject to an address test before epic 3.3 (PRD D42).
- [x] Update the PRD and the feature list with the target market and the switching features, as the change rule requires.
- [ ] Register the company before pilots sign and before the Apple developer account is opened. Buying the domain is on the Release 0 checklist.
