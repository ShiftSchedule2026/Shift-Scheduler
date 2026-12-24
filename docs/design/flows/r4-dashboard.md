# Release 4: the dashboard

**COV-04** (manager dashboard) and **COV-05** (leadership dashboard), Release 4, epic 4.4. PRD 12.1, 12.2, 12.3, 13 and 14. From the designer's page map: Dashboard, for owners and admins, and for [managers] with their own [sites].

The designer has a clickable version of every state here, as one HTML file. Words in square brackets are the [company]'s own labels.

![Now and Trends on a computer](r4-dashboard-pages.png)

**Decided by the designer, 23 December 2026.** The dashboard is built in Release 4, as planned, and [Schedule] stays the first page until then. It leads with what needs doing, with the next 14 days under it. In Release 6 a new [company]'s setup checklist sits here and no longer on [Schedule]. Once the first [schedule] is published, the normal dashboard takes over.

## 1. People

Lines marked **E** are evidence, with the source. Lines marked **A** are assumptions, to check with pilots.

**Aoife Byrne, [manager] at Docklands Main Gate.**
- Goal: "What do I have to sort out before I go home?" (A)
- Situation: opens it first thing and between calls. Sees her own [sites] only (E: PRD 3).
- Worry: a night with nobody on it that she hears about from the [client] (A).

**Niamh Kelly, owner.**
- Goal: know which of her [sites] is in trouble without opening each one. Once a month, know whether they're delivering what was sold (E: PRD 12.3 names both; A: how often).

## 2. What the page has to answer, in this order

1. **What is short, and what is soonest?** Cover needed, in the order it starts.
2. **What is waiting for me?** Requests, missing [clock-outs], rule breaches, [schedules] not published far enough ahead.
3. **Where are the next 14 days weak?** One line per [site].
4. **Are we getting better?** Trends, a second view for owners and admins.

There is no row of number cards. A number on this page always sits beside the thing it counts, and opens it.

## 3. The page

**Header, one row** (as decision 90): the menu's fold button, "Dashboard", today's date, and for owners and admins the switch Now or Trends.

**Now.**

- **Cover needed.** One row per gap: when, the [position], the [site], where cover finding has got to, and how many people short. Soonest first, five at a time. Only the first row has a filled button. The others are quiet rows to press. Both open the [shift] on the [schedule] with who can work it (SCH-10).
- **Waiting for you.** One row per kind of work, with its count and the detail that says how pressing it is. It never lists every request here: that's the Requests page. A kind with nothing in it isn't shown.
- **Next 14 days.** One row per [site], today first, with a space before each new week. [Sites] with the soonest gap come first. Days that are covered join into one quiet band, so a gap is a break in the line. A day opens to the times and [positions] that day needs, and to the [schedule].
- Pointing at a gap in the list outlines its day in the 14 days.

Both lists sit side by side from 860 px of room, so the page shows all three parts at 1440 by 900 with no scrolling. Under that they stack, in the same order.

**Trends.** Three measures over the last six full months, each against the [company]'s own target. Then a table of [sites], the ones with most off target first. A [company] without [contracts] has two measures: attendance and hours covered by others. The charts are drawn with Recharts (the designer, 23 December 2026; design-system decision 91), with every value printed and no animation.

**On a phone** (Release 5 has the apps; this is the web page made narrow, or zoomed to 200%): the same parts in one column. The 14 days scroll sideways, with the [site] names staying in place.

## 4. Rules

| Rule | From |
|---|---|
| Day status: Covered, Short (1 person short), Critical (2 or more), Not measured (no requirement), Not scheduled yet (after the last published day) | PRD 12.1, COV-02 |
| Drafts and open [shifts] never count as cover | PRD 12.1 |
| One gap list feeds both the list and the 14 days, so they can't disagree | This spec |
| An [open shift] and the gap it leaves are one row, not two | This spec, question 1 |
| "Cover not found" shows when nobody accepted by the escalation time, 2 hours before the start unless the [company] changes it | PRD 14, CVR |
| A [schedule] is due when it's published for fewer days ahead than the [site]'s notice rule, 14 days in the presets | PRD 13 |
| Targets come from settings. With no target, there is no line and no "off target" | PRD 12.3 |
| Trends use full months only, so half of December never looks like a fall | This spec |
| A [manager] sees their own [sites] and no Trends | The page map; question 4 |

## 5. States

| State | What shows |
|---|---|
| Loading | Nothing for 300 ms, then grey bars in the shape of the page. The header stays |
| Loaded | As above |
| Nothing short | The cover list says so, and what it's based on. The 14 days show the band unbroken |
| Nothing waiting | The list says so |
| Many [sites] | Eight [sites], then a button for the rest. Five gaps, then a button for the rest |
| No numbers set at any [site] | The 14 days give way to one message with the way to set them. Gaps still list the [open shifts] |
| One [site] without numbers | A hatched row, "Not measured" |
| Didn't load | One message, with Try again |
| Didn't update | A warning above the page with the time of what's shown |
| Offline | The last copy with its time. Buttons that need the server say why they can't be used. Without a copy, one message |
| Trends, before the first full month | One message with the date the first figures show |
| New [company], Release 4 and 5 | One message, "Add your first [site]" |
| New [company], Release 6 | The setup checklist beside the week that fills in: [r1-onboarding.md](r1-onboarding.md) section 5 |
| [Worker] | Dashboard isn't in their menu |

## 6. Why it works this way

- **Hick's Law, Visual Hierarchy:** one filled button on the page, on the gap that starts soonest. The page answers "what first" without the person comparing rows.
- **Recognition over recall:** each row says when, who and where, so nothing has to be looked up before acting.
- **Law of Prägnanz:** a covered fortnight reads as one unbroken band. The eye goes to the breaks.
- **Chunking:** work that piles up is one row per kind with a count. Gaps are one by one, because each needs its own answer.
- **Negativity Bias:** when nothing is short the page says so plainly. It isn't left looking broken or empty.
- **Ethics check:** no red count on the menu and no countdown. The page never ranks or scores a person.

## 7. Open questions

| # | For | Question | Proposed |
|---|---|---|---|
| 1 | Both founders | PRD 12.3 lists open [shifts] and coverage gaps as separate to-dos. An open [shift] is usually the same hole as its gap | One row for both |
| 2 | Both founders | "Site health" has no definition | No score. The table says "On target" or how many measures are off target |
| 3 | Both founders | "Attendance" has no definition | [Shifts] someone worked, as a share of those planned |
| 4 | Both founders | Who sees the leadership view? The permission matrix doesn't say | Owners and admins |
| 5 | Both founders | A [site] with two [positions] each one person short at the same time: Short or Critical? PRD 12.1 counts the slice, and coverage is per [position] | Critical, because two people are missing |
| 6 | Both founders | A [site] with no notice rule: is its [schedule] ever due? Custom starts with every rule off | No |
| 7 | Both founders | Dashboard's place in the menu, beside Inbox and above "Planning" | As drawn |
| 8 | Both founders | A new [company] in Releases 4 and 5, before the checklist exists | "Add your first [site]", as [Schedule] has it |
| 9 | Both founders | What the starting targets are | None until someone sets them. The prototype's 98%, 97% and 8% are samples |

## 8. Strings

Every string by key. `{L:shift}` and the like are the [company]'s own labels, in the lower-case form inside a sentence and the sentence form at its start (design-system.md section 20). English (UK), sentence case.

| Key | English | Where |
|---|---|---|
| `dash.title` | Dashboard | Page title, menu |
| `dash.view.name` | View | Name of the switch |
| `dash.view.now` | Now | |
| `dash.view.trends` | Trends | |
| `dash.cover.title` | Cover needed | Heading |
| `dash.cover.count` | {n, plural, one {# gap} other {# gaps}} in 14 days | Beside the heading |
| `dash.cover.today` | Today | A row's day |
| `dash.cover.tomorrow` | Tomorrow | A row's day |
| `dash.cover.nextDay` | next day | Spoken after an end time on the next day |
| `dash.cover.short` | {n} short | Badge |
| `dash.cover.notFound` | Cover not found | PRD 14 |
| `dash.cover.finding` | Finding cover | |
| `dash.cover.idle` | Nobody asked yet | |
| `dash.cover.asked` | {n} asked | Under the status |
| `dash.cover.fill` | Fill {L:shift} | The first row's button |
| `dash.cover.more` | Show {n} more | |
| `dash.cover.fewer` | Show fewer | |
| `dash.cover.none` | No cover needed | |
| `dash.cover.noneText` | The {L:schedule} you’ve published has everyone it needs. | |
| `dash.wait.title` | Waiting for you | Heading |
| `dash.wait.requests` | {n, plural, one {Request to answer} other {Requests to answer}} | After its count |
| `dash.wait.requestsSub` | Oldest sent {day} | |
| `dash.wait.clock` | {n, plural, one {{L:shift}} other {{L:shifts}}} with no {L:clockOut} | After its count |
| `dash.wait.clockSub` | Oldest is {day} | |
| `dash.wait.breaches` | {n, plural, one {Rule breach to check} other {Rule breaches to check}} | After its count |
| `dash.wait.publish` | {n, plural, one {{L:schedule}} other {{L:schedules}}} to publish | After its count |
| `dash.wait.publishSub` | {site} ends {day} | The soonest |
| `dash.wait.none` | Nothing is waiting | |
| `dash.wait.noneText` | Requests and checks show here when they need you. | |
| `dash.map.title` | Next 14 days | Heading |
| `dash.map.name` | Cover for the next 14 days, by {L:site} | Name of the grid |
| `dash.map.covered` | Covered | PRD 12.1 |
| `dash.map.short` | Short | PRD 12.1 |
| `dash.map.critical` | Critical | PRD 12.1 |
| `dash.map.unmeasured` | Not measured | PRD 12.1 |
| `dash.map.unscheduled` | Not scheduled yet | PRD 12.1 |
| `dash.map.cell` | {site}, {day}, {state} | A day's spoken name |
| `dash.map.from` | {site}, from {day}, {state} | The merged days' spoken name |
| `dash.map.have` | {have} of {need} | In a day's details |
| `dash.map.whyUnmeasured` | Nobody has set how many people this {L:site} needs. | In a day's details |
| `dash.map.whyUnscheduled` | Published to {day}. | In a day's details |
| `dash.map.set` | Set people needed | SET-05 |
| `dash.map.open` | Open {L:schedule} | In a day's details |
| `dash.map.more` | Show all {n} {L:sites} | |
| `dash.map.noneTitle` | Set how many people each {L:site} needs | No numbers at any [site] |
| `dash.map.noneText` | Then you see which days are short before they happen. | |
| `dash.trend.hours` | Hours delivered | Measure |
| `dash.trend.hoursHelp` | Hours worked, as a share of the hours your {L:contracts} ask for. | Tooltip |
| `dash.trend.attendance` | Attendance | Measure |
| `dash.trend.attendanceHelp` | {L:shifts} someone worked, as a share of those planned. | Tooltip |
| `dash.trend.others` | Covered by others | Measure |
| `dash.trend.othersHelp` | Hours worked by someone other than the person first planned. | Tooltip |
| `dash.trend.what` | What this measures | Name of the tooltip's button |
| `dash.trend.target` | Target | On the target line |
| `dash.trend.off` | Off target | Badge |
| `dash.trend.on` | On target | In the table |
| `dash.trend.offN` | {n} off target | In the table |
| `dash.trend.chart` | {measure} by month: {values}. Target {target}. | A chart's spoken name |
| `dash.trend.change` | Change targets | Button |
| `dash.trend.sites` | {L:sites} in {month} | Heading |
| `dash.trend.health` | Health | Column |
| `dash.trend.none` | Not measured | A [site] with no [contract] |
| `dash.trend.earlyTitle` | Trends start after your first full month | |
| `dash.trend.earlyText` | The first figures show on {day}. | |
| `dash.new.title` | Add your first {L:site} | New [company] |
| `dash.new.text` | Every {L:shift} happens at a {L:site}, so that comes first. | |
| `dash.new.do` | Add {L:site} | |
| `dash.loaded` | {gaps}. {n} waiting for you. | Announced |
| `dash.stillLoading` | Still loading… | After 10 seconds |
| `dash.failed.title` | The dashboard didn’t load | |
| `dash.failed.text` | Check your connection, then try again. | |
| `dash.failed.again` | Try again | |
| `dash.stale` | The dashboard didn’t update. This is how it was at {time}. | A refresh that failed |
| `dash.offline.reason` | You’re offline | Why a button can't be used |
| `dash.offline.strip` | You’re offline. Showing this page as it was at {time}. | Offline strip |
| `dash.offline.back` | You’re back online. | Offline strip |
| `dash.offline.title` | Can’t open this page offline | |
| `dash.offline.text` | It hasn’t been opened on this device yet. It loads once you’re back online. | |

## 9. Checks

In the browser (579 checks on the prototype, in Chromium, and all pass). The list, the 14 days and each day's details agree, read from the screen; every state in section 5; both [companies]' words; keyboard and spoken names; widths from 320 to 1920; axe on every state.

## 10. What it was drawn from

Mobbin research, 23 December 2026, web. Each is a reference for a principle, not a layout.

- [Deel](https://mobbin.com/screens/6bd4989c-7a50-413e-be7e-e955b2394a29): each kind of waiting work once, with its count and a way in.
- [Remote](https://mobbin.com/screens/6ceeceaf-4579-484c-9885-3c4f71a83a0e): things to do carry their date, so the order explains itself.
- [Rox](https://mobbin.com/screens/62b4d10c-498e-49eb-bf78-3b944290f407): a finished list says it's finished.
- [Profound](https://mobbin.com/screens/58b40c44-7fe9-4085-9340-aa12d196c8a1): a table of days read by its breaks, not cell by cell.
- [Vanta](https://mobbin.com/screens/eb1d71b4-2b3c-4a83-8435-bdc0e7cbb9e2): a measure next to its target.
