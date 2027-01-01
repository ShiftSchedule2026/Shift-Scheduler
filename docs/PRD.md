# Workforce Scheduling SaaS — Product Requirements (v1)

Dec 7, 2026 · @Michael

## Document control and decisions log

This PRD defines v1 of an independent, multi-tenant workforce scheduling product for shift-based organisations. It is a clean build that uses the Zevo onsite scheduling prototype as a functional reference only.

| Item | Value |
| --- | --- |
| Product owner | Michael Nlebedum |
| Status | Reviewed draft, ready for design and build planning |
| Platforms | Web app, iOS app, Android app, with the same functions on each |
| Compliance targets | SOC 2 Type II and GDPR (section 20) |
| Reference material | Zevo onsite scheduling prototype (behaviour only); Founder Strategy and Product Blueprint, Nov 2026; prototype v2 and its guide |
| Designer: start with | Sections 3, 6 to 12, 19, the design quality bar in 22, and Appendix B |
| Builder: start with | Sections 4, 5.6, 13, 14, 18, 20, 21 and 22 |

### Decisions agreed

| # | Decision | Choice |
| --- | --- | --- |
| D1 | Who we sell to | Both direct employers scheduling their own staff and contractors staffing client sites. The client layer is optional per company. |
| D2 | Worker can't make a shift | Default: the worker stays responsible until cover is confirmed. Companies can switch to approval-first or instant release. Workers can't use Can't make it within 24 hours of the start; managers and admins can reassign any shift at any time. |
| D3 | Job roles | Called Positions on screen. Every shift has one. Only holders of that position are offered or notified about it. |
| D4 | Assigning outside a position | Block or Allow with a logged reason, set company-wide and overridable per site. Block is the default. Never allowed where the position needs a qualification. |
| D5 | Calendar | Direct Google and Microsoft sync in v1, plus a private calendar link for Apple and other apps. |
| D6 | Location at clock-in | Per site: off or on, with Flag or Block when the worker is outside the radius. Checked only at clock events. |
| D7 | Booking sessions (1:1 and group) | Removed. Not part of this product. |
| D8 | Pricing | Not set yet. Billing supports a base fee, a per-active-worker fee and a per-site fee, so prices can be set later. |
| D9 | IP | Zevo has given permission. No Zevo branding, client names, data or code are reused. |
| D10 | Differentiators | Automatic cover finding, coverage by time window and position with a client portal, and working-time rules ship in the MVP. Automatic first-draft schedule ships in v2. |
| D11 | Payroll | Out of scope. The product exports approved hours and any premium hours owed; the customer's payroll pays them. |
| D12 | Where we sell | Open to companies in any country from launch. English first; working-time presets for Ireland, the UK and the EU, and a Custom rule set everywhere else. |
| D13 | Apps | Web app in React; iOS and Android apps in React Native (Expo); shared code in one TypeScript monorepo. |
| D14 | Mobile parity | Every worker, manager and admin function works on the mobile apps. Drag and drop is replaced there by tap actions and gap-first assigning (section 19). Parity is required at version 1.0, not in every release (D25). |
| D15 | Compliance | Built to pass a SOC 2 Type II audit and to meet GDPR as a processor (section 20). The paid audit is bought only when a customer requires a report (D32). |
| D16 | Payroll export | One CSV export with admin-defined column templates. Named payroll integrations only when customers ask. |
| D17 | Worker names in the client portal | Per-client setting, off by default. When on: full names of workers rostered at that client's sites for today and the next 7 days, every view logged. |
| D18 | Reliability score | Not built. Cover ranking uses availability, hours and rule checks only. Revisit with pilot data. |
| D19 | Build method | Claude Code writes all code. A named person decides every merge (D45), and the session that wrote a change never reviews it. |
| D20 | Pickup and release limits | On by default: 5 pickups a week and 3 releases in 30 days per worker. Past the limit a request goes to a manager instead of being refused. Absence reports are never limited (section 7.7). |
| D21 | Tablets | In v1 the native app uses the phone views on tablets, and the full grid is in the web app. A native tablet grid follows in v1.1 (section 19). |
| D22 | Monthly client report email | v1.1, with scheduled report emails. In the MVP, client viewers download the monthly PDF (section 12.4). |
| D23 | Launch segments | Security contractors and residential care providers. Home care visit scheduling is out of scope (section 1). |
| D24 | Switching from other tools | Import from When I Work, Deputy, RotaCloud and spreadsheets into draft shifts, with checks, a preview and undo (section 5.9). |
| D25 | Build order | The web app first, working in a phone's browser; native iOS and Android apps before paid launch (section 19). |
| D26 | Clients as sub companies | The client layer is optional for every company and may be labelled sub company. The company stays the data boundary; one worker profile spans all its clients. |
| D27 | Qualifications module | Switched on or off per company; CSV import in v1.0, HR system sync in v1.1. |
| D28 | Identity at clock-in | The phone's own Face ID or fingerprint, with enrolment-change detection. No biometric data held. Enrolled face matching is deferred (section 9.1). |
| D29 | Low-cost hosting | Railway and Neon in one EU region, two API instances, nightly backup to R2. Multiple availability zones and AWS wait until a customer contract or missed uptime requires them. Moving to Render is about a day's work, because the API ships as a Docker image and the data lives on Neon and R2. |
| D30 | Requirement IDs | Non-functional requirement IDs start with NFR- (NFR-REL, NFR-A11Y, NFR-SEC and the rest), so they never clash with feature IDs. |
| D31 | Booked by two companies | A person who works for two subscribing companies can be booked by both at overlapping times. Each company sees only its own shifts; clash checks apply within a company. |
| D32 | SOC 2 audit timing | Until a customer requires a SOC 2 report, compliance work is free work only: written policies, access reviews, a release log and evidence kept in a shared folder. No compliance platform and no audit firm are paid for before then. The product's controls are still built so an audit can start without rework. |
| D33 | Handover per position | Handover overlap is a per-position setting in minutes, default 0. Handover time is paid to the incoming worker but not counted as hours delivered to the client (sections 5.6 and 12.2). |
| D34 | Sign-in methods | One way to sign in, the same for everyone: an email address and a password, then a six-digit code sent to their email on a device the product doesn't know. A right code makes the device remembered for that person for 30 days, and their password is enough on it until then. Signing up and a forgotten password use an emailed code too, so no email holds a link that signs anyone in. No signing in with a code alone. No authenticator app (D35). No sign-in codes by SMS. Why: one way is simpler to build, explain and support. Cost: workers need a password, which the first version of this decision spared them; owners and admins are asked for a code less often than at every sign-in; an emailed code is weaker than an app if the person's email account is taken over. Consequence: every person needs an email address to sign in (Release 1 invites and imports must collect one). Decided 18 December 2026; the optional authenticator app was removed on 20 December 2026 (D35); changed to one way for everyone on 23 December 2026. |
| D35 | No authenticator app | Sign-in is a password, with an emailed code on a new device (D34). There is no authenticator app, no QR setup and no backup codes, for anyone. Why: one way to sign in is simpler to build, explain and support, and people in the target market would rarely set an app up. Cost: nobody can choose a second step stronger than email; if a person's email account is taken over, their second step goes with it. What moves out: authenticator app setup, its challenge, backup codes and the encrypted app secret (R0-11, R0-12). Decided 20 December 2026. |
| D36 | Who creates an account | Employers create accounts. Everyone else joins from an invite, and types an emailed code to finish, also when the invite came by email. There is still one kind of login, with no role on it: starting a company makes an owner, and opening an invite makes a worker. Decided 23 December 2026. |
| D37 | A deactivated person signs in | Someone deactivated in every company they belonged to can still sign in, and sees only a page saying their account has been deactivated, naming the company, with Sign out. The login keeps one fact, that it was once in a company and never which, so they are not asked to set one up later. Decided 23 December 2026. |
| D38 | Hours on the schedule | Weekly hours show alone until contracts arrive in Release 4. Hours for a person and for a day take off unpaid breaks, and leave out places nobody holds. Why: totals equal the hours paid, and a target invites managers to fill people up to it. Decided 23 December 2026. |
| D39 | First day of the week | One company setting for the schedule, its totals and its publish periods. Why: two managers with different settings would publish overlapping weeks. Decided 23 December 2026. |
| D40 | Working at another site | A manager may see that someone is working elsewhere, as the times and "Another site", and the hours there. Never the site's name. Why: the person looks free until the save is refused. Decided 23 December 2026. |
| D41 | The schedule on a narrow web page | Below 768 px, managers, admins and owners get the week as a list, day by day, in place of the grid. This covers phones and a laptop at 200% zoom (NFR-A11Y-01). Part of Release 1. Decided 23 December 2026. |
| D42 | Site map pins | Every site has its own pin and radius, and a company has none. They arrive with the location check in Release 3, because nothing uses them before. Until then a site has a typed address, and its time zone starts as the company's. The maps provider is Mapbox, once it passes a test with real addresses (TECHNICAL-DECISIONS.md). Decided 23 December 2026. |
| D43 | Position colours | One of the ten colours in the design system, not any colour. Why: each is checked for contrast and colour blindness. Cost: colours repeat after ten positions, so the name always shows beside them. Decided 23 December 2026. |
| D44 | Employment type names | Full-time, part-time, casual and contractor have fixed names in Release 1. Renaming them can come later without changing stored data. Decided 23 December 2026. |
| D45 | Approval before merging | None needed: either founder may merge any pull request once every CI check passes. Why: two founders waiting on each other slows the build. Cost: a mistake the checks miss reaches staging without a second person seeing it, and SOC 2 needs approvals back before an audit period starts (20.1). One exception stays: the migration check asks for both founders before a migration that drops or renames something, or makes a column required (R0-05). Decided 24 December 2026. |
| D46 | Security events | Every sign-up, sign-in, failed sign-in, password reset and sign-out, and every refused attempt to open another company's or site's records (section 3), is kept in a table of its own for 90 days, with the caller's IP address. Only the sign-in part of the API reads or writes it. Why: alerts and looking into a stolen account need the address, and logs may not hold one. Cost: one more place that holds personal data. The period is a proposal for the lawyer, like the others in 20.4. Decided 25 December 2026. |
| D47 | How long a session lasts | A session is kept on the server and checked on every call. It ends 30 days after its last use for someone who is only a worker, and 12 hours after for everyone else: owners, admins, managers, client viewers and people in no company yet. Why: ending a session takes effect at once, which short tokens only come close to, and people who manage others' data are signed out sooner. Cost: every call reads the session from the database. Decided 25 December 2026. |
| D48 | Losing the database host | At most 15 minutes of data is lost when data is deleted or damaged, because Neon keeps every change. If Neon itself loses our data, or we lose the account, up to a day is lost: only the nightly copy outside Neon is left. Why: it should be rare, and the nightly copy costs almost nothing. An hourly copy would cut the loss to about an hour, but reads the whole database 24 times a day, which gets expensive as the data grows (TECHNICAL-DECISIONS.md, Running costs). Cost: promises to customers have to name this case. Looked at again when clock-ins arrive (Release 3), and before a contract that limits data loss. Decided 1 January 2027 by the Lane A founder. |

### Product vocabulary used in this document

Company means the paying customer (the tenant). Client means a company's own customer whose sites it staffs; some companies call these sub companies, and the label is theirs to set. Clients sit inside the company's data boundary, never as separate tenants. Worker, Manager, Site, Position and Shift are default labels that each company can rename (section 4).

## 1. Product summary

The product helps organisations with shift workers fill every shift, cover absences within minutes, and prove to clients that contracted staffing was delivered.

### Problem

Managers build rotas in spreadsheets or basic tools and handle absences by phone and text. Contractors cannot show a client, with evidence, that each site got the people and hours the contract promised. Working-time breaches are found after the fact, if at all.

### Who it is for

| Buyer type | Examples | What they need most |
| --- | --- | --- |
| Direct employer | Restaurant group, retail chain, care home, clinic | Fast rota building, swaps, time off, working-time compliance, labour cost |
| Contractor staffing client sites | Security, cleaning and facilities, staffing agency, home care, onsite health provider | Coverage per site against contract, fast absence cover, client proof of service |

Both buyer types run on the same engine. A direct employer simply never turns on the client layer, and every site and shift sits under the company itself. A care provider that supplies staff to other homes turns it on, the same way a security contractor does. One worker can work at several clients on one profile, and hours, working-time limits and pickup limits count across all of them.

### Launch segments

Version 1.0 is built for, piloted with and sold first to private security contractors and residential care providers, such as care homes and supported living services (D23). Other industries can sign up, but defaults, presets and pilots are tuned for these two until after 1.0. Home care visit scheduling, with travel between people's homes, is out of scope.

### Positioning

The product does not compete on being a cheaper basic scheduler. It leads on two things basic schedulers do not sell: how fast an absence gets covered, and proof that each site was staffed as contracted.

### Success metrics

Targets are proposed starting points, to be confirmed with the first paying pilots.

| Metric | Proposed target | Source |
| --- | --- | --- |
| Median time from a shift opening to cover confirmed | Under 60 minutes | Shift change log |
| Open shifts filled before their start time | 95% or more | Shift change log |
| Schedules published at least 14 days ahead | 90% of sites | Publish history |
| Shifts with a clock-in | 98% or more | Punches |
| New company live without platform help (sites, positions, people invited, first schedule published) | Within 1 working day | Onboarding events |
| Monthly company churn | Under 3% | Billing |

## 2. Scope and phasing

The MVP is everything a paying pilot needs to run its rota, attendance and absence cover in the product alone. v1.1 follows in the first months after launch; v2 adds automatic drafting.

| Area | MVP | v1.1 | v2 |
| --- | --- | --- | --- |
| Accounts and tenancy | Self-serve sign-up, company and record codes, access roles, invites, CSV import, multi-company login | SAML/OIDC single sign-on for larger customers |  |
| Setup | Sites, optional clients and contracts, positions, qualifications with expiry, staffing requirements, custom fields, labels, industry presets |  |  |
| Scheduling | Week and month grid, drafts and publish, templates, copy week, drag and drop on web, tap actions and gap-first assigning on every platform, reassign and split, quantity on open shifts | Repeating rota patterns (e.g. 4 on, 4 off), bulk edit | Automatic first-draft schedule |
| Shift changes | Open shifts with pickup rules, can't make it, report absence, swaps, shift change log, pickup and release limits |  |  |
| Availability and time off | Availability calendar, time-off requests including part days, approvals | Leave balances and accrual, blackout dates |  |
| Time and attendance | Clock in and out on app and web, location check per site, device registration, breaks, exceptions, corrections, timesheet approval, CSV payroll export with column templates | Site QR code and shared-tablet clock-in, overtime rules | Payroll integrations on customer demand |
| Calendar | Direct Google and Microsoft sync, private calendar link |  |  |
| Notifications | Push, in-app, email, SMS for urgent events, preferences | Announcements and shift notes to groups |  |
| Coverage and reporting | Coverage by time window and position, hours against contract, dashboards, client portal with optional worker names, exports | Scheduled report emails, including the monthly client report email |  |
| Working-time rules | Ireland, UK and EU presets, a Custom rule set for every other country; checks at every change point | Under-18 rules; more country presets | US late-change pay pack (when selling in the US) |
| Automatic cover finding | Ranking, waves, partial cover, approval time-outs, escalation |  |  |
| Labour cost |  | Pay rate per position or worker, cost against budget, overtime warnings |  |
| Billing | Plans, trials, card payments, configurable price units |  |  |
| Platform admin | Company overview, record-code search, logged support access, plan and feature controls |  |  |
| Mobile apps | iOS and Android with every worker, manager and admin function, built after the web app (D25) | Native tablet schedule grid (section 19) |  |
| Compliance | SOC 2 and GDPR controls built in, DPA, sub-processor list, penetration test | SOC 2 Type I report, only if a customer requires one (D32) | SOC 2 Type II report, only if a customer requires one (D32) |
| Switching from other tools | Import wizard with column mapping; import of sites, positions, shift templates, upcoming shifts, time off and availability; ready-made mappings for When I Work, Deputy and RotaCloud (section 5.9) | Import through other tools' APIs; import of past shifts and timesheets |  |
| Qualifications and identity | Qualifications module switch and CSV import; phone identity check at clock-in | Qualification sync from HR systems | Face matching against an enrolled face, consent-based, with a PIN alternative |

### Out of scope in all phases unless revisited

- Calculating or paying wages
- In-app chat between workers
- School lesson or room timetabling
- Clinical safe-staffing assurance or acuity-based staffing
- A marketplace that matches workers across companies
- Forecasting staff needs from sales or footfall
- Background location tracking
- Home care visit scheduling (domiciliary care), with travel time and routes between people's homes
- Face matching against an enrolled face (biometric recognition) at clock-in

## 3. Users and access roles

Access roles decide what someone can do in the system; positions (section 5) decide which shifts they can work. One person can hold both, such as a manager who also works shifts.

### Access roles

| Access role | Scope | Purpose |
| --- | --- | --- |
| Platform super admin | All companies | Product owner and support team. Oversees every company, fixes data, manages plans (section 17). |
| Company owner | Whole company | Everything an admin can do, plus billing, ownership transfer and closing the account. |
| Company admin | Whole company | Settings, labels, rules, sites, clients, positions, people, every schedule and report, the audit log. |
| Manager | Assigned sites | Builds and publishes schedules, approves requests, corrects times and runs reports for their sites. |
| Worker | Self | Own schedule, availability, time off, clock in and out, open shifts, swaps, calendar connection. |
| Client viewer | Assigned client's sites | Read-only client portal: coverage and hours, no names by default (section 12). |

### Permission matrix

| Action | Owner | Admin | Manager | Worker | Client viewer |
| --- | --- | --- | --- | --- | --- |
| Manage billing and plan | Yes | No | No | No | No |
| Edit company settings, labels and rules | Yes | Yes | No | No | No |
| Create sites, clients, positions, contracts | Yes | Yes | No | No | No |
| Invite and edit people | Yes | Yes | Own sites | No | No |
| Build and publish schedules | Yes | Yes | Own sites | No | No |
| Approve open shift, swap, release and time-off requests | Yes | Yes | Own sites | No | No |
| Correct clock times, approve timesheets | Yes | Yes | Own sites | No | No |
| See absence reasons and sick leave | Yes | Yes | Only if granted | Own only | No |
| See pay rates | Yes | Yes | Only if granted | Own only | No |
| Coverage and hours reports | Yes | Yes | Own sites | No | Own client's sites, no names |
| Audit log | Yes | Yes | No | No | No |
| Work shifts, clock in, request shifts | If they hold a position | If they hold a position | If they hold a position | Yes | No |

### Rules

- One login per person. A person can belong to several companies and switches between them; no data crosses between companies.
- Sensitive access (absence reasons, pay rates) is a separate grant an admin gives a manager, and every view of a named sick-leave report is logged.
- A company setting controls whether workers see who else works a shift with them. Default: names only, no contact details.
- Removing a person's access ends their active sessions on web and mobile within 1 minute.
- One exception to a manager seeing only their own sites: the schedule may say that a person is working at another site, with the times and hours, never the site's name (D40).

* Nobody can change their own access role, or approve, correct or override anything on their own record: their own requests, clock times and timesheet go to another manager or an admin (section 21).

### Acceptance criteria

- A manager scoped to Site A who opens a Site B link gets a not-found page, sees no Site B data, and the attempt is logged.
- A worker's API calls cannot return another worker's absence reasons, pay rate, phone number or email, whatever IDs are sent.
- A person in two companies sees only the selected company's data, and switching company reloads all cached data.
- A client viewer cannot reach any page outside the client portal, including by typing admin URLs.

## 4. Tenancy, record codes, labels and data model

Every company is an isolated tenant with its own code, and every record it owns carries that code plus a code of its own, so any record can be traced to its company.

### Company and record codes

- Each company gets a 6-character company code at sign-up, from an alphabet with no look-alike characters (no 0/O or 1/I/L), e.g. `K7QX3M`. It never changes.
- Each record gets a readable code: company code, type prefix, sequence number. Example: `K7QX3M-SH-000482` is shift 482 of company K7QX3M.
- Codes appear on detail pages, in exports and in support search. Internal IDs stay UUIDs; codes are never used for access checks.

| Record | Prefix | Example |
| --- | --- | --- |
| Site | SI | K7QX3M-SI-0003 |
| Client | CL | K7QX3M-CL-0012 |
| Position | PO | K7QX3M-PO-0007 |
| Person (in this company) | PE | K7QX3M-PE-0141 |
| Shift | SH | K7QX3M-SH-000482 |
| Request (pickup, swap, release, time off) | RQ | K7QX3M-RQ-001920 |
| Clock event | CE | K7QX3M-CE-010388 |
| Timesheet | TS | K7QX3M-TS-000233 |

### Configurable labels

Companies rename a fixed list of terms; the database and logic never change.

- Renameable terms: company, client, site, position, worker, manager, shift, open shift, schedule, availability, time off, clock in, clock out, coverage, contract.
- Each term stores a singular, a plural and a short form (e.g. Wellbeing Specialist / Wellbeing Specialists / WBS). Up to 30 characters each.
- Labels apply everywhere: screens, push, SMS, email, calendar event titles, CSV headers and PDFs.
- Not renameable: states such as Draft, Published, Pending, Approved, and access role names. This keeps support and help content usable. No label may equal one of these words, except that the manager term may be called Manager and the worker term Worker, as in Appendix B.
- Industry presets set labels at sign-up (Appendix B). An empty label falls back to the default.

Acceptance criteria:

- Renaming Worker to Officer changes every screen, notification, export header and calendar event title within 1 minute, for new content.
- Counts use the plural form when the number is not 1 ("1 Officer", "3 Officers").
- A label with HTML or script characters is shown as plain text everywhere.

### Core data model

Every table carries the company ID. A shift is the demand; assignments are who works it, so a split never duplicates the shift.

Everything sits inside one company; a shift is filled by one or more assignments.

```mermaid
flowchart TB
  subgraph Company["Company: the tenant; every record carries its code"]
    Client["Client (optional)<br/>Only when staffing for clients"]
    Site["Site<br/>Time zone, contract, geofence"]
    Shift["Shift<br/>Demand: position and time"]
    Assignment["Assignment<br/>Who works it; several if split"]
    Requirement["Requirement<br/>People per position per time window"]
    Position["Position<br/>Job the shift needs; required qualifications"]
    Worker["Worker<br/>Holds positions, joins sites"]
    Client -->|has sites| Site
    Site -->|holds shifts| Shift
    Shift -->|filled by 1 or more| Assignment
    Site --- Requirement
    Requirement --- Position
    Position -->|each shift needs one position| Shift
    Worker -->|works| Assignment
    Worker -->|holds 1 or more| Position
  end
```

A reassignment or split changes assignments under the same shift, so coverage and reports never count a shift twice.

| Entity | Key fields | Rule |
| --- | --- | --- |
| Company | code, name, country, default time zone, locale, plan, settings | Root of tenancy |
| Person | name, email, phone, language, notification preferences | Login identity only; holds no company data |
| Membership | person, company, access role, site scope | One person, many companies |
| Worker profile | membership, positions, sites, employment type, usual days, hours a week, custom fields | One per company |
| Client | name, contacts, client viewers | Optional for every company; may be labelled sub company |
| Site | client (optional), name, address, map pin, time zone, location check settings | IANA time zone, e.g. Europe/Dublin |
| Contract | site, valid from, contracted hours per day, week or month, distinct-worker target | Effective-dated; never edited backwards |
| Position | name, colour, sites, required qualifications, pay rate (v1.1) | Archived, never deleted, once used |
| Qualification | worker, type, issuer, number, expiry, verified by | Expired means ineligible |
| Staffing requirement | site, position, weekdays or date, start, end, people needed, effective from | Measured per time window |
| Shift | site, position, start and end (UTC), break rule, notes, state | Keeps its identity through every change |
| Assignment | shift, worker, start, end, state | Several per shift after a split |
| Schedule revision | site, period, published at, published by | Workers see the last published revision |
| Request | type, shift(s), requester, state, decided by, timestamps | Pickup, swap, release, time off |
| Absence | worker, start, end, type, visibility | Belongs to the worker, not a site |
| Availability | worker, weekly pattern, date exceptions, slots, site | Guide only |
| Clock event | worker, shift, site, time, type, location result, source, correction lineage | Raw times kept unchanged |
| Timesheet | worker, pay period, approved hours, premium hours owed, state | Locked once approved |
| Rule set | scope, preset, rule values, mode, effective from | Versioned |
| Notification | event, recipient, channel, delivery state | Sent once per event and channel |
| Audit event | actor, action, record, before, after, time | Append-only |
| Subscription | plan, price units, counts, state | Linked to the billing provider |

## 5. Setup: sign-up, presets, sites, contracts, positions and people

A new company goes from sign-up to a published first schedule without help from the platform team.

### 5.1 Sign-up and onboarding

- The owner signs up with email and password, or Google or Microsoft sign-in, and verifies their email with a six-digit code. Only employers sign up; everyone else joins from an invite (D36).
- The company set-up page asks for the owner's name with the company's details. From Release 6 it also holds the data processing agreement, which can't be skipped and is never ticked in advance.
- A setup checklist walks through: company name, country and time zone; industry preset; first site; positions; invite people or import a CSV; first shift template; first schedule. Every step can be skipped and resumed.
- Trial: 14 days, all features, no card (proposed).
- Everyone signs in with a password, then a six-digit code sent to their email on a new device, which is remembered for 30 days (D34). There is no authenticator app (D35).
- Someone already signed in who opens a signed-out page goes to their own first page.

Acceptance criteria:

- A company code is created at sign-up and shown in company settings.
- In usability testing, a new owner publishes a first week for one site in under 30 minutes.
- An email already registered is offered sign-in, or a second company under the same login.

### 5.2 Industry presets

A preset is a starting point: labels, sample positions, shift templates, working-time preset, default pickup rule and default position-override mode (Appendix B). Changing preset later asks before overwriting anything the company has edited. Presets at launch: General, Hospitality, Retail, Care and healthcare, Security, Cleaning and facilities, Staffing agency.

### 5.3 Sites and clients

- Company setting "We staff sites for clients" turns the client layer on. When off, client fields and the client portal are hidden. Nothing is deleted, and turning it on again brings each site's client back.
- Site fields: name (unique within the company), client, address, map pin (Release 3, D42), time zone (starts as the company's; suggested from the address once there are pins), location check settings (section 9), managers, positions used here.
- A site with future shifts can't be archived until they are moved or removed. In Release 1 an archived site, client or position can't be brought back, and the dialog says so first.
- For a company in Ireland the postcode field is called Eircode.
- Two different companies can each have a site called "Main Site".
- Changing a site's time zone when future shifts exist asks whether to keep their local clock times (default) or their exact moments in time, and shows how many shifts change.

### 5.4 Contracts (client layer only)

- Per site: contracted hours per day, week or month; optional minimum number of different workers per month; valid from date.
- Changes apply from today or a future date only. History is kept, so past reports never change (carried from the prototype).
- Acceptance: a contract change from 1 March leaves every February figure unchanged in screens and exports.

### 5.5 Staffing requirements

- Per site and position: people needed in a time window on chosen weekdays or a specific date. Example: 2 security officers, 18:00 to 06:00, Monday to Friday.
- Windows can cross midnight. Requirements are effective-dated like contracts.
- "No requirement" is a valid state; coverage for that site is then shown as Not measured.
- Requirements drive coverage (section 12), automatic cover finding (section 14) and the v2 automatic draft.

### 5.6 Positions and qualifications

- Admins create positions: name, colour (one of ten, D43), sites where used (default all: every site is ticked on a new position, and every position on a new site), required qualifications, pay rate (v1.1).
- Handover minutes per position (default 0, up to 60). When a shift in the position starts while another shift in the same position at the same site is ending, the overlap, up to that many minutes, is handover. It counts as worked and paid time for the incoming worker but is left out of the client's contracted hours (section 12.2). Coverage needs no change, because overlapping shifts only raise the headcount in a slice. A change applies to shifts saved afterwards; past reports stay as they were.
- A worker holds one or more positions. Every shift has exactly one position.

Eligibility rule. One shared check decides whether a worker can be given, offered, notified about or can claim a shift. It is used by direct assignment, open shift offers and notifications, claims, swaps, drag and drop, copy and paste, reassign and split, automatic cover and the automatic draft. A worker is eligible when all of these hold:

1. They hold the shift's position.
2. They belong to the shift's site.
3. Their account is active.
4. They have no approved time off overlapping the shift.
5. They have no overlapping shift at any site.
6. Every qualification the position requires is valid for the whole shift.
7. No working-time rule in Block mode would be broken (section 13).

Position override. Set company-wide, and admins can override it for individual sites: Block (proposed default) or Allow with reason.

- Block: the manager cannot assign someone without the position. The error offers "Add this position to \[name\]", which is itself logged.
- Allow with reason: the manager confirms with a reason; the shift is flagged "Outside position" on the schedule, in coverage and in the audit log.
- In both modes: never allowed for a position that requires a qualification, and open shift offers and notifications never go to people without the position.

Other rules:

- Removing a position from a worker who has future shifts in it lists those shifts and asks the admin to reassign or keep each one. Kept shifts are flagged.
- Positions in use are archived, not deleted. Archived positions cannot be used on new shifts and stay in reports.
- Qualifications are a module the company turns on or off. When off, no qualification fields, reminders or eligibility checks appear anywhere. The Security preset turns it on.
- Qualifications can be imported by CSV through the import wizard (section 5.9). Sync from HR systems follows in v1.1, with the HR system as the master copy.
- Each qualification type is set by an admin to Required (an expired or missing one makes the worker ineligible) or Record only (dates are kept and reminders sent, but nothing is blocked). Setting every type to Record only turns the checks off. The Security preset sets the SIA or PSA licence to Required; changing it shows the admin that the employer is liable for unlicensed officers on duty.
- Qualifications: type (company-defined list), issuer, number, issue and expiry dates, optional document, verified by and when. Reminders go to the worker and admins 30 and 7 days before expiry, and again on the day it expires, listing the upcoming shifts it affects.
- When a Required qualification expires, the worker cannot be assigned or pick up a shift that needs it. Shifts already assigned are flagged for the manager, not removed automatically, and the worker cannot clock in to them until the renewal is verified.
- A worker renews by uploading the new document and expiry date. Their profile shows Renewal waiting for check, and they stay ineligible until an admin verifies it. An admin who enters a renewal themselves is recorded as its verifier, and cannot verify their own.

Acceptance criteria:

- An open Nurse shift notifies only workers holding Nurse at that site, and a Care assistant cannot claim it through the app or the API.
- A worker whose licence expires on 10 May is ineligible for a shift ending after that date, and the shift editor says why.
- A worker whose Required licence has expired cannot pick up an open shift that needs it, and cannot clock in to a shift that needs it.
- A renewal the worker uploads does not restore eligibility until an admin verifies it.
- A Record only qualification that has expired sends reminders but blocks nothing.
- Archiving a position used last month leaves last month's reports unchanged.
- With handover set to 15 minutes, a night shift 18:00 to 06:00 and a day shift 05:45 to 18:00 at the same site: the day worker's timesheet shows 12 h 15 min, and the site's contract report counts 12 h for the day shift.
- A shift with no shift in the same position at the site ending during its first minutes has no handover taken off.
- With handover at 0, the default, every report gives the same figures as before the setting existed.

### 5.7 People

- Add people by invite (email or SMS link, single use, expires after 7 days) or CSV import.
- CSV import shows a preview with row-level errors before anything is saved. Columns: name, email, phone, positions, sites, employment type, hours a week, usual days, custom fields.
- Worker profile: employment type (full-time, part-time, casual, contractor; fixed names in Release 1, D44), usual days, contracted hours a week, optional maximum hours a week, sites, positions, qualifications, custom fields.
- Someone deactivated in every company they belonged to sees a page that says so when they sign in, with Sign out only (D37).
- Deactivating keeps history. A person with future published shifts cannot be deactivated until those shifts are reassigned (carried from the prototype). Their future draft shifts stay, with nobody in them.
- Erasure requests anonymise the person while keeping audit facts (section 18).

### 5.8 Custom fields

- Admins add fields to people, sites, shifts and clients. Types: text, number, date, dropdown, yes/no, file.
- Per field: required or not, visible to the worker, editable by the worker, included in exports.
- Up to 30 custom fields per record type. In v1 they can be filtered and exported but do not drive scheduling logic.

### 5.9 Switching from other tools

A company moving from When I Work, Deputy, RotaCloud or a spreadsheet imports its data in one sitting, and no worker is told anything until a manager publishes.

- Accepted files: CSV (comma or semicolon separated, UTF-8) and Excel (.xlsx), up to 20 MB and 50,000 rows each. Several files can make up one import, because some tools cap their exports.
- Records: people (section 5.7), sites, positions, shift templates, upcoming shifts both assigned and open, time off and availability.
- Not imported: past shifts, timesheets and pay. Fields the product has no use for, such as pay rates, bank details and national insurance numbers, are discarded on import and never stored.
- Steps: choose the source, upload files, check the column mapping, map each source location to a site and each role to a position, review a preview with errors per row, then import. Mappings are saved for reuse, and ready-made mappings for When I Work, Deputy and RotaCloud come with the product.

| Imported | Lands as | Rule |
| --- | --- | --- |
| People | Worker profiles, not yet invited | Matched to existing people by email, then mobile number. Invites go out only when the owner chooses. |
| Locations, job sites | Sites | Each needs a time zone, and a client where the client layer is on, before shifts are imported into it. |
| Roles, positions | Positions | Each source value is mapped to a position or creates one. Qualification requirements are set before shifts are imported. |
| Shift templates | Shift templates | Times are kept in the site's time zone. |
| Upcoming shifts | Draft shifts, marked Imported | Nothing is published and no worker is told until a manager publishes, even for shifts published in the old tool. |
| Unassigned shifts | Open shifts, as drafts | Offered to workers only once published. |
| Time off | Approved time off | Sick leave arrives as a sensitive type, shown to colleagues as Unavailable. |
| Availability | Weekly availability | A guide only, like availability entered by hand. |

- Every imported shift goes through the eligibility rule (section 5.6) and working-time rules (section 13). A shift that fails still imports, flagged Needs review, and cannot be published until it is fixed.
- Times are read in the site's time zone. A time inside a daylight saving change is flagged for the manager to confirm.
- Importing the same file again updates the shifts it created instead of duplicating them.
- An import can be undone as one batch for 7 days, as long as none of its shifts has been published.
- Every import is written to the audit log with the file name, who ran it and the counts. The uploaded file is deleted when the import completes.

Acceptance criteria:

- Importing a When I Work schedule export creates draft shifts only, and no worker is notified until a manager publishes.
- An imported shift for an officer whose licence has expired is flagged Needs review and cannot be published.
- Importing the same file twice leaves one copy of each shift.
- Undoing an import within 7 days removes every record it created and nothing else.

## 6. Schedule builder

Managers build each site's schedule as a draft and publish it; workers only ever see the last published version.

A shift moves left to right; cover requests and open shifts loop back to Published.

```mermaid
stateDiagram-v2
  direction LR
  state "Draft: managers only" as Draft
  state "Published: worker notified" as Published
  state "In progress: schedule locked" as InProgress
  state "Completed: hours recorded" as Completed
  state "Approved: timesheet locked" as Approved
  state "Cover requested: worker still on the shift" as CoverRequested
  state "Open: offered to eligible workers" as Open
  state "Unfilled at start: manager alerted" as Unfilled
  Draft --> Published: publish
  Published --> InProgress: clock in
  InProgress --> Completed: clock out
  Completed --> Approved: approve
  Published --> CoverRequested: can't make it
  CoverRequested --> Published: covered or withdrawn
  Published --> Open: absence or release
  Open --> Published: claimed or assigned
  Open --> Unfilled: start passes
```

A shift keeps one identity through all of these states, and each state change is written to the audit log.

### Carried from the prototype

- Week and month views per site, an Open shifts row at the top, times in the site's time zone with its abbreviation.
- Draft states (Draft, Changed, Removed) and a single Publish or Discard for the visible period, with a count of unpublished changes.
- Shift templates per site or for all sites; built-in time-off templates.
- Copy week and paste into another week as drafts, skipping anything that can't be scheduled.
- Drag to move, Alt or Option to copy, drag onto Open shifts to release, drag an open shift onto a worker to assign.
- Weekly hours per worker, scheduled hours per day (against contracted hours from Release 4, D38), people on shift against people needed.
- CSV shift list and PDF calendar exports, with or without unpublished changes.

### New in this product

- Group the grid by worker (default) or by position. Filter by position. Someone working a position they don't hold, by an override, also shows under that position for the weeks they work it. Shift chips carry the position's colour and name.
- A coverage strip under each day shows needed against scheduled per position and time window (section 12).
- Shift form: position (required), worker or open, date, start, end, unpaid break or break rule, notes, and Quantity for open shifts ("3 open Server shifts").
- Saving checks the eligibility rule and working-time rules, and shows availability as a guide ("available", "partly available", "not available", "not set").
- Before publishing, a summary lists adds, removals and changes, and who will be notified. Publishing is all or nothing.
- Each affected worker gets one notification per publish, and connected calendars update (section 10).
- If a change falls inside a minimum-notice rule, the manager sees the warning before publishing (section 13).
- Undo for the last 20 draft actions.
- Every drag action has a keyboard and menu alternative ("Move to…", "Assign to…", "Release").
- Multi-select shifts to assign, delete or move in one action.
- v1.1: repeating rota patterns (e.g. 4 on 4 off, 2-2-3) per worker or position, generated as drafts for a chosen number of weeks.

* Gap-first assigning: selecting an unfilled requirement or an open shift lists the eligible workers, ranked as in cover finding (section 14); one more click assigns. It works the same on web and mobile (section 19).
* A published shift locks when it starts. From then on only attendance corrections change the record (section 21).

### Acceptance criteria

- A worker opening the app while a manager edits drafts sees only the published version, unchanged.
- If two managers edit the same shift, the second save is refused with "This shift changed since you opened it" and a refresh option.
- Pasting a week skips ineligible shifts and lists each skipped one with its reason.
- Publishing 1,000 changes either completes fully or changes nothing, and sends no notifications on failure.

### Edge cases

- A shift crossing midnight belongs to its start date in every view, total and export.
- A night shift across a daylight-saving change is 7 or 9 hours long, not 8; length always comes from UTC.
- A start time that does not exist locally (clocks go forward) is refused; an ambiguous time (clocks go back) asks which one.
- A worker at two sites with overlapping shifts is caught by the clash check, whichever site's grid is open.

## 7. Shift changes

Every change of who works a shift goes through one of five flows: open shift pickup, can't make it, report absence, swap, or manager reassign. Each is logged with who started it, who decided, and how long cover took.

### 7.1 Open shifts and pickup rules

- Open shifts come from: a manager posting one, a release, an absence report, a no-show, or the uncovered part of a split.
- Only eligible workers (section 5.6) see an open shift or are notified about it: same site, holding the position.
- Pickup rule, set per company and overridable per site:
  - Manager approves (default): workers request, a manager picks one.
  - First claim wins: the first eligible worker to claim gets it straight away.
  - Collect then rank: claims are collected until a deadline, ranked (fewest hours this week, no overtime, availability fit), and the manager confirms the top one or it is assigned automatically.
- Two claims at the same moment resolve to exactly one winner; the other worker sees "Already filled".
- An open shift still unfilled at its start is marked "Unfilled at start" and the manager is alerted. If the site allows it, the remaining hours stay claimable.

### 7.2 Can't make it

A worker taps "Can't make it" on a published future shift. Company setting decides what happens next:

Early notice keeps the worker responsible; late notice or sickness releases the shift. Default mode shown.

```mermaid
flowchart TB
  A["Worker can't work a shift"] --> B{"24 hours or more away?"}
  B -->|yes| C["Can't make it<br/>Offered to eligible colleagues;<br/>worker stays on the shift"]
  B -->|"no, or sick or emergency"| D["Report absence<br/>Worker released at once;<br/>managers get push and SMS"]
  C --> E{"A colleague takes it?"}
  E -->|yes| F["Covered<br/>Shift moves to the colleague; both told"]
  E -->|no| G["Not covered<br/>Worker still responsible;<br/>alerts 12 h before start"]
  D --> H["Open shift<br/>Cover search starts if switched on"]
```

The diagram shows the default mode, Stay responsible until covered.

| Mode | What happens | Default |
| --- | --- | --- |
| Stay responsible until covered | The shift is offered to eligible workers at once but stays on the worker's schedule, marked "Cover requested – you're still on this shift". When someone is confirmed, it moves to them. | Yes |
| Needs manager approval | A manager approves or declines first. On approval it becomes open, and the worker stays responsible until covered. | No |
| Instant release | The shift leaves the worker's schedule immediately and becomes open. | No |

- Cutoff: workers can use "Can't make it" until 24 hours before the start (company setting). Inside the cutoff, workers see only "Report absence".
- The cutoff limits workers only. Managers and admins can reassign, split or release any shift at any time, including inside the cutoff and after it has started.
- A reason is optional and never shown to colleagues.
- The worker can withdraw the request until someone takes the shift.
- If nobody has taken it a set time before the start (default 12 hours), the worker and the manager are alerted, and automatic cover finding starts if switched on (section 14).
- The manager is told about every release request when it is made.

### 7.3 Report absence

For sickness or emergencies, including inside the cutoff.

- The worker picks a category (Sick, Emergency, Other) and can add a note. Category and note are visible only to people with the absence-reasons grant.
- Site managers are alerted by push and SMS immediately. The worker is released from the shift.
- The shift becomes open and automatic cover finding starts, if switched on.
- A part-day absence record is created against the worker, not the site.
- Managers can record an absence on a worker's behalf, for example after a phone call.

* Report absence is offered from 48 hours before the start (company setting). An absence known earlier goes through a time-off request, so it cannot be used to skip the Can't make it rules.

### 7.4 Swaps

- A worker offers their shift to a named colleague, or proposes a trade for one of that colleague's shifts.
- The colleague accepts. Then a manager approves, if the site requires approval (default on).
- Both workers must pass the eligibility rule for the shift they receive, checked at proposal and again at approval.
- On completion both workers are notified and calendars update. Unanswered swaps expire at the earlier shift's start.

### 7.5 Reassign and split (manager)

Carried from the prototype: a reason is required (company-editable list), the shift goes to one worker or is split across up to 6 with time segments, uncovered time is shown, and leave can be recorded for the original worker. The change takes effect at once and everyone involved is notified.

Change from the prototype: the shift keeps its identity and the segments become assignments under it, instead of new shift records.

### 7.6 Shift change log

Carried from the prototype's Shift changes table. Every flow writes one entry: shift, site, position, previous worker, initiated by, how it started, requests received and declined, outcome, new worker or workers with times, reason, decided by, time to fill. Filterable by site, period and change type, and exportable.

### 7.7 Pickup and release limits

Limits stop a worker taking many open shifts and then releasing them (abuse case A3).

- Company setting, on by default: each worker can make at most 5 pickups per calendar week and 3 releases in any 30 days. Admins can change both numbers or turn the limits off, company-wide or per site.
- A pickup is an open shift a worker claims, requests, accepts through cover finding, or receives in a swap. A release is a Can't make it request, in any mode.
- At the limit, the worker's next pickup or release is not refused. It goes to a manager for approval, with the worker's count shown. At First claim wins sites, the claim waits for approval instead of being assigned.
- Report absence is never limited and never counts as a release.
- Actions by managers and admins on a worker's shifts (assign, reassign, split, release) never count towards the worker's limits.
- A release counts when it is made. Withdrawing it does not give the count back.
- A picked-up shift cannot be released through Can't make it inside the cutoff.
- Before confirming, the worker sees how many they have left, for example "2 of 3 releases left".

### Acceptance criteria

- In Stay responsible mode, a release with no taker leaves the original worker on the published schedule, in their calendar and in coverage.
- When a release is taken, the original worker's calendar event is removed and the new worker's added within 2 minutes.
- A swap where one worker lacks the other's position is refused at proposal with the reason shown.
- Approving two requests for one open shift at the same moment assigns one, and the second approver sees the updated state.
- With the default limits, a worker's sixth pickup in a week goes to a manager for approval and is not assigned automatically, even at a First claim wins site.
- A worker who has made 3 releases in 30 days and then reports an absence is released at once, and the absence does not count.
- A manager reassigning a worker's shift leaves that worker's release count unchanged.

### Edge cases

- A worker releases a shift that has an unpublished draft change: the release applies to the published version and the draft is dropped, and the manager is told.
- A manager edits a shift's time while a release request is open: the request is cancelled and the worker is asked again.
- A worker who claims an open shift then gets approved time off for that day: the time-off approval lists the clash first.

## 8. Availability and time off

Availability tells managers when a worker can work and guides scheduling; approved time off blocks scheduling.

### Availability

- Workers set a weekly pattern plus date exceptions, with several time slots per day and, for multi-site workers, a site per slot (date calendar carried from the prototype).
- A day with nothing set is shown as "Not set", never as available.
- Company setting for scheduling outside availability: Show only, Warn (default), or Block.
- Optional lock: availability for a period cannot change within a set number of days before its schedule is due to publish.

### Time off

- Workers request time off: type (company list, e.g. Annual leave, Sick leave, Unpaid, Other), all day or part of a day, optional note.
- Managers approve or decline. Approving lists any shifts that overlap and asks the manager to release or reassign each one first.
- Approved time off blocks only the hours it covers. A morning appointment does not block an evening shift.
- Types marked sensitive (Sick leave by default) show to colleagues and client viewers only as "Unavailable". The type and note are visible only with the absence-reasons grant.
- Time off belongs to the worker and counts once, however many sites they work at (fixes the prototype's site-owned leave).
- Managers can record time off directly, including for past dates.
- v1.1: leave balances with optional accrual, and blackout dates that need extra approval.

### Acceptance criteria

- A worker with no availability set appears as "availability not set" in every picker and is never ranked as available.
- Approved part-day time off from 09:00 to 12:00 lets the worker be assigned a 14:00 shift, and blocks a 10:00 shift.
- A colleague viewing the schedule sees "Unavailable" for a sick day, with no type or note in the screen, the API or exports.

### Edge cases

- A time-off request spanning a daylight-saving change counts hours from UTC.
- A worker withdraws an approved request: shifts released because of it are not restored automatically; the manager is told.

## 9. Time and attendance

Workers clock in and out from the app, each site decides whether location is checked, and managers approve timesheets that export to payroll.

### 9.1 Clock in and out

- Primary on the mobile apps; also available on web.
- Thresholds carried from the prototype, set per company and overridable per site: earliest clock-in (default 30 minutes before start), late grace (5), missed clock-in alert to the worker (5 after start) and the manager (15 after), early or late clock-out tolerance (15), missed clock-out (60 after end).
- Clocking in with no shift is recorded as unscheduled time for a manager to approve (carried from the prototype).
- Breaks: company or site break rules (e.g. 30 minutes unpaid after 6 hours). Workers tap Start break and End break, or the company uses automatic deduction. Elapsed time and payable time are stored separately.
- Offline: the app records the event with device time and the location result, and sends it when back online. Server time is the record; events sent more than 5 minutes late, or with device clocks more than 2 minutes out, are flagged.

* Each worker's app is registered to one device at a time. A new device needs re-verification and notifies the worker and their manager.
* Sites with a location check accept clock events only from the mobile app; the web clock is switched off for those sites. Web and mobile launch together (D25), so paying customers never clock in from a browser at these sites. During pilots, before the apps ship, these sites accept clock events from a phone's browser, which cannot detect fake locations; only Flag mode is offered until then.
* Identity check at clock-in, on by default where the location check is on: the mobile app asks the phone to confirm its owner with Face ID, a fingerprint or the phone's passcode. The phone does the check; the product receives only a pass or fail and never holds face or fingerprint data.
* When a device is registered, the app ties a key to the faces and fingerprints enrolled on the phone at that moment. If a face or fingerprint is added later, the key stops working and clock-in is blocked until a manager re-approves the device.
* The identity check is set for the whole company, with overrides per client.
* Face matching against a photo enrolled at setup is not offered in v1.0: it is biometric recognition, which would need each worker's explicit consent and an alternative for those who refuse.

### 9.2 Location check per site

Each site chooses whether location is checked at clock events, and what happens when the worker is outside the area.

| Setting | Options | Default |
| --- | --- | --- |
| Location check | Off, On | Off |
| Site area | Map pin plus radius, 50 to 1,000 metres. The admin places the pin on a map, with the radius drawn as a circle; coordinates are never typed. | 150 metres |
| When outside the area | Flag, Block (Block from launch, when clock-ins come only from the mobile app) | Flag |
| When location can't be confirmed (permission denied, no fix within 15 seconds, accuracy worse than the radius) | Flag, Block | Flag |
| Keep exact coordinates for | 0 to 90 days | 30 days |

- Location is read only at clock in, clock out and break events. The app never tracks in the background.
- Stored per event: inside or outside, distance from the pin in metres, GPS accuracy in metres, time. Exact coordinates are deleted after the retention period; the result and distance are kept.
- Flag mode lets the worker clock in and marks the record "Outside site (420 m)" or "Location not confirmed" for the manager.
- Block mode refuses with the distance shown and "Ask your manager to clock you in". The manager can clock them in with a reason.
- Before the first permission prompt, workers see a plain notice: what is checked, when, and how long it is kept.
- An admin turning location checks on must confirm the company has assessed it and told its workers, with a DPIA template link. Irish guidance treats a simple check-in as far easier to justify than continuous tracking, and expects a DPIA where monitoring is systematic ([Law Society Gazette](https://lawsociety.ie/gazette/top-stories/2026/march/hard-limits-on-a-bosss-right-to-track-workers)).
- Faked locations are detected in the mobile app: mock-location apps on Android, and locations the system marks as simulated on iOS. A detected fake is blocked at Block sites and flagged at Flag sites. A web browser cannot detect them.
- A clock event from a rooted Android phone or a jailbroken iPhone is flagged at every site, because those devices can hide a faked location.
- v1.1 alternatives per site: a rotating QR code posted on site, a shared tablet with PINs, a site network check.

### 9.3 Exceptions

Carried from the prototype: No-show, Missed clock-in, Late clock-in, Early clock-out, Late clock-out, Missed clock-out, Unscheduled. New: Outside site, Location not confirmed, Recorded offline, Outside position. Each shows as a badge on the schedule and attendance list and can be filtered and exported.

### 9.4 Corrections

- Managers correct times with a mandatory reason. The original times, the author and the reason are kept (carried from the prototype).
- Exceptions are recalculated after a correction.
- The worker is notified of the corrected times and can respond "I disagree" with a note, which goes to the manager.

### 9.5 Timesheets and payroll export

- One timesheet per worker per pay period. Company setting: weekly, fortnightly, four-weekly or monthly.
- Shows scheduled, clocked, break and approved hours, plus premium hours owed under any late-change rule (section 13).
- Managers approve per worker or in bulk. Approved periods lock. A change after locking needs an admin and is added as an adjustment line.
- Export: one CSV export where an admin chooses the columns, their names, their order, the date and time format and the worker ID field, and saves the layout as a template. A company can keep several templates. Only approved hours are exported, and each export records who ran it and when.
- A shift with no clock-out shows "estimated" hours up to the scheduled end, and is never exported until a manager corrects it.

### Acceptance criteria

- With location checks off, no location permission is ever requested on that site's clock events.
- In Flag mode, a worker 420 metres away clocks in successfully and the manager sees "Outside site (420 m)".
- A worker who denies location permission at a Block mode site cannot clock in and is told how to get help.
- Exact coordinates older than the site's retention setting are deleted from the database, and leave backups once the backup retention period passes.
- A missing clock-out never counts towards verified delivered hours in reports or exports.

### Edge cases

- A worker clocks out after leaving the site: flagged outside, and the manager can accept the flag in bulk.
- A large campus needs a 1,000 metre radius; anything larger is refused and the admin is told to add a second site area (v1.1).
- A night shift's clock-out lands after a daylight-saving change: hours come from UTC and both times show with their abbreviations.

## 10. Calendar sync

Workers can connect a Google or Microsoft calendar in v1 so published shifts appear and update on their own; anyone else uses a private calendar link.

### How it works

| Calendar | Method | Update speed |
| --- | --- | --- |
| Google | Sign in with Google; the app creates a separate "Shifts" calendar in the worker's account and writes only there | Within 2 minutes of a change (target) |
| Microsoft (Outlook, Microsoft 365) | Sign in with Microsoft; the app creates a "Shifts" calendar through Microsoft Graph and writes only there | Within 2 minutes of a change (target) |
| Apple and other apps | Private calendar link (ICS) the worker subscribes to | Depends on the calendar app's own refresh schedule |

- The app writes to its own "Shifts" calendar and never reads the worker's personal events. On Google, the `calendar.app.created` scope covers exactly this: creating a secondary calendar and managing events on it ([Google Calendar API scopes](https://developers.google.com/calendar/api/auth)).
- A worker connects one direct calendar (Google or Microsoft). The private link is always available as well.
- The private link carries a secret token. The worker can regenerate it, which stops the old link working.

### What syncs

- Published shifts assigned to the worker, including their part of a split shift.
- Approved time off, if the worker turns it on (default off).
- Never drafts, never open shifts, never other people's shifts.
- Event title uses the company's labels: "\[Position\] · \[Site\]". Time in the site's time zone; location is the site address; description holds the shift notes and a link to the shift in the app.
- Each assignment has a stable event ID, so a moved shift updates its event instead of creating a second one.
- Reassigned, released, swapped away or cancelled shifts delete their event.

### Reliability

- Changes go through a queue with retries and back-off, and never create duplicate events.
- If the worker revokes access or the token expires, sync pauses, the worker is told by push and email, and the app offers to reconnect.
- Disconnecting removes the "Shifts" calendar and revokes the token.

### Release prerequisites

- Google: the app must pass Google's OAuth verification before the public can connect, including a demo video and scope justification ([sensitive scope verification](https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification)). Google states this typically takes 3 to 5 business days.
- Microsoft: complete publisher verification. Without it, users in many organisations cannot consent to a multi-tenant app requesting calendar access. It needs a verified Microsoft partner account and a publisher domain that matches ([publisher verification](https://learn.microsoft.com/en-au/entra/identity-platform/publisher-verification-overview)).
- Some customer organisations block third-party calendar access by policy; their workers fall back to the private link.

### Acceptance criteria

- Publishing a new shift creates the event in a connected Google or Microsoft calendar within 2 minutes.
- Moving that shift by an hour updates the same event; no second event appears.
- A shift reassigned to someone else disappears from the first worker's calendar and appears in the second's.
- After disconnecting, the "Shifts" calendar no longer exists in the worker's account.

### Edge cases

- A worker living in a different time zone from the site sees the event at the correct moment, converted by their calendar.
- A shift crossing midnight appears as one event across two days.
- A worker removed from the company has their direct sync disconnected and their private link disabled immediately.

## 11. Notifications

Workers get push notifications first, SMS for urgent cover and absence alerts, and email as a record; every message uses the company's labels and the site's local time.

SMS is the product's largest running cost, so its use is kept to what needs it:

- Sign-in codes go by email only, never SMS (D34). On a registered device workers stay signed in.
- Shift alerts, open shifts and reminders go by push and email. SMS is sent only for urgent cover and absence alerts, and in later cover waves when a push has gone unseen.
- All SMS goes through one sending service in the backend, so the provider can be changed without touching features. Every message is logged with its cost and company, for the SMS spend report.

### Channels

| Channel | Used for | Notes |
| --- | --- | --- |
| Push (iOS, Android) | Everything time-sensitive | Primary channel for workers |
| In-app inbox | Every notification | Kept for 90 days |
| Email | Schedule changes, approvals, summaries, account events | The record; the prototype's email log carries over for admins |
| SMS | Absence reports, unfilled cover escalations, later cover-finding waves | Company setting; monthly SMS allowance per plan |

### Rules

- Each business event produces at most one message per channel per recipient, even when a job is retried.
- A publish with several changes for one worker sends one combined message.
- Workers choose channels per category, except mandatory categories (shift assigned, changed or removed; release outcome; time-off decision).
- Quiet hours for non-urgent messages in the worker's own time zone (default 22:00 to 07:00). Urgent cover requests ignore quiet hours only if the worker opted in.
- Times always show the site's time zone abbreviation, e.g. "Tue 9 Dec, 6:00 PM GMT".
- Delivery state (sent, delivered, failed) is stored and visible to admins; failed pushes fall back to email.
- Until the mobile apps ship in Release 5, a push marked urgent goes by SMS and any other push by email; the in-app inbox carries every message from Release 1.
- Every push, SMS and email names the company, because one person can work for two companies (D31).
- Every worker gets a reminder 25 hours before each shift, which they can't turn off (NOT-10). That is one hour before the default Can't make it cutoff, so a worker who can't go still has that option. A reminder that would fall in quiet hours goes just before they begin. A shift assigned or picked up less than 25 hours before it starts gets no separate reminder.
- Every message's trigger, channels, timing, release and exact wording is in the [notification spec](NOTIFICATIONS.md) (`docs/NOTIFICATIONS.md`). Appendix A is the short list; where they differ, the spec wins.

### Acceptance criteria

- A notification job that runs twice after a crash sends one message, not two.
- A worker with push disabled at the phone level still receives mandatory notifications by email.
- Renaming "Shift" to "Duty" changes the wording of every new notification.
- A worker with a shift starting at 18:00 on Tuesday gets a reminder at 17:00 on Monday, in the site's time zone; a shift assigned at 09:00 on Tuesday for 18:00 that day gets none.

## 12. Coverage, client portal and reports

Coverage is measured per site, per position and per time window, so a site that needs two people at once all evening shows short even when two people each worked half of it.

### 12.1 Coverage calculation

1. Take every staffing requirement in force at the site for the period (section 5.5).
2. Split time at every requirement boundary and every assignment start and end.
3. In each slice, count distinct workers with a published assignment in the required position. A person counts once even if they have overlapping records.
4. Shortfall in a slice = people needed minus people counted, if positive, multiplied by the slice length.
5. Planned coverage uses published assignments. Delivered coverage uses clocked-in time.

Worked example. The site needs 2 officers from 18:00 to 02:00. Ana works 18:00 to 22:00 and Ben works 22:00 to 02:00. Every slice has 1 of 2 people, so the site is short all evening: 8 hours of shortfall. The prototype's daily headcount would have shown this as covered (2 of 2).

Rules:

- Drafts and open shifts never count. Assignments flagged "Outside position" are shown separately and never count for a position that requires a qualification.
- Day status: Covered (no shortfall), Short (some slice is 1 person short), Critical (some slice is 2 or more short), Not measured (no requirement), Not scheduled yet (after the last published day). Colours carry over from the prototype: amber for short, red for critical.

### 12.2 Hours against contract (client layer)

Carried from the prototype: contracted hours for the period, scheduled hours, hours due so far (to the end of yesterday), hours worked so far, worked against due, distinct workers against the monthly target. Contracts are effective-dated, so a mid-month change splits the month.

Handover minutes (section 5.6) are taken out of scheduled hours and hours worked in this report. Without that, a 24-hour site with two 15-minute handovers a day would show 3.5 hours a week more than the client receives.

Change from the prototype: planned, clocked, approved and estimated hours are kept separate. Only clocked-and-closed or approved hours count as delivered; a missing clock-out shows as estimated.

### 12.3 Dashboards

- Manager: coverage heat map for the next 14 days per site; a to-do list of open shifts, coverage gaps, missing clock-outs, pending requests, rule breaches and sites not published far enough ahead (carried from the prototype's ops dashboard).
- Leadership: site health, delivery against contract, attendance, share of hours covered by others, six-month trends (carried from the prototype). Targets are company settings, not hard-coded.

### 12.4 Client portal

- Admins invite client viewers per client. Viewers see only that client's sites.
- Shows: planned and delivered coverage, hours delivered against contract, days short, released shifts covered before start, distinct workers, six-month trends, monthly PDF and CSV export.
- Never shows: absence reasons, time-off types, pay, contact details, other clients' data.
- Names are hidden by default. A per-client setting shows the full names of workers rostered at that client's sites for today and the next 7 days, for reception and sign-in lists. Nothing else about the worker is shown, and every view is logged.
- Viewers download the monthly PDF themselves. A monthly report email follows in v1.1, with scheduled report emails (section 2).
- The company's logo appears on the portal and its PDFs.

### 12.5 Reports and exports

Attendance, shift change log, coverage by site and day, hours against contract, people (expected against scheduled against worked), leave and cover, timesheets. Named leave reports need the absence-reasons grant, and every view or export is logged (carried from the prototype). CSV is UTF-8; PDFs embed fonts that render any name correctly, such as Zieliński.

### Acceptance criteria

- The worked example above shows 8 hours of shortfall and the day as Short.
- Every figure in an export matches the screen it came from for the same filters.
- A client viewer's export contains no absence types and no data from other clients' sites, and no worker names unless that client's names setting is on.
- Changing a requirement from next Monday leaves this week's coverage unchanged.

## 13. Working-time rules

Rules start from a country preset, can be changed per company and site, and are checked everywhere a shift changes hands, not only when a manager builds the rota. They work on hours and times only; no payroll is involved.

### Rule types

| Rule | Example value | Scope |
| --- | --- | --- |
| Minimum rest between shifts | 11 hours | Company, site, position, employment type |
| Weekly rest | 24 hours in every 7 days | Same |
| Maximum average weekly hours, with reference period | 48 hours over 4 months | Same; per-worker opt-out where the law allows |
| Maximum hours in one week (hard cap) | Company choice | Same |
| Maximum consecutive working days | 6 | Same |
| Maximum and minimum shift length | 12 hours / 3 hours | Same |
| Break required after a number of hours | 15 minutes after 4.5 hours | Same |
| Night work average | 48 hours a week over 2 months | Same |
| Minimum notice to publish or change a schedule | 14 days | Site |
| Late-change premium (US pack) | 1 hour of pay per change | Site |

Each rule has a value, a mode (Warn or Block), a scope and an effective-from date. Rule versions are kept, so past breach reports do not change.

### Country presets at launch

Preset values are starting points and must be reviewed by an employment lawyer before release.

| Preset | Daily rest | Weekly rest | Average week | Breaks | Source |
| --- | --- | --- | --- | --- | --- |
| Ireland | 11 hours | 24 hours in 7 days, after a daily rest | 48 hours, generally averaged over 4 months | 15 minutes after 4.5 hours; 30 minutes after 6 hours (may include the first) | [Workplace Relations Commission](https://www.workplacerelations.ie/en/what_you_should_know/hours-and-wages) |
| United Kingdom | 11 hours | 24 hours a week or 48 hours a fortnight | 48 hours, with individual opt-out | 20 minutes if more than 6 hours | [GOV.UK](https://www.gov.uk/rest-breaks-work/overview), [Acas](https://www.acas.org.uk/the-maximum-hours-an-employee-can-work) |
| EU baseline | 11 hours | 24 hours plus daily rest | 48 hours | Per member state | [Your Europe](https://europa.eu/youreurope/business/human-resources/working-hours-holiday-leave/working-hours/index_en.htm) |

Companies in any other country start from Custom: every rule is off until an admin sets its own values. The terms of service make each company responsible for rules that match its local law. Presets for more countries are added where customers sign up.

### Where rules are checked

- Creating, editing, moving, copying and pasting shifts, and before publish.
- Direct assignment, reassign and split.
- Open shift claims and requests, and manager approval of them.
- Swap proposals and swap approvals.
- Automatic cover finding: Block rules remove a candidate; Warn rules lower their rank.
- The v2 automatic draft.

### Breach handling

- Warn: the person making the change sees what would be broken and confirms with a reason. The reason is logged.
- Block: the change cannot be saved. An admin can override with a reason only if the company allows overrides.
- Workers claiming or swapping see a plain message ("This would leave you less than 11 hours' rest") and cannot override.
- Breaches and overrides appear on the manager dashboard and in a breach report (carried from the prototype's working-time flags).

### US late-change pack (when selling in the US)

As of 2026, Oregon and 10 local jurisdictions have predictive scheduling laws. Most require 14 days' notice, and pay rules vary: Oregon owes one extra hour for added time and half pay for cancelled hours ([Homebase guide](https://www.joinhomebase.com/blog/predictive-scheduling-laws)). The pack:

- Stores each jurisdiction's notice window and premium rules as data, not code.
- Warns the manager before saving a change inside the window, with what is owed ("This change owes Jordan 1 hour of pay").
- Records the premium on the shift change log and the worker's timesheet, and includes it in the payroll export.
- Never calculates or pays wages; amounts are hours unless the company has entered pay rates (v1.1).

### Acceptance criteria

- With an 11-hour Block rule, a worker finishing at 23:00 cannot claim an open shift starting at 07:00, in the app or through the API.
- With the same rule in Warn mode, a manager can assign that shift after entering a reason, and the breach report lists it.
- A shift swap that would put a worker over 48 average hours is checked against both workers' totals.
- Changing a rule from next Monday leaves last month's breach report unchanged.

## 14. Automatic cover finding

When a shift needs cover, the system finds and ranks eligible workers, contacts them in waves until someone accepts, and alerts the manager if nobody does in time. This is the product's lead feature; its headline measure is median minutes from a shift opening to cover confirmed.

Cover is offered in waves until someone accepts or the manager is called.

```mermaid
flowchart LR
  T["Cover needed<br/>absence, release,<br/>no-show or manager"] --> E["Find eligible<br/>position, site,<br/>rules, time off"]
  E --> R["Rank them<br/>availability,<br/>hours, rule hits"]
  R --> W["Send next wave<br/>push first,<br/>SMS in later waves"]
  W --> A{"Someone accepts?"}
  A -->|yes| S["Assign the shift<br/>or one-tap manager OK;<br/>others told Filled"]
  A -->|no| X{"Escalation time?"}
  X -->|"no: wait, then next wave"| W
  X -->|yes| M["Alert the manager<br/>push and SMS;<br/>marked Cover not found"]
```

Each wave goes to the next-best eligible workers; the loop stops when someone accepts or the escalation time arrives.

### Triggers

- An absence report (section 7.3).
- A release still uncovered at the set time before start, in Stay responsible mode (section 7.2).
- A no-show: no clock-in a set time after start (default 15 minutes). The manager is prompted "Find cover for the rest of this shift", or the search starts on its own if the site allows.
- A manager taps "Find cover" on any open shift.
- Each site chooses: automatic cover on or off, and which triggers start it.

### Who is asked

1. Eligible workers at the shift's site (section 5.6), including Block-mode working-time rules.
2. Optional wider pool: workers at sites the company has linked as sharing staff, then any eligible worker in the company. Each step is a site setting.
3. Workers marked "not available" that day are excluded by default.

### Ranking

Candidates are ranked by weighted factors. Weights are company settings with these defaults:

| Factor | Effect |
| --- | --- |
| Availability fit | Available ranks above not set |
| Warn-mode rule hits (rest, weekly hours) | Lower rank for each hit |
| Overtime risk | Lower rank if the shift takes them past contracted or maximum hours |
| Hours already worked this week, relative to contracted hours | Fewer hours ranks higher, to spread work fairly |
| Asked recently and declined | Lower rank, so the same people aren't asked every time |

Admins can see why each candidate ranked where they did. Workers never see a score.

### Waves

| Wave | Who | Channel | Wait before next wave |
| --- | --- | --- | --- |
| 1 | Top 5 ranked | Push | 10 minutes |
| 2 | Next 10 | Push | 10 minutes |
| 3 | All remaining eligible, plus the wider pool if on | Push and SMS | Until escalation |
| Escalation | Site managers | Push and SMS | Ends the automatic search |

- Wave sizes and waits are company settings. When the shift starts within 2 hours, waits halve and SMS is used from wave 1.
- Escalation happens at a set time before start (default 2 hours), or immediately if the search starts later than that.
- SMS counts against the plan's monthly allowance; the admin is warned at 80%.

### Accepting

- With First claim wins, the first eligible acceptance is assigned at once, everyone else's offer is withdrawn ("Filled"), and the original worker and manager are told.
- With Manager approves, the manager gets an instant one-tap approval for the first acceptance, while other offers stay open until approved.
- Partial cover: if the site allows split cover, a worker can accept part of the shift (e.g. 18:00 to 22:00). The rest stays open and the search continues for it.
- Every step is logged: who was asked, when, by which channel, and their answer.

### Data protection

Ranking only decides who is offered a shift first; nobody is penalised by it. The privacy notice template explains the factors used. No score built from a worker's past behaviour is used.

### Acceptance criteria

- An absence reported 3 hours before start sends wave 1 within 1 minute.
- Two workers accepting within the same second: exactly one is assigned, and the other sees "Filled" immediately.
- A worker excluded by a Block rule is never asked, whatever their rank would have been.
- If nobody accepts by the escalation time, the manager receives push and SMS, and the shift is marked "Cover not found" on the dashboard.

### Edge cases

- The original worker recovers and asks to take the shift back before anyone accepts: the manager can cancel the search and restore them.
- A worker accepts by SMS reply after the shift has been filled: they receive "Already filled, thank you".
- No eligible workers exist at all: the manager is escalated immediately and told why.

## 15. Automatic first-draft schedule (v2)

In v2 a manager can generate a draft schedule for a site and period from staffing requirements, positions, availability and rules, then edit and publish it as usual. It ships after the coverage model and rules engine have run in pilots, because it is built on both.

- Inputs: staffing requirements (section 5.5), eligible workers, availability, approved time off, usual days and contracted hours, working-time rules, existing published shifts.
- Goal settings (company chooses the order): fill every requirement; respect usual days; spread hours fairly against contracted hours; minimise overtime; keep the same workers on the same sites for continuity.
- Output is always a draft. A summary lists every requirement slice it could not fill and why ("No eligible Night Nurse available Tue 02:00 to 06:00").
- It never changes published shifts, locked periods or shifts a manager has pinned.
- It uses the same eligibility rule and ranking as automatic cover finding.

Acceptance criteria:

- A generated draft never breaks a Block-mode rule.
- Running it twice with the same inputs gives the same draft.
- Every unfilled requirement slice is listed with a reason.

## 16. Billing and subscriptions

Prices are not set yet, so billing supports a base fee, a per-active-worker fee and a per-site fee, any of which can be zero, plus features switched on per plan.

### Plans

- Plans are defined in the platform admin console: name, base fee per month, fee per active worker, fee per site, monthly and annual prices, SMS allowance, feature switches, limits.
- Feature switches per plan: client portal, automatic cover finding, location check, direct calendar sync, custom fields, API access (later).
- Card payments, invoices, sales tax (VAT, GST) and failed-payment retries run through a billing provider such as Stripe, in the main currencies it supports. The product never stores card numbers.

### Active worker

An active worker is a person with at least one published shift or one clock event in the billing period (proposed definition). The billing page lists them, so a customer can check the count.

### Lifecycle

| State | What the company can do | Next |
| --- | --- | --- |
| Trial (14 days) | Everything | Paid, or read-only when it ends |
| Paid | Everything in the plan |  |
| Payment failed | Everything; banner to owner and admins; retries over 14 days | Paid, or read-only |
| Read-only | View schedules, clock in and out for already published shifts, export data; no edits or publishing | Paid, or suspended after 30 days |
| Suspended | Owner can sign in to pay or export only | Deleted after the retention period |
| Cancelled | Runs to the end of the paid period, then read-only for 30 days for export | Deleted after the retention period |

- Upgrades apply immediately with a prorated charge. Downgrades apply at the end of the period; features turned off keep their data.
- Owners cancel themselves, and can export all company data as a ZIP of CSV files at any time.

### Acceptance criteria

- A company on a plan without the client portal cannot open the portal or invite client viewers, and its existing viewers see an "unavailable" page.
- The active worker count on the invoice matches the list on the billing page for the same period.
- A read-only company's workers can still clock in to shifts that were published before the lapse.

### Pricing note

Build cost tells you the lowest price you can survive on; buyers' alternatives tell you the highest you can charge. When I Work lists $2.50 to $8 per user per month ([pricing page](https://wheniwork.com/pricing)), so the price test is whether cover finding and client proof justify a premium above that.

## 17. Platform admin console and support access

The platform super admin can see every company, investigate issues and fix data, but every look inside a company's data is time-limited, has a reason, and is logged where the company can see it.

### Company overview

- List of companies: code, name, plan, state, owner, active workers, sites, monthly revenue, last activity, sign-up date.
- Health flags: failed payments, calendar sync errors, notification delivery failures, SMS allowance nearly used, error spikes.
- Search by any record code across companies (e.g. `K7QX3M-SH-000482`) opens that record in support view.

### Support access

1. The super admin starts a support session for a company and enters a reason.
2. Access lasts 60 minutes by default and shows a banner throughout.
3. Each company can require the owner's approval before non-emergency sessions start (company setting, default off).
4. Support view is read-only. Changing anything needs a second confirmation and a reason per action.
5. Every action is written to the platform audit log and to the company's own audit log as "Platform support".

### Fixes only the platform can make

- Restore a deleted shift or person within 30 days.
- Re-send a notification, re-run a calendar sync, reset a stuck sync.
- Unlock an approved timesheet period, with the company owner told.
- Merge duplicate people records.
- Change a company's plan, extend a trial, apply credits, switch features on or off for one company.
- Run a full data export or an erasure request for a company.

### Rules

- Super admin accounts need two-factor sign-in, are named per person, and are never shared.
- Company codes cannot be changed, even by a super admin.
- System health page: job queues, notification delivery rates, calendar sync error rates, SMS spend by company.

### Acceptance criteria

- A company owner can see every support session in their audit log, with the reason, start, end and actions taken.
- Support view without the second confirmation cannot change any record, including through the API.
- Searching a record code returns only that record, and opening it starts a logged support session.

## 18. Non-functional requirements

Tenant isolation, privacy and correct time handling are release blockers: no pilot uses real worker data until their tests pass. Each requirement has an ID so tests and audit evidence can point to it. Numeric targets are proposed starting points.

Requirement IDs in this section start with NFR- so they never clash with feature IDs such as SEC-01 or ACC-01 in the feature list.

### 18.1 Security

| ID | Requirement | Verified by |
| --- | --- | --- |
| NFR-SEC-01 | Every table carries the company ID. Isolation is enforced twice: database row-level security and a server-side permission check on every request. | Automated suite that changes company, site and record IDs on every endpoint; all must be refused |
| NFR-SEC-02 | Every access decision is made on the server. The web and mobile apps hold no secrets or service keys, and the database is never reachable from a client. | Review rule; CI scan of built bundles for keys |
| NFR-SEC-03 | Sign-in: passwords of 12 or more characters checked against known breached passwords; Google and Microsoft sign-in; an emailed code for everyone on a device the product doesn't know, which is then remembered for 30 days (D34); no authenticator app (D35). | Tests |
| NFR-SEC-04 | Sessions: kept on the server and checked on every call, so ending one takes effect at once; 30 days since last use for workers and 12 hours for everyone else (D47); a session token is signed, so one read from the database is useless; users see their devices and can sign them out; mobile tokens live in the phone's secure store. | Tests |
| NFR-SEC-05 | Rate limits on sign-in, sign-up, invites, password reset, SMS sends, exports and claims; lockout with back-off; bot protection on public forms. | Load and abuse tests |
| NFR-SEC-06 | Encryption: TLS 1.2 or later in transit; AES-256 at rest for the database, backups and files; calendar tokens and other third-party credentials encrypted again with a separate key. | Configuration review |
| NFR-SEC-07 | Input and output: schema validation on every API input; parameterised queries only; output encoding; CSV exports neutralise cells that start with =, +, - or @; uploads limited by type and size, scanned for malware, stored privately and served through short-lived signed links. | Tests; static analysis |
| NFR-SEC-08 | Web hardening: strict Content Security Policy, HSTS, secure same-site cookies, CSRF protection, CORS limited to the product's own origins. | Header scan in CI |
| NFR-SEC-09 | Secrets live in a managed vault, never in the repository, a client bundle or logs. Rotated yearly and whenever someone with access leaves. | Secret scanning in CI |
| SEC-10 | Supply chain: dependencies pinned by lockfile and scanned daily; critical fixes within 7 days, high within 30; every new dependency approved by a person. | CI; change log |
| SEC-11 | Audit log is append-only and tamper-evident (each entry chained to the last). | Integrity check job |
| SEC-12 | Logs and error reports never contain passwords, tokens, absence reasons or exact coordinates. | Log scan test |
| SEC-13 | Independent penetration test before the first paid pilot and every year. Critical and high findings fixed before launch. | Tester's report |
| SEC-14 | Mobile apps cache only what the signed-in user may see, wipe it on sign-out, and detect faked locations on Android and iOS. | Tests on device |

### 18.2 Availability and resilience

| ID | Requirement | Target |
| --- | --- | --- |
| NFR-REL-01 | Monthly uptime, excluding announced maintenance | 99.9% |
| NFR-REL-02 | Data loss on failure (RPO) and time to restore (RTO) | 15 minutes and 4 hours at most. If the database host itself is lost: up to 1 day of data (D48) |
| NFR-REL-03 | Backups: point-in-time restore from Neon, plus a nightly encrypted dump to Cloudflare R2 as the second location | Nightly dumps kept 35 days; restore tested every quarter |
| NFR-REL-04 | At least two API instances, with the database on Neon's managed storage. One region until a customer contract requires more (D29) | No single server whose loss stops clock-in |
| NFR-REL-05 | If SMS, push, calendar or billing providers fail, scheduling and clock-in keep working; jobs queue and retry; admins see a banner | Verified by fault-injection tests |
| NFR-REL-06 | Deploys cause no downtime; migrations are backward-compatible | Rollback within 15 minutes |
| NFR-REL-07 | Public status page; customers told about incidents | First update within 1 hour |

### 18.3 Performance and scale

| ID | Measure | Target |
| --- | --- | --- |
| NFR-PERF-01 | Week view for a site with 200 workers | Under 2 seconds (95th percentile) |
| NFR-PERF-02 | Clock-in request | Under 500 milliseconds (95th percentile) |
| NFR-PERF-03 | Publish of 1,000 changes | Under 10 seconds |
| NFR-PERF-04 | Other API reads | Under 300 milliseconds (95th percentile) |
| NFR-PERF-05 | First cover wave sent after its trigger | Within 60 seconds |
| NFR-PERF-06 | Month coverage report across 100 sites | Under 5 seconds |
| NFR-PERF-07 | Mobile app cold start on a three-year-old mid-range phone | Under 3 seconds |
| NFR-PERF-08 | Design capacity per company | 5,000 workers, 500 sites |
| NFR-PERF-09 | Design capacity for the platform at launch | 1,000 companies; 200 clock events a second at shift change |

### 18.4 Data integrity

| ID | Requirement |
| --- | --- |
| NFR-INT-01 | Shifts and requests use optimistic locking. Claims and approvals are atomic: one winner, never two. |
| NFR-INT-02 | Background jobs (notifications, calendar sync, cover waves, exports) are idempotent and retried with back-off; failed jobs are visible in the admin console. |
| NFR-INT-03 | Published history, clock events and the audit log are never overwritten. Corrections add a record that points to the original. |
| NFR-INT-04 | Contracts, staffing requirements and rules are effective-dated, so any past report can be reproduced. |
| NFR-INT-05 | Durations are stored as whole minutes and money as whole minor units; totals never use floating-point numbers. |
| NFR-INT-06 | Every exported figure equals the on-screen figure for the same filters, checked by an automated reconciliation test. |

### 18.5 Time and time zones

| ID | Requirement |
| --- | --- |
| NFR-TIME-01 | Every moment is stored in UTC. Each site has an IANA time zone and is displayed in it, with the abbreviation. |
| NFR-TIME-02 | Durations always come from UTC, so daylight-saving nights are 7 or 9 hours where the clock says 8. |
| NFR-TIME-03 | Local times that do not exist are refused; ambiguous local times ask which is meant. |
| NFR-TIME-04 | The test suite covers cross-midnight shifts, both daylight-saving changes in Europe and the US, and workers at sites in different zones. |

### 18.6 Accessibility

| ID | Requirement |
| --- | --- |
| NFR-A11Y-01 | WCAG 2.2 AA on web and mobile, checked by an independent audit before launch. |
| NFR-A11Y-02 | Every drag action has a keyboard, menu or tap alternative. |
| NFR-A11Y-03 | Colour never carries meaning alone: positions and states also have names or icons. |
| NFR-A11Y-04 | Works with VoiceOver and TalkBack; touch targets at least 44 by 44 points; text scales to 200%; reduced-motion setting respected. |

### 18.7 Localisation

Sign-up is open worldwide from launch. The interface is English at launch, with every string in resource files so other languages can follow. Time format, date format and number format follow each user's settings; the first day of the week is one setting for the company (D39); currency follows the company's country. SMS goes through a provider with international coverage, priced per country. UTF-8 throughout; PDFs embed fonts that render accented and non-Latin names.

### 18.8 Compatibility

| ID | Requirement |
| --- | --- |
| NFR-COMP-01 | Web: the last two versions of Chrome, Edge, Safari and Firefox, down to 360 pixels wide. |
| NFR-COMP-02 | iOS: the current and previous major version. Android: version 10 and later. |
| NFR-COMP-03 | Mobile apps work on slow connections; clock events queue offline and send later. |
| NFR-COMP-04 | A forced-update mechanism retires app versions with security fixes outstanding. |

### 18.9 Observability and operations

| ID | Requirement |
| --- | --- |
| OPS-01 | Structured logs tagged with the company code; error tracking; per-company metrics for jobs, notifications and sync. |
| OPS-02 | Alerts on error rate, queue depth, failed sign-ins, calendar sync failures and SMS spend. A named person is on call. |
| OPS-03 | Runbooks for restore, provider outage, suspected breach and key rotation, each tested once a year. |
| OPS-04 | Separate development, staging and production environments. Production data is never copied to the others. |

### 18.10 Maintainability

| ID | Requirement |
| --- | --- |
| NFR-MNT-01 | TypeScript in strict mode across web, mobile and API. |
| NFR-MNT-02 | Domain logic (eligibility, coverage, working-time rules, time handling, billing counts) has at least 90% test coverage, written from this document's acceptance criteria. |
| NFR-MNT-03 | Infrastructure is defined in code. No manual changes in production. |
| NFR-MNT-04 | New features ship behind feature flags that can be switched per company. |

Privacy requirements are in section 20. Build and review rules are in section 22.

## 19. Mobile and web parity

Every worker, manager and admin function is available in the iOS and Android apps. What changes on a phone is how the task is done, never whether it can be done.

### Scheduling on a phone

The web app below 768 px shows managers the week as a list, day by day, from Release 1 (D41). The rest of this section is the native app.

A week grid with drag and drop does not fit a phone, so the mobile schedule is built around three views and tap actions.

- Day view: a timeline for one site, grouped by position, with the coverage strip on top.
- Week view: an agenda, one block per day, showing each day's shifts, coverage status and unpublished changes.
- Person view: one worker's week, with their hours against contracted hours.
- Tablets use the same phone views in the native app in v1. A manager who wants the full grid with drag and drop opens the web app in the tablet's browser. A native tablet grid follows in v1.1.

Actions that replace drag and drop:

1. Tap a shift to open its actions: Edit, Move, Copy, Assign to, Split, Find cover, Release, Delete.
2. Move and Copy: choose the action, then tap the destination. Valid days and workers are highlighted; invalid ones are greyed out with the reason shown on tap.
3. Gap-first assigning: tap an unfilled requirement or an open shift to see eligible workers ranked as in cover finding (section 14), then tap one to assign. This is also on the web, and is the fastest way to fill a rota on any device.
4. Multi-select: long-press a shift, select others, then Assign, Move, Delete or Publish them together.
5. Every draft action shows an Undo banner. Publish opens the same summary screen as the web.

### Function parity

| Function | Web | Mobile |
| --- | --- | --- |
| Build and publish schedules | Grid, drag and drop, tap actions, gap-first | Day, Week and Person views, tap actions, gap-first |
| Approve pickups, swaps, releases and time off | Lists | Lists, and approve or decline straight from the push notification |
| Cover finding | Start, watch and cancel | Same |
| Attendance corrections and timesheet approval | Tables with bulk actions | Lists with multi-select |
| Coverage, dashboards and reports | Tables and charts | Same figures as stacked cards; charts scroll sideways |
| Exports | Download | Share sheet; large exports arrive as an emailed link |
| Setup: sites, positions, people, rules, labels, custom fields, clients, contracts | Forms | Same forms; a site's map pin can be set from the phone's location |
| CSV import of people | File upload with preview | File picker with the same preview |
| Audit log | Searchable table | Searchable list |
| Billing | Full | View plan, usage and invoices; changing plan or card opens the web (see below) |
| Client portal | Responsive web | Responsive web; client viewers have no app in v1 |
| Platform admin console | Responsive web | Responsive web; it is an internal tool |

### Rules

- One API serves web and mobile. No company-facing function has a web-only endpoint.
- A feature is not done until it works on both (section 22).
- Each release runs a parity checklist: every row in the table above is exercised on web, iOS and Android.
- Build order: the web app ships first and works on desktop and in a phone's browser. The iOS and Android apps follow, and parity is required before version 1.0 is sold (D25).

### App store payment rule

Apple lets an app sold only to organisations give access to subscriptions bought elsewhere, but requires in-app purchase for consumer and single-user sales ([App Review Guidelines 3.1.3(c)](https://developer.apple.com/app-store/review/guidelines/)). Sign-up and payment therefore happen on the web, and the apps show plan status without purchase buttons. A one-person business paying for itself may be treated as a single user, so this needs confirming with Apple and Google before submission (section 23).

## 20. Compliance: SOC 2 and GDPR

The product is built so the company can pass a SOC 2 Type II audit and meet GDPR as a data processor. Neither is a property of the software alone: SOC 2 is an auditor's report on how the company operates, and GDPR also binds each customer as controller.

### 20.1 SOC 2

A SOC 2 report is issued by an independent audit firm against the AICPA Trust Services Criteria: security, which is mandatory, plus availability, processing integrity, confidentiality and privacy as chosen. A Type 1 report covers control design at a point in time; a Type 2 report covers how controls operated over an observation period of 3 to 12 months ([Drata](https://drata.com/learn/soc-2/type-1-vs-type-2), [Scrut](https://scrut.io/post/soc-2-type-i-vs-soc-2-type-ii)).

- Proposed scope: Security, Availability and Confidentiality. Privacy is handled through the GDPR programme below.
- Path: policies, access reviews and evidence kept from the build onward, using free tools. A paid audit, Type 1 then Type 2, starts only when a customer requires a report (D32).
- The hardest control for a small team is separation of duties: whoever writes or prompts a change cannot be its only approver. Approvals are off while the product is built (D45), so they must be back on before an audit period starts.

| Control area | Built into the product | Run by the company |
| --- | --- | --- |
| Access control | Access roles, two-factor sign-in, session controls, logged support access (sections 3, 17, 18.1) | Single sign-on and two-factor on every internal tool; quarterly access reviews; joiner and leaver checklist |
| Change management | Protected main branch, CI gates, reviewed migrations (section 22) | Every change approved by a named person who did not write it, from before the audit period starts (D45); release log |
| Risk and vendors | Sub-processor list shown to customers | Yearly risk assessment; yearly review of each vendor's own security reports |
| Monitoring and incidents | Logs, alerts, audit log (section 18.9) | Incident response plan, on-call rota, post-incident reviews |
| Availability | Backups, two API instances, status page (section 18.2) | Quarterly restore test; yearly disaster-recovery exercise |
| Confidentiality | Encryption, retention and deletion jobs, data export | Data handling policy; encrypted, locked staff devices |
| People |  | Security training at joining and yearly; signed confidentiality terms |
| Evidence | Exportable audit logs and configuration history | Evidence kept in a shared folder: access review records, release log, restore tests. A compliance platform is chosen only when an audit is bought (D32) |

### 20.2 GDPR roles

- Each customer company is the controller of its workforce data. The product company is its processor.
- The product company is the controller only of its own data: customer accounts, billing and marketing contacts.
- Customers outside the EU still get the same protections; EU rules are the baseline everywhere.

### 20.3 GDPR obligations and how they are met

| Obligation | How it is met |
| --- | --- |
| Processor contract (Article 28) | A data processing agreement accepted at sign-up; a published sub-processor list with 30 days' notice of changes |
| Privacy by design and default (Article 25) | Location check off by default; names hidden in the client portal by default; absence reasons behind a separate grant; exact coordinates deleted after a set period |
| Transparency | Privacy notice templates for customers to give workers; in-app notices before location or calendar access is requested |
| Security (Article 32) | Section 18.1 |
| Breach notification (Article 33) | A processor must tell the controller without undue delay, and the controller has 72 hours where feasible to tell its regulator ([GDPR Article 33](https://www.legislation.gov.uk/eur/2016/679/article/33/adopted)). Commitment: affected customers are told within 24 hours of a confirmed breach, with what is known |
| Impact assessments (Article 35) | The product company completes its own before launch; customers get templates for location checks and cover ranking |
| Rights of access, correction, erasure, restriction and portability | Admin tools to export one person's data in a machine-readable file, correct it, and erase by anonymising while keeping audit facts; each request logged with its due date |
| Automated decisions (Article 22) | Cover ranking only orders who is offered a shift first; it penalises nobody, a manager can always override it, and the ranking factors are shown to admins and explained to workers |
| Special-category data (Article 9) | Absence reasons are restricted, logged on every view and export, and kept out of client views, notifications and logs |
| International transfers | Data hosted in the EU; any sub-processor outside the EU is listed with its transfer safeguard |
| Records of processing (Article 30) | Kept by the product company and available to customers on request |

### 20.4 Retention defaults

Proposed defaults, to be confirmed by a lawyer. Each company can change them within limits set per country.

| Data | Kept for | Then |
| --- | --- | --- |
| Exact clock-in coordinates | 30 days (site setting, 0 to 90) | Deleted; the inside or outside result and distance stay |
| Clock events, timesheets, schedules, shift change log | 3 years | Deleted or anonymised |
| Absence type and notes | 1 year after the absence | Type and notes removed; the dates stay |
| Qualification documents | 90 days after expiry or the worker leaving | Deleted |
| Notification content | 90 days | Deleted; delivery record stays |
| Answers kept so that a repeated request does its work once | 24 hours, until the next daily clean-up | Deleted |
| Audit log and support session records | 2 years | Deleted |
| Security events: sign-ups, sign-ins, password resets, sign-outs and refused attempts to open another company's or site's records, with their IP address (D46) | 90 days | Deleted |
| Deactivated worker profile | 12 months | Anonymised |
| Closed company | 90 days after closure | Deleted; gone from backups within a further 35 days |

### Acceptance criteria

- Exporting one person's data produces a single file with their profile, shifts, clock events, requests, absences and notifications.
- Erasing a person removes their name, contact details and documents everywhere, including exports made afterwards, while shift and audit records remain with an anonymous ID.
- A retention job run on test data deletes exactly the records past their period and writes an audit entry of what it removed.
- A customer can download its signed DPA and the current sub-processor list from company settings.

## 21. Abuse cases and safeguards

Each row is a way the product could be gamed, misused or made to mislead, with the rule that prevents it. Every safeguard is a requirement and needs its own automated test.

### Shift changes

| # | Abuse case | Safeguard |
| --- | --- | --- |
| A1 | A worker asks for cover, nobody takes it, and the worker stays home | In Stay responsible mode the shift is still theirs. The manager and worker are alerted 12 hours before; no clock-in is recorded as a no-show against the worker. |
| A2 | A worker uses Report absence to drop any shift instantly and skip the 24-hour cutoff | Report absence is offered only from 48 hours before the start (company setting); earlier absences go through time off. Every report creates an absence record, counted per worker in the leave report. |
| A3 | A worker claims many open shifts and then releases them | Pickup and release limits, on by default (section 7.7). A picked-up shift cannot be released through Can't make it inside the cutoff. |
| A4 | Two workers swap to dodge approval, overtime or rest rules | Swaps run the full eligibility and rule check for both workers at proposal and again at approval. Swaps of started or past shifts are refused. |
| A5 | A manager who also works shifts approves their own request, corrects their own clock times or approves their own timesheet | Nobody can approve, correct or override anything on their own record. It routes to another manager or an admin. In a one-admin company the owner's self-approval is allowed, flagged and logged. |
| A6 | A manager edits past shifts so coverage or contract reports look better | A published shift locks when it starts. After that, only attendance corrections with a reason change the record, and both versions are kept. |
| A7 | A manager never answers an approval, so cover fails | Approvals during a cover search time out (default 15 minutes) and pass to the next manager, then an admin. |
| A8 | Split cover leaves fragments nobody would take | Each part must meet the minimum shift length. Shorter remainders go to the manager, not out as offers. |
| A9 | The original worker turns up after cover was accepted | Their assignment has ended. The app tells them at clock-in, and the manager can restore or add them. |
| A10 | The same few workers always get the first offer | Ranking favours fewer hours worked and recently declined workers drop down. Admins can see who was asked, in what order and why. |

### Attendance

| # | Abuse case | Safeguard |
| --- | --- | --- |
| A11 | A colleague clocks in for someone else | Each worker's app is tied to a registered device. A new device needs re-verification and notifies the worker and manager. Companies can require the phone's own unlock (Face ID or fingerprint) at clock-in; no biometric data leaves the phone. |
| A12 | Clocking in on the web to avoid the location check | Sites with location check on accept clock events only from the mobile app, or from a site QR code or tablet in v1.1. |
| A13 | Faked GPS | Faked locations are detected on Android and iOS; rooted and jailbroken devices are flagged. Impossible jumps between clock events are flagged. Block-mode sites need the mobile app. |
| A14 | Changing the phone's clock while offline | Server time is the record. Offline events carry device time too; a gap over 5 minutes is flagged, and offline events more than 12 hours old need manager approval. |
| A15 | Clocking in, leaving the site, clocking out later | Not preventable without tracking, which is ruled out. Location is checked again at clock-out, and site QR codes arrive in v1.1. |

### Accounts and access

| # | Abuse case | Safeguard |
| --- | --- | --- |
| A16 | An invite link is forwarded or guessed | Invites are single-use, expire after 7 days, and are bound to the invited email or phone, which must be verified on acceptance. |
| A17 | Account takeover through email change or password reset | Changing email or phone needs re-authentication and notifies the old address. Reset codes are single-use and last 10 minutes; a right one gives 30 minutes to choose the new password. A password change ends all other sessions. |
| A18 | Someone raises their own access | Nobody can change their own access role. Only owners create admins. The last owner cannot be removed. Every role change is logged and notified to owners. |
| A19 | A leaver keeps access | Deactivation ends sessions within 1 minute and disables their calendar link and calendar sync. |
| A20 | Platform support staff browse customer data | Support sessions are time-limited, need a reason, are read-only unless confirmed per action, appear in the customer's own audit log and email the owner each time. All sessions are reviewed monthly. |

### Data exposure

| # | Abuse case | Safeguard |
| --- | --- | --- |
| A21 | Sensitive details shown on a lock screen or in an SMS | Push, SMS and email subject lines never include absence reasons, time-off types or pay. |
| A22 | A private calendar link is shared | The link carries a secret token the worker can regenerate. The feed holds only that worker's shifts: position, site and times, with no notes and no colleague names. |
| A23 | A departing manager bulk-exports personal data | Exports are limited to the manager's sites, rate limited and logged. Large exports notify admins. |
| A24 | A client viewer reaches more than was agreed | The client portal has its own API with an allow-list of fields. Names appear only when that client's setting is on. |
| A25 | Custom fields used to hold health or ID data in the open | A field can be marked sensitive: restricted visibility, left out of exports and client views by default. Field names that suggest health or ID data prompt a warning. |
| A26 | A renamed label imitates a system state, or two terms get the same name | Labels must be unique, cannot match reserved words such as Draft or Approved, and are always shown as plain text. |

### Cost and billing

| # | Abuse case | Safeguard |
| --- | --- | --- |
| A27 | SMS used to run up cost, through invites or cover waves to premium or foreign numbers | SMS goes only to verified numbers of invited people, within a daily cap per company and a country allow-list. Trial companies get push and email only until a card is on file. |
| A28 | Repeated free trials | One trial per verified email domain, card and phone number; repeats are flagged in the platform console. |
| A29 | Under-counting workers to shrink the bill | Billing counts come from system events (published shifts and clock events), never from a number the customer types. |
| A30 | Publishing months ahead, then stopping payment | Read-only state lasts 30 days, then the account is suspended (section 16). |

### Known limits

- A person who works for two companies on the platform is not checked for clashes between them. Each company's data stays private, so this is by design.
- Working-time averages cover only hours recorded in this product. Hours worked elsewhere are the employer's responsibility to collect.

## 22. Engineering standards for an AI-built codebase

Claude Code writes the code; these rules keep it secure, consistent and reviewable, and a named person decides every merge.

### Architecture at a glance

The web and mobile apps are thin clients of one API, which holds every permission check and business rule.

Both apps talk only to the API; the API alone reaches data and outside services.

```mermaid
flowchart TB
  Web["Web app<br/>React: admins, managers, clients, workers"]
  Mobile["iOS and Android apps<br/>React Native: workers, managers, admins"]
  subgraph EU["Hosted in an EU region"]
    API["API<br/>Sign-in, permissions, tenant isolation<br/>and every business rule"]
    DB["PostgreSQL<br/>Row-level security"]
    Jobs["Background jobs<br/>Notify, sync, waves, exports"]
    Files["File storage<br/>Private, signed links"]
  end
  Web --> API
  Mobile --> API
  API --> DB
  API --> Jobs
  API --> Files
  Jobs -->|outbound calls only| Billing["Billing<br/>Cards and invoices"]
  Jobs -->|outbound calls only| Push["Push<br/>Apple and Google"]
  Jobs -->|outbound calls only| Msg["SMS and email<br/>Alerts and records"]
  Jobs -->|outbound calls only| Cal["Calendars<br/>Google and Microsoft"]
```

| Layer | Choice | Notes |
| --- | --- | --- |
| Web app | React, TypeScript | Managers, admins, client viewers, workers |
| Mobile apps | React Native (Expo), TypeScript | Workers, managers, admins |
| API | TypeScript service with a typed contract shared by both clients | The only path to data |
| Database | PostgreSQL with row-level security per company | Never reachable from a client |
| Background jobs | Queue and workers | Notifications, calendar sync, cover waves, exports, retention |
| Files | Private object storage, signed links | Qualification documents, exports |
| Managed services | Billing, email, SMS, push | Chosen in architecture.md; all listed as sub-processors |
| Hosting | A managed platform in an EU region | Infrastructure defined in code |

### Source-of-truth documents in the repository

| File | Holds |
| --- | --- |
| This PRD | What to build and how it is accepted |
| architecture.md | Services, data model, API contract, hosting, each decision with its reason |
| security.md | Threat model, the SEC requirements, the forbidden patterns below, review checklist |
| design-system.md and the token files | Colour, type, spacing, components, patterns, copy rules |
| agents.md | Standing instructions for Claude Code: these rules, the commands to run, what needs human approval |
| decisions log | One short entry per decision that changes any of the above |

### How Claude builds

1. One feature per branch and pull request, small enough to review in one sitting.
2. Tests come first for domain logic. Eligibility, coverage, working-time rules, time handling and billing counts are written as tests from this document's acceptance criteria and edge cases before the implementation.
3. Every endpoint ships with an input schema, a permission check, a tenant-isolation test and a rate-limit class.
4. A founder must agree to any new dependency, any database migration, and any change to sign-in, permissions, row-level security policies or billing. It can be the founder who opened the pull request (D45).
5. A separate Claude session reviews each pull request against security.md. The session that wrote the code never reviews it.
6. A founder decides every merge to main; Claude never merges on its own. Claude never holds production credentials; deploys run from CI after the merge.
7. Nothing is merged with placeholder data, TODO comments, commented-out code, unused code, disabled tests or silenced lint rules.
8. When a requirement is unclear, Claude stops and asks. It does not invent behaviour that this document does not specify.

### CI gates required to merge

Type check, lint, unit and integration tests, the tenant-isolation suite, migration safety check, dependency and secret scans, static security analysis, automated accessibility checks, a scan of built bundles for keys, and successful builds for web, iOS and Android.

### Definition of done for a feature

- Its acceptance criteria and edge cases in this document pass as automated tests.
- It works on web, iOS and Android (section 19).
- The permission matrix is enforced on the server and tested for each role.
- Audit events are written, notifications match Appendix A, and company labels are applied.
- Loading, empty, error, offline and no-permission states are designed and built.
- It uses only design-system components and tokens, and its copy has been reviewed.
- The repository documents are updated.

### Patterns this project forbids

These are the common ways AI-built apps get breached or fall apart. Each is a review failure on sight.

- Access checks done only in the app, with the API trusting the client.
- Record IDs accepted without checking they belong to the caller's company and sites.
- Service keys, admin keys or secrets in a web or mobile bundle.
- Row-level security switched off, or bypassed with a service role for convenience.
- Public file buckets, or file links that never expire.
- Trusting values computed by the client, such as hours, prices, roles or the time of a clock event.
- Accepting whole objects from a request and saving them unfiltered.
- Endpoints without rate limits, or error messages that reveal internals.
- Personal data, tokens or absence reasons written to logs.
- Packages added without checking they exist, are maintained and are the intended one.
- Duplicated logic. The eligibility rule, coverage calculation and rule checks each exist once, on the server.

### Design quality bar

The designer owns the design language and it is settled before feature screens are built.

- Tokens and components first: colour, type, spacing, and the core components (shift chip, coverage strip, list row, action sheet, form field, banner, empty state). Blue and white are the base colours.
- No unstyled component-library defaults, filler illustrations, decorative gradients or emoji standing in for design.
- Designs use realistic content: long names, three-letter and thirty-letter position names, 24-hour times, a site with 200 workers, an empty week.
- Manager screens favour density and scanning over decoration, with one primary action per screen.
- Copy is plain and specific. Buttons are verbs. Errors say what happened and what to do next. Terms come from the label list and are used the same way everywhere.
- Every screen makes three things obvious: what this is, what needs attention, what can be done next.
- Each core flow is tested with five people from the target market before its build starts.

## Appendix A: Notification catalogue

This is the short list. The [notification spec](NOTIFICATIONS.md) holds all 63 messages with their wording and timings, including those added since: invites, sign-in codes, shift reminders, cover offers and approvals, swap and time-off outcomes, attendance summaries, qualification renewals, and billing and support notices. Where the two differ, the spec wins.

| Event | Recipient | Channels | Worker can turn off |
| --- | --- | --- | --- |
| Schedule published or changed | Affected workers | Push, email | No |
| Shift assigned to you | Worker | Push, email | No |
| Shift removed or reassigned away from you | Worker | Push, email | No |
| Shift reminder, 25 hours before | Worker | Push | No |
| Open shift available | Eligible workers | Push; SMS in later cover waves | Yes |
| Your request approved or declined | Worker | Push | Yes |
| Can't make it requested | Site managers | Push, email | Yes (managers) |
| Your shift was taken by a colleague | Original worker | Push | No |
| Shift still uncovered before start | Worker, site managers | Push, SMS | No |
| Absence reported | Site managers | Push, SMS | No |
| Cover found | Site managers | Push | Yes (managers) |
| Cover not found at escalation time | Site managers | Push, SMS | No |
| Swap proposed to you | Colleague | Push | Yes |
| Swap needs approval | Site managers | Push | Yes (managers) |
| Time off requested | Site managers | Push, email | Yes (managers) |
| Time off approved or declined | Worker | Push, email | No |
| Missed clock-in | Worker (5 min), site managers (15 min) | Push | No |
| Missed clock-out | Worker | Push | No |
| Clocked in outside site or location not confirmed | Site managers | In-app; daily email summary | Yes (managers) |
| Your clock times were corrected | Worker | Push | No |
| Qualification expiring (30 and 7 days before, and on the day) | Worker, admins | Push, email | No |
| Calendar sync paused | Worker | Push, email | No |
| Timesheets ready for approval | Site managers | Email | Yes (managers) |
| Monthly client report (v1.1) | Client viewers | Email | Yes |
| Trial ending, payment failed | Company owner | Email | No |

## Appendix B: Default labels and industry presets

Labels set by each preset. Companies can rename any of them afterwards (section 4).

| Term | General | Hospitality | Retail | Care and healthcare | Security | Cleaning and facilities | Staffing agency |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Worker | Employee | Team member | Colleague | Staff member | Officer | Operative | Worker |
| Manager | Manager | Manager | Store manager | Shift lead | Supervisor | Supervisor | Coordinator |
| Site | Location | Venue | Store | Unit | Site | Site | Client site |
| Shift | Shift | Shift | Shift | Shift | Duty | Shift | Shift |
| Open shift | Open shift | Open shift | Open shift | Vacant shift | Uncovered duty | Vacant shift | Open shift |
| Clock in | Clock in | Clock in | Clock in | Sign in | Book on | Start shift | Clock in |
| Coverage | Coverage | Coverage | Coverage | Staffing | Post coverage | Site coverage | Coverage |

Plural and clock-out values, pending confirmation by both founders (R0-23). The other four presets get theirs with ACC-10.

| Term | General | Care and healthcare | Security |
| --- | --- | --- | --- |
| Worker, plural | Employees | Staff members | Officers |
| Manager, plural | Managers | Shift leads | Supervisors |
| Site, plural | Locations | Units | Sites |
| Shift, plural | Shifts | Shifts | Duties |
| Open shift, plural | Open shifts | Vacant shifts | Uncovered duties |
| Clock out | Clock out | Sign out | Book off |

The remaining terms are the same in these three presets: Company, Companies; Client, Clients; Position, Positions; Schedule, Schedules; Contract, Contracts. Availability, time off, clock in, clock out and coverage use one word for the singular and the plural. A company with no labels set gets the General values.

Other defaults set by each preset:

| Preset | Sample positions | Pickup rule | Position override | Client layer |
| --- | --- | --- | --- | --- |
| General | Staff, Supervisor | Manager approves | Block | Off |
| Hospitality | Server, Bartender, Chef, Host, Kitchen porter | First claim wins | Allow with reason | Off |
| Retail | Sales assistant, Cashier, Supervisor | First claim wins | Allow with reason | Off |
| Care and healthcare | Nurse, Senior carer, Care assistant | Manager approves | Block | Off |
| Security | Security officer, Door supervisor, Supervisor | Manager approves | Block | On |
| Cleaning and facilities | Cleaner, Porter, Supervisor | Manager approves | Block | On |
| Staffing agency | None; the agency adds its own | Collect then rank | Block | On |

Every preset uses the working-time preset of the company's country (section 13).
