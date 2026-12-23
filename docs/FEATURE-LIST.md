# Workforce scheduling — full feature list

Dec 11, 2026 · @Michael

The product has 163 features across 12 areas. The PRD currently places 143 of them in the MVP, 16 in v1.1 and 4 in v2.

Every feature has an ID to cite in the scope and in tickets. The phase column shows where the PRD puts it today; the scope decides what Release 1 actually holds. The list is taken from the [product requirements](PRD.md) as edited on 11 December 2026.

Quality requirements (security, speed, accessibility, PRD section 18) and engineering standards (section 22) are not listed as features. They apply to every feature. Only the security and privacy controls that people see or set appear here.

## 1. Accounts, companies and access

| ID | Feature | What it does | PRD | Phase |
| --- | --- | --- | --- | --- |
| ACC-01 | Self-serve sign-up | Email and password, or Google or Microsoft sign-in, with email verification | 5.1 | MVP |
| ACC-02 | Setup checklist | Guided steps from sign-up to a first published schedule; each step can be skipped and resumed | 5.1 | MVP |
| ACC-03 | Free trial | 14 days, every feature, no card | 5.1 | MVP |
| ACC-04 | Two-factor sign-in | Emailed code after the password on a new device, for everyone; the device is remembered for 30 days; no authenticator app (D34, D35) | 5.1 | MVP |
| ACC-05 | Company and record codes | A fixed 6-character company code, and a readable code on every record | 4 | MVP |
| ACC-06 | Access roles | Owner, admin, manager (own sites), worker and client viewer, each with set permissions | 3 | MVP |
| ACC-07 | Sensitive-data grants | Absence reasons and pay rates are granted to managers separately | 3 | MVP |
| ACC-08 | Multi-company login | One login that belongs to several companies and switches between them | 3 | MVP |
| ACC-09 | Configurable labels | Rename 15 terms, each with singular, plural and short forms, everywhere they appear | 4 | MVP |
| ACC-10 | Industry presets | Seven presets that set labels, sample positions, templates and default rules | 5.2 | MVP |
| ACC-11 | Colleague visibility | Company setting for whether workers see who else works a shift | 3 | MVP |
| ACC-12 | Single sign-on | SAML or OIDC sign-in for larger customers | 2 | v1.1 |

## 2. Setup

| ID | Feature | What it does | PRD | Phase |
| --- | --- | --- | --- | --- |
| SET-01 | Sites | Name, address, time zone, managers and positions used; map pin from Release 3 (D42) | 5.3 | MVP |
| SET-02 | Site time zone change | Asks whether future shifts keep their local times or their exact moments | 5.3 | MVP |
| SET-03 | Client layer | Optional clients for companies that staff other businesses' sites | 5.3 | MVP |
| SET-04 | Contracts | Hours per day, week or month and a worker target per site, effective-dated | 5.4 | MVP |
| SET-05 | Staffing requirements | People needed per position in a time window, on set weekdays or dates | 5.5 | MVP |
| SET-06 | Positions | Name, colour, sites, required qualifications and handover minutes (paid to the worker, not counted as client hours); archived once used | 5.6 | MVP |
| SET-07 | Eligibility rule | One shared check behind every way a shift is given, offered or claimed | 5.6 | MVP |
| SET-08 | Position override | Block, or allow with a logged reason; company-wide with per-site override | 5.6 | MVP |
| SET-09 | Qualifications | Optional module, on or off per company; type, issuer, expiry and document; each type Required or Record only; reminders 30 and 7 days before and on the day; expired Required blocks assigning, pickup and clock-in; renewals count only once an admin verifies them | 5.6 | MVP |
| SET-10 | Invites | Email or SMS link, single use, expires after 7 days | 5.7 | MVP |
| SET-11 | CSV import of people | Preview with row-level errors before anything is saved | 5.7 | MVP |
| SET-12 | Worker profiles | Employment type, usual days, hours a week, maximum hours, sites, positions | 5.7 | MVP |
| SET-13 | Deactivate people | Keeps history; blocked while the person has future published shifts | 5.7 | MVP |
| SET-14 | Custom fields | Up to 30 per record type on people, sites, shifts and clients, in 6 types | 5.8 | MVP |
| SET-15 | Shift templates | Saved shift times per site or for all sites | 6 | MVP |
| SET-16 | HR system qualification sync | Qualifications kept in step with the customer's HR system, which stays the master copy | 5.6 | v1.1 |

## 3. Schedule builder

| ID | Feature | What it does | PRD | Phase |
| --- | --- | --- | --- | --- |
| SCH-01 | Week and month grid | Per site, with an Open shifts row and times in the site's time zone; the week as a list below 768 px (D41) | 6 | MVP |
| SCH-02 | Group and filter by position | Shifts show the position's colour and name | 6 | MVP |
| SCH-03 | Shift form | Position, worker or open, times, break, notes, and quantity for open shifts | 6 | MVP |
| SCH-04 | Save-time checks | Eligibility and working-time rules, with availability shown as a guide | 6 | MVP |
| SCH-05 | Drafts and publish | Draft, changed and removed states; a publish summary; all or nothing | 6 | MVP |
| SCH-06 | Publish notifications | One combined message per worker per publish | 6 | MVP |
| SCH-07 | Copy and paste a week | Pastes as drafts and lists each skipped shift with its reason | 6 | MVP |
| SCH-08 | Drag and drop on web | Move, copy, release to open, assign an open shift | 6 | MVP |
| SCH-09 | Tap actions | Move, copy, assign, split, release and delete without dragging, on every platform | 6, 19 | MVP |
| SCH-10 | Gap-first assigning | Tap a gap or open shift to see eligible workers ranked, then assign | 6, 19 | MVP |
| SCH-11 | Multi-select | Assign, move, delete or publish several shifts at once | 6, 19 | MVP |
| SCH-12 | Undo | The last 20 draft actions | 6 | MVP |
| SCH-13 | Coverage strip | People needed against scheduled, under each day | 6 | MVP |
| SCH-14 | Hours totals | Weekly hours per worker and hours per day, without unpaid breaks or unfilled places; against contract from Release 4 (D38) | 6 | MVP |
| SCH-15 | Edit conflict protection | A second manager's save on a changed shift is refused | 6 | MVP |
| SCH-16 | Shift lock at start | After it starts, only attendance corrections change a shift | 6 | MVP |
| SCH-17 | Schedule exports | CSV shift list and PDF calendar | 6 | MVP |
| SCH-18 | Mobile schedule views | Day, Week and Person views for phones | 19 | MVP |
| SCH-19 | Repeating rota patterns | Patterns such as 4 on, 4 off, generated as drafts | 6 | v1.1 |
| SCH-20 | Bulk edit | Change many shifts' details at once | 2 | v1.1 |
| SCH-21 | Tablet schedule grid | A native grid for tablets; in v1 tablets use the phone views, or the web app for the grid | 2 | v1.1 |

## 4. Shift changes

| ID | Feature | What it does | PRD | Phase |
| --- | --- | --- | --- | --- |
| CHG-01 | Open shifts | Created by a manager, a release, an absence, a no-show or a split | 7.1 | MVP |
| CHG-02 | Pickup: manager approves | Workers request; a manager picks one | 7.1 | MVP |
| CHG-03 | Pickup: first claim wins | The first eligible claim gets the shift at once | 7.1 | MVP |
| CHG-04 | Pickup: collect then rank | Claims collected to a deadline, ranked, then confirmed or assigned | 7.1 | MVP |
| CHG-05 | Unfilled at start | Alerts the manager; remaining hours can stay claimable | 7.1 | MVP |
| CHG-06 | Can't make it: stay responsible | Offered to others while the worker stays on it until covered (default) | 7.2 | MVP |
| CHG-07 | Can't make it: manager approval | A manager approves before the shift is offered | 7.2 | MVP |
| CHG-08 | Can't make it: instant release | The shift leaves the worker's schedule at once | 7.2 | MVP |
| CHG-09 | Cutoff, withdraw and alert | 24-hour worker cutoff, withdraw until taken, alert 12 hours before start | 7.2 | MVP |
| CHG-10 | Report absence | Category and note, immediate release, managers alerted by push and SMS | 7.3 | MVP |
| CHG-11 | Manager-recorded absence | A manager reports an absence for a worker | 7.3 | MVP |
| CHG-12 | Swaps | Give or trade a shift with a named colleague, with optional approval | 7.4 | MVP |
| CHG-13 | Reassign and split | Reason required; up to 6 people with time segments | 7.5 | MVP |
| CHG-14 | Shift change log | Every change of who works a shift, with time to fill | 7.6 | MVP |
| CHG-15 | Pickup and release limits | 5 pickups a week and 3 releases in 30 days by default; past the limit a manager approves | 7.7 | MVP |

## 5. Availability and time off

| ID | Feature | What it does | PRD | Phase |
| --- | --- | --- | --- | --- |
| AVL-01 | Availability calendar | Weekly pattern, date exceptions, several slots a day, a site per slot | 8 | MVP |
| AVL-02 | Outside-availability setting | Show only, warn or block when a manager schedules outside it | 8 | MVP |
| AVL-03 | Availability lock | No changes within a set number of days before a schedule is due | 8 | MVP |
| AVL-04 | Time-off requests | Type, whole or part day, optional note | 8 | MVP |
| AVL-05 | Time-off approval | Lists overlapping shifts to release or reassign first | 8 | MVP |
| AVL-06 | Sensitive leave types | Sick leave shows to others only as Unavailable | 8 | MVP |
| AVL-07 | Manager-recorded time off | Including past dates | 8 | MVP |
| AVL-08 | Leave balances | Balances with optional accrual | 8 | v1.1 |
| AVL-09 | Blackout dates | Dates where time off needs extra approval | 8 | v1.1 |

## 6. Time and attendance

| ID | Feature | What it does | PRD | Phase |
| --- | --- | --- | --- | --- |
| ATT-01 | Clock in and out | On the mobile apps, and on web where the site allows | 9.1 | MVP |
| ATT-02 | Clock thresholds | Earliest clock-in, late grace and missed clock-in alerts, per company or site | 9.1 | MVP |
| ATT-03 | Unscheduled time | Clocking in with no shift, for a manager to approve | 9.1 | MVP |
| ATT-04 | Breaks | Start and end break, or automatic deduction by rule | 9.1 | MVP |
| ATT-05 | Offline clock events | Recorded on the phone and sent when back online, flagged if late | 9.1 | MVP |
| ATT-06 | Device registration | One device per worker; a new device needs re-verification | 9.1 | MVP |
| ATT-07 | Location check per site | Off or on, radius, flag or block, coordinate retention | 9.2 | MVP |
| ATT-08 | Location notices | Notice to workers before the first prompt; admin confirms an assessment before switching on | 9.2 | MVP |
| ATT-09 | Fake-location detection | Flags mock-location apps on Android | 9.2 | MVP |
| ATT-10 | Attendance exceptions | 11 types, from no-show to outside site, shown as badges | 9.3 | MVP |
| ATT-11 | Corrections | Reason required, original kept, worker can disagree | 9.4 | MVP |
| ATT-12 | Timesheets | Per pay period; approve per worker or in bulk; lock once approved | 9.5 | MVP |
| ATT-13 | Payroll export | CSV of approved hours with saved column templates | 9.5 | MVP |
| ATT-14 | Other clock-in methods | Rotating site QR code, shared tablet with PINs, site network check | 9.2 | v1.1 |
| ATT-15 | Overtime rules | Rules for overtime hours | 2 | v1.1 |
| ATT-16 | Payroll integrations | Named payroll connections when customers ask | 2 | v2 |
| ATT-17 | Phone identity check at clock-in | Face ID, fingerprint or passcode on the phone; clock-in blocked if the phone's enrolled faces change until a manager re-approves; no biometric data held | 9.1 | MVP |
| ATT-19 | Enrolled face matching | Clock-in face compared with a face enrolled at setup; explicit consent and a PIN alternative required | 9.1 | v2 |

## 7. Calendar sync and notifications

| ID | Feature | What it does | PRD | Phase |
| --- | --- | --- | --- | --- |
| CAL-01 | Google Calendar sync | Writes shifts to a separate Shifts calendar, within 2 minutes of a change | 10 | MVP |
| CAL-02 | Microsoft calendar sync | The same for Outlook and Microsoft 365 | 10 | MVP |
| CAL-03 | Private calendar link | A subscription link for Apple and other apps; can be regenerated | 10 | MVP |
| CAL-04 | Time off in calendar | Approved time off synced, if the worker turns it on | 10 | MVP |
| CAL-05 | Sync pause and reconnect | Tells the worker when access lapses and offers to reconnect | 10 | MVP |
| NOT-01 | Push notifications | iOS and Android; the main channel for workers | 11 | MVP |
| NOT-02 | In-app inbox | Every notification, kept 90 days | 11 | MVP |
| NOT-03 | Email | Schedule changes, approvals, summaries, account events | 11 | MVP |
| NOT-04 | SMS for urgent events | Absences and cover escalations, within a monthly allowance | 11 | MVP |
| NOT-05 | Notification preferences | Channels per category; some categories can't be turned off | 11 | MVP |
| NOT-06 | Quiet hours | No non-urgent messages overnight in the worker's time zone | 11 | MVP |
| NOT-07 | Delivery tracking | Sent, delivered and failed states; failed push falls back to email | 11 | MVP |
| NOT-08 | Approve from a notification | Managers approve or decline straight from the push | 19 | MVP |
| NOT-09 | Announcements | Messages and shift notes to groups of workers | 2 | v1.1 |
| NOT-10 | Shift reminders | A reminder 25 hours before every shift, one hour before the Can't make it cutoff; workers can't turn it off | 11 | MVP |

## 8. Coverage, dashboards, client portal and reports

| ID | Feature | What it does | PRD | Phase |
| --- | --- | --- | --- | --- |
| COV-01 | Coverage by time window and position | Lowest concurrent headcount against need, planned and delivered | 12.1 | MVP |
| COV-02 | Day status | Covered, Short, Critical, Not measured, Not scheduled yet | 12.1 | MVP |
| COV-03 | Hours against contract | Due, scheduled, worked and estimated hours kept apart; handover minutes left out of the client's hours | 12.2 | MVP |
| COV-04 | Manager dashboard | 14-day coverage view and a to-do list | 12.3 | MVP |
| COV-05 | Leadership dashboard | Site health, delivery, attendance, six-month trends; targets are settings | 12.3 | MVP |
| COV-06 | Client portal | Coverage and hours for one client's sites; no reasons, pay or contacts | 12.4 | MVP |
| COV-07 | Worker names in the portal | Per-client setting, off by default; every view logged | 12.4 | MVP |
| COV-08 | Portal branding and exports | Company logo; monthly PDF and CSV | 12.4 | MVP |
| COV-09 | Monthly client report email | Sent to client viewers; in the MVP they download the monthly PDF | 12.4 | v1.1 |
| COV-10 | Reports | Attendance, change log, coverage, hours, people, leave and cover, timesheets | 12.5 | MVP |
| COV-11 | Scheduled report emails | Reports sent on a schedule | 2 | v1.1 |
| COV-12 | Labour cost | Pay rates, cost against budget, overtime warnings | 2 | v1.1 |

## 9. Working-time rules, cover finding and automatic draft

| ID | Feature | What it does | PRD | Phase |
| --- | --- | --- | --- | --- |
| WTR-01 | Rules engine | 10 rule types, each with a value, warn or block mode, scope and start date | 13 | MVP |
| WTR-02 | Country presets | Ireland, UK and EU presets; a Custom rule set everywhere else | 13 | MVP |
| WTR-03 | Checks at every change | Building, assigning, claiming, swapping, cover finding and publishing | 13 | MVP |
| WTR-04 | Breaches and overrides | Reasons logged; breach report and dashboard list | 13 | MVP |
| WTR-05 | More rule presets | Under-18 rules and more countries | 2 | v1.1 |
| WTR-06 | US late-change pack | Notice windows and premium hours for US predictive scheduling laws | 13 | v2 |
| CVR-01 | Cover triggers | Absence, uncovered release, no-show, or a manager's Find cover | 14 | MVP |
| CVR-02 | Candidate pool | The site, then linked sites, then the whole company | 14 | MVP |
| CVR-03 | Ranking | Availability, rule hits, overtime risk, hours worked, recent declines; explained to admins | 14 | MVP |
| CVR-04 | Waves and escalation | 5, then 10, then everyone; managers alerted if nobody takes it | 14 | MVP |
| CVR-05 | Accepting and partial cover | First acceptance or one-tap approval; part of a shift can be taken | 14 | MVP |
| CVR-06 | Cover log | Who was asked, when, by which channel, and their answer | 14 | MVP |
| DRF-01 | Automatic first draft | Builds a draft schedule from requirements, availability and rules | 15 | v2 |

## 10. Billing, platform admin and mobile apps

| ID | Feature | What it does | PRD | Phase |
| --- | --- | --- | --- | --- |
| BIL-01 | Plans and price units | Base, per-worker and per-site fees, with feature switches per plan | 16 | MVP |
| BIL-02 | Payments | Cards, invoices, sales tax and retries through a billing provider | 16 | MVP |
| BIL-03 | Subscription lifecycle | Trial, paid, payment failed, read-only, suspended, cancelled | 16 | MVP |
| BIL-04 | Active worker list | The workers billed this period, so the customer can check the count | 16 | MVP |
| BIL-05 | Full company export | All company data as a ZIP of CSV files, at any time | 16 | MVP |
| PLT-01 | Company overview | Every company with plan, state, usage and health flags | 17 | MVP |
| PLT-02 | Record-code search | Find any record across companies by its code | 17 | MVP |
| PLT-03 | Logged support access | Time-limited, reasoned, read-only by default, shown in the company's audit log | 17 | MVP |
| PLT-04 | Platform fixes | Restore, re-send, unlock, merge records, change plans | 17 | MVP |
| PLT-05 | System health page | Job queues, delivery rates, sync errors, SMS spend | 17 | MVP |
| MOB-01 | iOS app | Every worker, manager and admin function | 19 | MVP |
| MOB-02 | Android app | Every worker, manager and admin function | 19 | MVP |
| MOB-03 | Billing on mobile | View plan, usage and invoices; changes open the web | 19 | MVP |

## 11. Security and privacy features

| ID | Feature | What it does | PRD | Phase |
| --- | --- | --- | --- | --- |
| SEC-01 | Audit log | Every change, append-only, searchable by admins | 3, 20 | MVP |
| SEC-02 | No self-approval | Nobody approves, corrects or overrides anything on their own record | 3, 21 | MVP |
| SEC-03 | Session revoke | Removing access ends web and mobile sessions within 1 minute | 3 | MVP |
| SEC-04 | Personal data export | One person's data in a machine-readable file | 20.3 | MVP |
| SEC-05 | Erasure | Anonymises a person while keeping audit facts | 20.3 | MVP |
| SEC-06 | Retention settings | How long location coordinates and other data are kept | 20.4 | MVP |
| SEC-07 | Data processing agreement | Accepted at sign-up, with a published sub-processor list | 20.3 | MVP |
| SEC-08 | Privacy notice templates | For customers to give their workers about location and cover ranking | 20.3 | MVP |

## 12. Switching from other tools

| ID | Feature | What it does | PRD | Phase |
| --- | --- | --- | --- | --- |
| MIG-01 | Import wizard | CSV or Excel upload, column mapping, saved mappings | 5.9 | MVP |
| MIG-02 | Sites and positions import | Maps each source location and role to a site or position | 5.9 | MVP |
| MIG-03 | Upcoming shifts import | Assigned and open shifts land as drafts marked Imported; nobody is told until publish | 5.9 | MVP |
| MIG-04 | Shift templates import | Templates kept in the site's time zone | 5.9 | MVP |
| MIG-05 | Import preview | Row-level errors, and shifts that fail eligibility flagged Needs review | 5.9 | MVP |
| MIG-06 | Undo and re-import | Undo one import as a batch for 7 days; a re-import updates instead of duplicating | 5.9 | MVP |
| MIG-07 | Time off and availability import | Approved time off and weekly availability | 5.9 | MVP |
| MIG-08 | Ready-made mappings | When I Work, Deputy and RotaCloud exports map without setup; spreadsheet templates | 5.9 | MVP |
| MIG-11 | Qualifications import | Licences and qualifications by CSV, matched to people, with expiry dates checked | 5.9 | MVP |
| MIG-09 | Direct import through other tools' APIs | Connect the old tool and pull data without exporting files | 5.9 | v1.1 |
| MIG-10 | Past shifts and timesheets import | History for reports and cover analysis | 5.9 | v1.1 |

## Totals and gaps

143 of 163 features are planned for the MVP. Features per area, by the phase the PRD gives them:

| Area | MVP | v1.1 | v2 | Total |
| --- | --- | --- | --- | --- |
| Schedule builder | 18 | 3 |  | 21 |
| Time and attendance | 14 | 2 | 2 | 18 |
| Setup | 15 | 1 |  | 16 |
| Shift changes | 15 |  |  | 15 |
| Calendar and notifications | 14 | 1 |  | 15 |
| Billing, platform, mobile | 13 |  |  | 13 |
| Rules, cover, draft | 10 | 1 | 2 | 13 |
| Coverage and reports | 9 | 3 |  | 12 |
| Accounts and access | 11 | 1 |  | 12 |
| Switching from other tools | 9 | 2 |  | 11 |
| Availability and time off | 7 | 2 |  | 9 |
| Security and privacy | 8 |  |  | 8 |
| **All** | **143** | **16** | **4** | **163** |
