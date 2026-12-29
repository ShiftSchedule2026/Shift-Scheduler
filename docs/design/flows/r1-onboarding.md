# Employer onboarding: from the sign-up code to a first [schedule]

**Status.** First version, 23 December 2026, drawn by the designer. Both founders agreed questions 1, 3 and 10 in section 7 in December 2026.

**What it covers.** What an employer sees after the sign-up code is right, up to the page that tells them what to do first: [Schedule] in Release 1, the Dashboard in Release 6.

| Part | Release | Features |
|---|---|---|
| CO-1 Set up your [company] | 1 | ACC-01, ACC-05, ACC-06 |
| The [schedule], still empty | 1 | SCH-01 |
| The data agreement on CO-1 | 6 | SEC-07 |
| CO-2 Choose your industry | 6 | ACC-10 |
| The trial line | 6 | ACC-03 |
| The setup checklist | 6 | ACC-02 |

The designer has a clickable version of every state here, as one HTML file.

![The company page and the first page on a phone, then the first page in Releases 1 and 6 on a computer](r1-onboarding-pages.png)

## 1. Who arrives here, and who doesn't

- **An employer who has just signed up.** The sign-up code is right, the login belongs to no [company], so they go straight to CO-1. From Release 1.
- **Anyone else who has never been in a [company].** From Release 1 they go to CO-1 too. An employee can't make an account without an invite, so "Your account is ready" (NC-1) is a Release 0 page only (the designer, 23 December).
- **Not someone who has been deactivated.** With no other [company], they see "Your account has been deactivated" and can only sign out (the designer, 23 December): NC-2 in [r0-sign-in.md](r0-sign-in.md), SET-13.
- **Not a [worker].** A [worker] joins from an invite and never sees these pages. CO-1 says what to do for one who came in by the wrong door: "Work for an employer? Join from their invite." It is words, not a link, because the invite is the only way in.

The login has no role of its own (R0-09 AC10). Finishing CO-1 makes the [company], gives it its 6-character code (ACC-05) and makes this person its owner (ACC-06).

## 2. The flow

```mermaid
flowchart LR
  code(["Sign-up code is right"])
  co1["CO-1 Set up your [company]<br/>R1 · ACC-01"]
  made[["The [company] is created<br/>R1 · ACC-05, ACC-06"]]
  r6{"Release 6?"}
  co2["CO-2 Choose your industry<br/>R6 · ACC-10"]
  trial[["The trial starts<br/>R6 · ACC-03"]]
  home["[Schedule], still empty<br/>R1 · SCH-01"]
  list["Dashboard, with the setup checklist<br/>R6 · ACC-02"]
  normal["The normal dashboard<br/>R4 · COV-04"]
  code --> co1 --> made --> r6
  r6 -->|"No"| home
  r6 -->|"Yes"| co2 --> trial --> list
  co2 -.->|"Skip for now"| trial
  list -->|"First [schedule] published"| normal
```

## 3. CO-1 Set up your [company]

It sits in the signed-out frame: the person is signed in, but has no [company] to open. The day panel is empty for the same reason, and its line, "See where you’re needed next.", is hidden on CO-1 and CO-2, as on SU-1 and SU-2: it speaks to a worker, and an owner is reading.

**States.** Opens (filled in from the device where it can be) → typing → sending (button busy after 300 ms) → made, or: a field is missing, the server failed (banner), offline (the button says why), signed out by the system. An account that already has a [company] never sees this card: it goes to the app.

| # | Part | Behaviour | Strings |
|---|---|---|---|
| 1 | Title and line | The line says how little is asked and that none of it is final | `onb.company.title`, `onb.company.line` |
| 2 | Your name | Question 1. Empty to start with. Checked on Create | `auth.common.nameLabel`, `field.name.missing` |
| 3 | [Company] name | A tooltip says who sees it. Checked on Create | `onb.company.nameLabel`, `onb.company.nameHelp`, `field.company.missing` |
| 4 | Country | A list. Starts on the country the device's time zone belongs to, proposed, question 2. Never the device's language: one in Dublin or Lagos is often set to British English, and the country picks the working-time rules. Empty, with the placeholder, when the zone has no one country | `onb.company.countryLabel`, `onb.company.countryPlaceholder`, `field.country.missing` |
| 5 | Time zone | A list, grouped by region, each with its offset. Starts on the device's own. A tooltip gives the time there now and changes with the choice | `onb.company.zoneLabel`, `onb.company.zoneHelp` |
| 6 | From Release 6: the data agreement | A checkbox, never ticked for them, with links to the agreement and the sub-processor list. Here and not on CO-2, question 3 | `onb.agree.label`, `onb.agree.read`, `onb.agree.list`, `field.agree.missing` |
| 7 | Main button | Create company. Busy: Creating… | `onb.company.submit`, `onb.company.submitBusy` |
| 8 | Quiet line: the wrong door | Words only | `onb.company.workerLine` |
| 0 | Top corner: the wrong account | "Wrong account? Sign out", where "Already have an account? Sign in" sits on the pages before it. It was a second link under the button until 23 December | `auth.noCompany.wrong`, `auth.noCompany.signOut` |

Failure and offline use the sign-in cards' own parts and strings (`auth.common.failed`, `auth.common.offlineReason`). What was typed stays on the card after a failure.

## 4. CO-2 Choose your industry (Release 6)

The [company] exists by now, so this page can be skipped and picked up from the checklist (PRD 5.1: every step can be skipped and resumed).

**States.** Opens with nothing chosen → one chosen → saving → saved, or: Continue with nothing chosen (message under the list), the server failed, offline.

| # | Part | Behaviour | Strings |
|---|---|---|---|
| 1 | Title and line | The line says what the choice changes and that it can be undone | `onb.industry.title`, `onb.industry.line` |
| 2 | Seven choices, one at a time | The card under the pointer turns the lightest blue (`color-control-card-background-hover`). Each names what it starts with: the sample [positions] in PRD Appendix B. The six named industries come first and General last, as the one for anything else. Nothing is chosen for them | `onb.industry.security` … `onb.industry.general`, `onb.industry.startsWith`, `onb.industry.agencyDesc`, `onb.industry.generalDesc`, `field.industry.missing` |
| 3 | Main button | Continue. Busy: Saving… | `onb.industry.submit`, `onb.industry.submitBusy` |
| 4 | Second choice, blue text centred under the button | Skip for now. The [company] keeps the General words until one is chosen | `onb.industry.skip` |

## 5. Where it lands

**Release 1: [Schedule], still empty. Release 6: the Dashboard** (the designer, 23 December 2026). The dashboard is the first page from Release 4, so the checklist belongs there and no longer on [Schedule]. Once the first [schedule] is published the normal dashboard takes over: [r4-dashboard.md](r4-dashboard.md). Steps still skipped by then stay reachable on their own pages. In Releases 4 and 5, before the checklist exists, the new [company]'s dashboard has one message, "Add your first [site]".

**The look (the designer, 23 December 2026).** A pure white page, set as a sheet on the app's off-white frame with the menu (design-system decision 88, chosen the same day). Every outline is the text field's soft light grey, with nothing heavier beside it and never a line down one side of a box. The page is the week itself: this week's seven days in the [company]'s time zone, starting on the company's first day of the week (PRD D39), with today in the schedule's own blue pill. Since 28 December 2026 it has the calmer week's look (design-system decisions 94 and 95): lines between rows only, rows of 60, no tint on today. Its empty rows fade out: five under Release 1's prompt, ten beside the checklist, so the week runs about as far down as the list.

- **Release 1.** The week's first row is the prompt, set to the left where the first row's name would be. There is no icon and no card in the middle.
- **Release 6.** The checklist sits beside the week, and the week fills in as steps are done: the [site] in its corner, then people, then [shifts] as outlined drafts with a dot in the [position]'s colour, then filled light blue once published. Shapes only, never made-up names. Below 880 px of room the week gives way to the checklist.
- **What moves.** When a step's button is pressed, the bar grows from where it was, the new tick settles, and the week's new pieces fade in. Transform and opacity only, on the design system's reveal time and curve. The week's pieces arrive a row at a time (0, 40 and 70 ms), the bar takes 280 ms and starts from where it is on screen, and the last step's "ready" line fades in. Skip moves nothing, a press from the keyboard changes at once, and with reduced motion only the fade is left. An independent motion review on 23 Dec passed this with fixes, all applied. The bar's 280 ms is its own token, `duration-progress` (design-system decision 82).
- **The menu.** As every page of the app has it from Release 1: Inbox; "Planning" with [Schedule]; "Records" with [Workers], Licences and [Sites]; Settings and the account at the foot. Release 6 adds the pages built by then: Dashboard at the top, Requests and Attendance under Planning, Reports under Records. The open page is marked by a soft grey fill, darker text and a filled icon, with no line on its left. Every other icon is outlined (design-system decisions 81, 88 and 89). The order and the two group names are agreed.
- **The checklist's rows.** Done: a tick and its name. Next: its one line, the filled button and Skip. Every other step is one quiet row to press, with "Skipped" or the reason it can't start at its end. A step that can't start is in the quieter text colour; one that can is in the main one. Offline, no step can be pressed, so they all go quiet and lose their arrows.
- **A narrow week.** Beside the checklist the name column is 132 instead of 204, and 96 under 560 px, so every day's name stays inside its column.

The app's own frame. The words follow the [company]'s labels, so a General [company] reads "Add your first location" and a Security one "Add your first site".

**Release 1.** A banner says the [company] is set up. The page holds one empty state with one button.

| Part | Strings |
|---|---|
| Banner, once | `onb.company.made` |
| Empty state | `onb.empty.title`, `onb.empty.text`, `onb.empty.add` |

**Release 6.** The page is the Dashboard, with today's date by its title. The checklist's next step is the same action as Release 1's empty state. A quiet line under it gives the trial's last day and its terms, with no countdown.

**States of the checklist.** Each step is to do, next, done or skipped. One step is next: the first that isn't done or skipped. It alone has the filled button, with Skip beside it. A skipped step stays as a row to press and says Skipped. "Publish your first [schedule]" can't start before there is a [site], and says so. With the first [schedule] published, the list gives way to one line, and the next visit opens the normal dashboard.

| # | Step (PRD 5.1) | Strings |
|---|---|---|
| 1 | [Company] name, country and time zone. Done on arrival | `onb.step.company` |
| 2 | Industry. Done on arrival unless skipped | `onb.step.industry`, `onb.step.industryDesc`, `onb.step.industryDo` |
| 3 | First [site] | `onb.step.site`, `onb.step.siteDesc`, `onb.step.siteDo` |
| 4 | [Positions] | `onb.step.positions`, `onb.step.positionsDesc`, `onb.step.positionsDo` |
| 5 | Invite people or import a CSV | `onb.step.people`, `onb.step.peopleDesc`, `onb.step.peopleDo` |
| 6 | First [shift] template | `onb.step.template`, `onb.step.templateDesc`, `onb.step.templateDo` |
| 7 | First [schedule] | `onb.step.schedule`, `onb.step.scheduleDesc`, `onb.step.scheduleDo`, `onb.step.needsSite` |

When the only steps left wait on a skipped one, that skipped step is next again, with its filled button and no second Skip.

Shared: `onb.list.title`, `onb.list.progress`, `onb.step.skip`, `onb.step.skipped`, `onb.step.done`, `onb.list.allDone`, `onb.trial.line`.

The checklist is a new part: the design system has no checklist row or progress bar that shows an amount. The prototype draws it from tokens, as a stand-in.

## 6. Why it works this way

- **One short page before the app** (Hick's Law, Minimise Task Perception). Four details, and the line says they can change. The employer map already fixed this as one page.
- **Filled in from the device** (Default Bias). Country and time zone start on what the device reports. The time zone's help line gives the time there now, so the default is checked at a glance instead of trusted.
- **The wrong door has a way back** (Mental Model). Employers create accounts and everyone else joins from an invite, so CO-1 says who it is for by its title and tells an employee to use their invite.
- **Agreement before the data** (Earn Trust First, and no pre-ticked box). In Release 6 the data agreement is accepted on the page that creates the [company].
- **The checklist starts part done** (Goal Gradient Effect). Two of seven are done on arrival, and they are real: the person did them.
- **One filled button at a time** (Visual Hierarchy). The next step is the only one with a filled button. Every other step is still open, so the order is advice, except where a step can't work yet.
- **Skipping is as easy as doing** (Reactance). Skip sits beside the step's button, and a skipped step stays in the list.
- **The trial line states terms, not pressure.** The last day and "no card needed", with no countdown and no upgrade button.

## 7. Open questions

| # | For | Question | Proposed |
|---|---|---|---|
| 1 | Both founders | Nothing asks a new owner for their name. Sign-up takes an email and a password, and the app's menu, the audit log and the invites they send all need a name. | **Agreed, December 2026** (PRD 5.1): ask on CO-1, as the invite's page asks a [worker] |
| 2 | Both founders | The PRD doesn't say what country and time zone start as | **Decided by the designer, 28 Dec 2026.** The device's time zone, and the country it belongs to, both changeable. Until a design review on 23 December the country came from the device's language |
| 3 | Both founders | The employer map puts the data agreement on "Choose your industry", after the [company] exists, and PRD 5.1 says every checklist step can be skipped. An agreement can't be skipped | **Agreed, December 2026** (PRD 5.1): accept it on CO-1 in Release 6, before any data, and leave the industry page free to skip |
| 4 | Both founders | How long can a [company] name be, and may two share a name? | **Decided by the designer, 28 Dec 2026.** Up to 100 characters, and two may share a name. The message for a longer one isn't drawn. The prototype only refuses an empty name |
| 5 | Both founders | Where does the checklist live once the [schedule] has [shifts], and when does it go away for good? | **Answered by the designer, 23 Dec 2026:** on the Dashboard, until the first [schedule] is published. **Agreed by both founders, December 2026** |
| 6 | Both founders | Which steps need another first? Only one is certain: a [schedule] needs a [site] | **Decided by the designer, 28 Dec 2026.** Draw only that one |
| 7 | Both founders | The plural words for Hospitality, Retail, Cleaning and Staffing agency come with ACC-10. The menu needs them | **Decided by the designer, 28 Dec 2026.** The plain plurals of Appendix B's words, in the table below. The prototype adds an "s". Not for the build |
| 8 | Both founders | Is the trial's wording right? The PRD marks the trial "proposed" | **Decided by the designer, 28 Dec 2026.** As `onb.trial.line` |
| 9 | The designer | The lists for country and time zone are the device's own in the prototype. The build would use the design system's Select with search | The design system's Select |
| 10 | Both founders | Someone removed from their only [company], with no new invite, signs in and has no [company]. What do they see? | **Answered by the designer, 23 Dec 2026:** a page of their own, NC-2, with Sign out only. Agreed by both founders, December 2026 (PRD D37) |
| 11 | Both founders | Where do "Read the agreement" and "Sub-processors" open: a new tab or a panel? Each needs a page of its own | **Decided by the designer, 28 Dec 2026.** A new tab for each, so what is typed stays. The two pages aren't drawn |
| 12 | Both founders | Which tab holds the Dashboard on a phone? The four agreed tabs are [Schedule], Inbox, [Workers] and More | **Decided by the designer, 28 Dec 2026.** None of its own. The Dashboard is the first item in More, and More is marked while it's open. The Figma screens mark More; the More page isn't drawn with it yet |

**Plurals for question 7.** The singular words are in PRD Appendix B, which gives plurals only for General, Care and Security.

| Term | Hospitality | Retail | Cleaning and facilities | Staffing agency |
|---|---|---|---|---|
| Worker | Team members | Colleagues | Operatives | Workers |
| Manager | Managers | Store managers | Supervisors | Coordinators |
| Site | Venues | Stores | Sites | Client sites |
| Shift | Shifts | Shifts | Shifts | Shifts |
| Open shift | Open shifts | Open shifts | Vacant shifts | Open shifts |

## 8. Strings

"company", "location", "shift", "schedule" and "positions" in these strings are the label service's words, shown here with the General values. `{site}`, `{shift}` and `{schedule}` are filled from the [company]'s labels; `{company}` is its name.

| Key | Text | Where |
|---|---|---|
| `onb.company.title` | Set up your company | CO-1 |
| `onb.company.line` | You can change these details later in settings. | CO-1, under the title |
| `onb.company.nameLabel` | Company name | CO-1 |
| `onb.company.nameHelp` | Your people see this name. | CO-1, tooltip by the label |
| `onb.company.countryLabel` | Country | CO-1 |
| `onb.company.countryPlaceholder` | Choose a country | CO-1, when the time zone has no one country |
| `onb.company.zoneLabel` | Time zone | CO-1 |
| `onb.company.zoneHelp` | It’s {time} there now. | CO-1, tooltip by the time zone's label |
| `onb.company.submit` | Create company | CO-1 main button |
| `onb.company.submitBusy` | Creating… | Busy |
| `onb.company.workerLine` | Work for an employer? Join from their invite. | CO-1, the last line. Words only, no link |
| `onb.company.made` | {company} is set up. | The banner on the first page of the app |
| `field.company.missing` | Enter your company’s name | CO-1 |
| `field.country.missing` | Choose a country | CO-1 |
| `onb.agree.label` | I accept the data processing agreement | CO-1, Release 6 |
| `onb.agree.read` | Read the agreement | CO-1, link under the checkbox |
| `onb.agree.list` | Sub-processors | CO-1, link under the checkbox |
| `field.agree.missing` | Accept the agreement to create your company | CO-1, Release 6 |
| `onb.industry.title` | Choose your industry | CO-2 |
| `onb.industry.line` | It sets the words and positions you start with. You can change them later. | CO-2, under the title |
| `onb.industry.security` | Security | CO-2 |
| `onb.industry.care` | Care and healthcare | CO-2 |
| `onb.industry.hospitality` | Hospitality | CO-2 |
| `onb.industry.retail` | Retail | CO-2 |
| `onb.industry.cleaning` | Cleaning and facilities | CO-2 |
| `onb.industry.agency` | Staffing agency | CO-2 |
| `onb.industry.general` | General | CO-2 |
| `onb.industry.startsWith` | Starts with {positions} | CO-2, under each industry |
| `onb.industry.agencyDesc` | You add your own positions | CO-2, under Staffing agency |
| `onb.industry.generalDesc` | For anything else. Starts with {positions} | CO-2, under General |
| `onb.industry.submit` | Continue | CO-2 main button |
| `onb.industry.submitBusy` | Saving… | Busy |
| `onb.industry.skip` | Skip for now | CO-2 link |
| `field.industry.missing` | Choose an industry, or skip for now | CO-2 |
| `onb.empty.title` | Add your first {site} | The empty [schedule] |
| `onb.empty.text` | Every {shift} happens at a {site}, so that comes first. | The empty [schedule] |
| `onb.empty.add` | Add {site} | The empty [schedule] |
| `onb.trial.line` | Free trial until {date}. Every feature, no card needed. | Under the checklist, Release 6 |
| `onb.list.title` | Get {company} ready | The checklist |
| `onb.list.progress` | {done} of {total} done | The checklist |
| `onb.list.allDone` | {company} is ready. | In place of the checklist, once the first [schedule] is published |
| `onb.step.skip` | Skip | Beside the next step's button |
| `onb.step.skipped` | Skipped | A skipped step |
| `onb.step.done` | Done | A done step, for screen readers |
| `onb.step.needsSite` | Needs a {site} first | The [schedule] step, before a [site] exists |
| `onb.step.company` | Set up your company | Step 1 |
| `onb.step.industry` | Choose your industry | Step 2 |
| `onb.step.industryDesc` | It sets the words and positions you start with. | Step 2 |
| `onb.step.industryDo` | Choose industry | Step 2 button |
| `onb.step.site` | Add your first {site} | Step 3 |
| `onb.step.siteDesc` | Every {shift} happens at a {site}, so this comes first. | Step 3 |
| `onb.step.siteDo` | Add {site} | Step 3 button |
| `onb.step.positions` | Add your positions | Step 4 |
| `onb.step.positionsDesc` | The jobs you fill on each {shift}. | Step 4 |
| `onb.step.positionsDo` | Add positions | Step 4 button |
| `onb.step.people` | Add your people | Step 5 |
| `onb.step.peopleDesc` | Invite them one by one, or import a CSV. | Step 5 |
| `onb.step.peopleDo` | Add people | Step 5 button |
| `onb.step.template` | Make a {shift} template | Step 6 |
| `onb.step.templateDesc` | Save the {shift} times you use most. | Step 6 |
| `onb.step.templateDo` | Make a template | Step 6 button |
| `onb.step.schedule` | Publish your first {schedule} | Step 7 |
| `onb.step.scheduleDesc` | People only see a {shift} once it’s published. | Step 7 |
| `onb.step.scheduleDo` | Open the {schedule} | Step 7 button |

## 9. What it was drawn from

Mobbin research, 23 December 2026, web. Each is a reference for a principle, not a layout.

- [Deputy, setting up a schedule](https://mobbin.com/flows/c6f927b7-1fdf-4a32-a2ae-0b07d3eb7ebd): setup says you needn't add everything now, inviting people can be skipped, and it ends on an empty week with the tasks still in reach.
- [7shifts, company settings](https://mobbin.com/flows/e9690dc6-1bef-4267-a5f2-05adfb0bd4e4): the same few company facts live on in settings.
- [Linear](https://mobbin.com/screens/5c68cc35-0d93-47ba-b27e-ed4efe90b75c) and [Dovetail](https://mobbin.com/screens/962f69c3-96af-4865-8aa3-b582e4bf1f7d): one short card, with the signed-in account and a way out in view.
- [Dub](https://mobbin.com/screens/5093f0aa-eee6-418d-b318-6792d35837b8): says the answer can be changed later.
- [Pinterest](https://mobbin.com/screens/92ead582-a6bc-4779-b0db-5ea04997e2ef), [Fresha](https://mobbin.com/screens/85fe8bb4-b210-4abb-8c91-e1bf156b18af) and [Mailchimp](https://mobbin.com/screens/175b67d6-793c-480a-9500-78e2d20e2952): one industry from a short list, each with an example, and a choice for "none of these".
- [HoneyBook](https://mobbin.com/screens/d345c7a0-0468-49fc-ad35-82b66fe1e7a5) and [Wix](https://mobbin.com/screens/be19b28a-01bc-408e-9b31-528ace0739f3): a count of steps done, and only the next step filled.
- [Plane](https://mobbin.com/screens/0d05e334-a15e-4d5f-9887-1479127103df): the trial's terms in plain words, with no charge to come.
