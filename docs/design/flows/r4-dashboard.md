# Release 4: the dashboard

**COV-04** (manager dashboard) and **COV-05** (leadership dashboard), Release 4, epic 4.4. PRD 12.1, 12.2, 12.3, 13 and 14. From the designer's page map: Dashboard, for owners and admins, and for [managers] with their own [sites].

The designer has a clickable version of every state here, as one HTML file. Words in square brackets are the [company]'s own labels.

![The dashboard with three sites, with one site, and on a phone](r4-dashboard-pages.png)

**Decided by the designer, 23 December 2026.** The dashboard is built in Release 4, as planned, and [Schedule] stays the first page until then. It leads with what needs doing, with the next 14 days under it. In Release 6 a new [company]'s setup checklist sits here and no longer on [Schedule]. Once the first [schedule] is published, the normal dashboard takes over.

**Redesigned and chosen by the designer, 30 December 2026: Cards.** One page with no Now or Trends switch: at most three figures, one cover chart, one to-do list. It was picked from four versions tried with the same data, and kept after a fifth.

| Version | What it was | Why not |
|---|---|---|
| Current | Four figures, five parts and a table of [sites] | Too much at once |
| Brief | One sentence and one list | Not chosen |
| Days | The 14 days as the way in, one day open at a time | Not chosen |
| Trends | The figures as tabs joined to one chart, so pressing a figure shows its trend below. Tried after Cards, from a picture | Cards read better |
| **Cards** | Three figures, cover beside to do | **Chosen** |

It was then tried with the worst real data (section 9), and corrected.

## 1. People

Lines marked **E** are evidence, with the source. Lines marked **A** are assumptions, to check with pilots.

**Aoife Byrne, [manager] at Docklands Main Gate.**
- Goal: "What do I have to sort out before I go home?" (A)
- Situation: opens it first thing and between calls. Sees her own [sites] only (E: PRD 3).
- Worry: a night with nobody on it that she hears about from the [client] (A).

**Niamh Kelly, owner.**
- Goal: know which of her [sites] is in trouble without opening each one. Once a month, know whether they're delivering what was sold (E: PRD 12.3 names both; A: how often).

## 2. What the page has to answer, in this order

1. **Are we all right?** Up to three figures, each with one line that explains it.
2. **What do I do first?** One list: duties to fill, soonest first, then what waits for an answer.
3. **Where are the next 14 days weak?** One chart, by day or by [site].

## 3. The page

**Header, one row:** the menu's fold button, "Dashboard" and today's date.

**Figures, three at most.** Who's looking decides which:

| Who | Figures |
|---|---|
| Owner or admin, with [contracts] | Cover for the next 14 days, hours delivered, attendance |
| Owner or admin, no [contracts] | Cover, attendance, covered by others |
| [Manager], or a [company] before its first full month | Cover today, cover for 14 days, [shifts] to fill |
| Nobody has set how many people are needed | [Shifts] to fill, then the months there are |

A month's figure has a small line of up to six months, with the target dashed. With no target it says how the month compares with the one before.

**Cover.** A column a day: filled, empty, not scheduled yet. Behind the columns is a grid of small dots, not lines, with a row level with each figure up the side (decision 118). The switch shows the same 14 days by [site], a square a day, and a square opens to the times and [positions] of that day. With one [site] there's no switch: the chart has a line for each time and [position], because one line for one [site] says too little.

**To do.** The first [shift] has the page's only filled button. Two more follow, then a row that opens the rest. They scroll inside the same height, and the waiting work stays in view under them. Then one row per kind of waiting work, with its count and how old it is. A kind with nothing in it isn't shown. Pointing at a [shift] outlines its day in the [site] view.

**On a phone:** figures, to do, then cover. The [site] view scrolls sideways with the names staying in place.

**Not on this page, and needed by PRD 12.3:** the table that compares [sites] and the six-month charts, which belong in Reports, and "covered by others" for a [company] with [contracts]. The PRD has to change, or these need a place before Release 4 closes.

## 4. Rules

| Rule | From |
|---|---|
| Day status: Covered, Short (1 person short), Critical (2 or more), Not measured (no requirement), Not scheduled yet (after the last published day) | PRD 12.1, COV-02 |
| Drafts and open [shifts] never count as cover | PRD 12.1 |
| One gap list feeds the figures, the list and the 14 days, so they can't disagree | This spec |
| A [shift] that has started can still be filled. One that has ended leaves the list | This spec |
| A month counts only the [sites] that were there, so one that joins late doesn't pull earlier months down | This spec |
| A name takes one line in a row, so every row is the same height. Cut names are whole in a tooltip and for a screen reader. On a phone or a touch screen, which has no tooltip, they go to a second line | The designer's rule on row height |
| Every [shift] to fill says how far cover finding is: nobody asked, how many people were asked, or cover not found | This spec, after the audit of 30 December 2026 |
| A row that opens a page is a link, so it can be opened in a new tab. Offline, every row in To do is off and says why | The same audit |
| An [open shift] and the gap it leaves are one row, not two | This spec, question 1 |
| "Cover not found" shows when nobody accepted by the escalation time, 2 hours before the start unless the [company] changes it | PRD 14, CVR |
| A [schedule] is due when it's published for fewer days ahead than the [site]'s notice rule, 14 days in the presets | PRD 13 |
| Targets come from settings. With no target, there is no line and no "off target" | PRD 12.3 |
| Trends use full months only, so half of December never looks like a fall | This spec |
| A [manager] sees their own [sites], and never the [company]'s monthly figures | The page map; question 4 |

## 5. States

| State | What shows |
|---|---|
| Loading | Nothing for 300 ms, then grey bars in the shape of the page, each part as high as the real one with a usual day’s work, so nothing moves when it loads. The header stays |
| Loaded | As above |
| Nothing to do | The list says so. The figures and the chart stay |
| One thing to do | That row, then "Nothing else needs you." |
| One [site] | Cover by time, no switch |
| Many [sites] | Eight, then a button for the rest, which scroll inside the card |
| Many [shifts] to fill | Three, then the rest inside the same height. Past 50, the last row opens the [schedule] |
| No numbers set at any [site] | The chart gives way to one message with the way to set them, and the cover figure isn't shown |
| No targets set (how every [company] starts) | The month is compared with the one before |
| Before or in the first full month | Today's figures; one month shows without a line |
| Didn't load | One message, with Try again |
| Didn't update | A warning above the page with the time of what's shown |
| Offline | The last copy. Buttons that need the server say why they can't be used. Without a copy, one message |
| New [company], Release 4 and 5 | One message, "Add your first [site]" |
| New [company], Release 6 | The setup checklist: [r1-onboarding.md](r1-onboarding.md) section 5 |
| [Worker] | Dashboard isn't in their menu |

## 6. Why it works this way

- **Hick's Law, Visual Hierarchy:** one filled button on the page, on the gap that starts soonest. The page answers "what first" without the person comparing rows.
- **Recognition over recall:** each row says when, who and where, so nothing has to be looked up before acting.
- **Cognitive Load:** three figures and two parts. Anything that repeated another part is gone.
- **Contrast:** covered days are pale and empty ones amber or red, so the eye goes to the holes.
- **Chunking:** work that piles up is one row per kind with a count. Gaps are one by one, because each needs its own answer.
- **Negativity Bias:** when nothing is short the page says so plainly. It isn't left looking broken or empty.
- **Ethics check:** no red count on the menu and no countdown. The page never ranks or scores a person.

## 7. Open questions

| # | For | Question | Proposed |
|---|---|---|---|
| 1 | Both founders | PRD 12.3 lists open [shifts] and coverage gaps as separate to-dos. An open [shift] is usually the same hole as its gap | One row for both |
| 2 | Both founders | "Site health" has no definition | No score, and nothing called site health on this page. Each [site] has its share of places filled |
| 3 | Both founders | "Attendance" has no definition | [Shifts] someone worked, as a share of those planned |
| 4 | Both founders | Who sees the leadership view? The permission matrix doesn't say | Owners and admins |
| 5 | Both founders | A [site] with two [positions] each one person short at the same time: Short or Critical? PRD 12.1 counts the slice, and coverage is per [position] | Critical, because two people are missing |
| 6 | Both founders | A [site] with no notice rule: is its [schedule] ever due? Custom starts with every rule off | No |
| 7 | Both founders | Dashboard's place in the menu, beside Inbox and above "Planning" | As drawn |
| 8 | Both founders | A new [company] in Releases 4 and 5, before the checklist exists | "Add your first [site]", as [Schedule] has it |
| 9 | Both founders | What the starting targets are | None until someone sets them, and the page works without them. The prototype's 98%, 97% and 8% are samples |

## 8. Strings

Every string by key. `{L:shift}` is the [company]'s own label in its sentence form, at the start of a sentence. `{l:shift}` is the same label in lower case, inside a sentence (design-system.md section 20). English (UK), sentence case.

| Key | English | Where |
|---|---|---|
| `dash.title` | Dashboard | Page title, menu |
| `dash.today` | today | Inside a sentence |
| `dash.tomorrow` | tomorrow | Inside a sentence |
| `dash.Today` | Today | Start of a row |
| `dash.Tomorrow` | Tomorrow | Start of a row |
| `dash.fig.today` | Cover today | Figure |
| `dash.fig.todayOf` | {have} of {need} | The figure: people |
| `dash.fig.todayGood` | Everyone you need today | Under the figure |
| `dash.fig.todayShort` | {n, plural, one {# more person needed} other {# more people needed}} | Under the figure |
| `dash.fig.cover` | Cover, next 14 days | Figure |
| `dash.fig.coverShort` | {n} of {need} places are empty | Under the figure |
| `dash.fig.coverGood` | All {need} places are filled | Under the figure |
| `dash.fig.fill` | {L:shifts} to fill | Figure |
| `dash.fig.fillFirst` | First one starts {day} at {time} | Under the figure |
| `dash.fig.fillNone` | Nothing to fill | Under the figure |
| `dash.fig.month` | {measure}, {month} | A month's figure |
| `dash.fig.up` | Up from {value} in {month} | Under a month's figure |
| `dash.fig.down` | Down from {value} in {month} | Under a month's figure |
| `dash.fig.same` | Same as {month} | Under a month's figure |
| `dash.fig.first` | Your first full month | Under a month’s figure, with no month before it and no target |
| `dash.board.title` | Cover | Heading |
| `dash.board.name` | Show cover | Name of the switch |
| `dash.board.byDay` | By day | Switch |
| `dash.board.bySite` | By site | Switch. Fixed words: never a [company]'s own word (decision 136) |
| `dash.days.short` | {n, plural, one {1 of the next 14 days isn’t} other {# of the next 14 days aren’t}} fully covered. | Under the heading. The figure above says how many places |
| `dash.days.shortAll` | None of the next 14 days is fully covered. | Under the heading |
| `dash.days.good` | Nobody is missing on any day you’ve published. | Under the heading |
| `dash.days.none` | Nothing is published for the next 14 days. | Under the heading |
| `dash.days.filled` | Filled | Key |
| `dash.days.empty` | Empty | Key |
| `dash.days.off` | Not scheduled yet | Key |
| `dash.days.chart` | Places filled each day. {values} | The chart's spoken name |
| `dash.days.value` | {day}: {filled} filled, {empty} empty, {off} not scheduled yet | Inside it |
| `dash.cover.nextDay` | next day | Spoken after an end time on the next day |
| `dash.cover.people` | {n} people needed | Spoken, when it’s more than one. On screen: “2 ×” |
| `dash.cover.notFound` | Cover not found | PRD 14 |
| `dash.cover.finding` | {n, plural, one {# person asked} other {# people asked}} | |
| `dash.cover.idle` | Nobody asked | |
| `dash.todo.title` | To do | Heading |
| `dash.todo.fill` | Fill | The first row’s button. Short, because the row says what it fills |
| `dash.todo.more` | {n, plural, one {# more {l:shift}} other {# more {l:shifts}}} to fill | Opens the rest |
| `dash.todo.fewer` | Show fewer | Closes them, and the list of [sites] |
| `dash.todo.rest` | {n} more in the {l:schedule} | After 50 |
| `dash.todo.only` | Nothing else needs you. | Under a single row |
| `dash.todo.none` | Nothing to do |  |
| `dash.todo.noneText` | New requests and empty {l:shifts} show here. |  |
| `dash.map.one` | Cover by time | Heading, with one [site] |
| `dash.map.sub` | Press a day to see who is needed. | Under the heading |
| `dash.map.name` | Cover for the next 14 days, by {l:site} | Name of the grid |
| `dash.map.nameOne` | Cover for the next 14 days, by time and position | Name of the grid, one [site] |
| `dash.map.time` | Time and position | Column, one [site] |
| `dash.map.filled` | Filled | Column |
| `dash.map.covered` | Covered | PRD 12.1 |
| `dash.map.short` | 1 place empty | PRD 12.1, Short |
| `dash.map.critical` | 2 or more empty | PRD 12.1, Critical |
| `dash.map.empty` | {n, plural, one {# place empty} other {# places empty}} | A day's spoken name |
| `dash.map.unmeasured` | Not measured | PRD 12.1 |
| `dash.map.unscheduled` | Not scheduled yet | PRD 12.1 |
| `dash.map.nobody` | Nobody needed | A time that doesn't run that day |
| `dash.map.cell` | {site}, {day}, {state} | A day's spoken name |
| `dash.map.from` | {site}, from {day}, {state} | The merged days' spoken name |
| `dash.map.have` | {have} of {need} | In a day's details |
| `dash.map.whyUnmeasured` | Nobody has set how many people this {l:site} needs. | In a day's details |
| `dash.map.whyUnscheduled` | Published to {day}. | In a day's details |
| `dash.map.set` | Set people needed | SET-05 |
| `dash.map.open` | Open {l:schedule} | In a day's details |
| `dash.map.more` | Show all {n} {l:sites} | |
| `dash.map.noneTitle` | Set how many people each {l:site} needs | No numbers at any [site] |
| `dash.map.noneText` | Then you see which days are short before they happen. | |
| `dash.wait.requests` | {n, plural, one {# request} other {# requests}} to answer |  |
| `dash.wait.requestsSub` | {n, plural, one {Sent} other {Oldest sent}} {day} | The year too, when it isn’t this one |
| `dash.wait.clock` | {n, plural, one {# {l:shift}} other {# {l:shifts}}} with no {l:clockOut} |  |
| `dash.wait.clockSub` | {n, plural, one {From} other {Oldest is}} {day} |  |
| `dash.wait.breaches` | {n, plural, one {# rule breach} other {# rule breaches}} to check |  |
| `dash.wait.publish` | {n, plural, one {# {l:schedule}} other {# {l:schedules}}} to publish |  |
| `dash.wait.publishSub` | Published to {day}, {site} | The soonest. The day comes first, so a long name never hides it |
| `dash.trend.hours` | Hours delivered | Measure |
| `dash.trend.attendance` | Attendance | Measure |
| `dash.trend.others` | Covered by others | Measure |
| `dash.trend.least` | {n} or more | A target, at least |
| `dash.trend.most` | {n} or less | A target, at most |
| `dash.trend.target` | Target {goal} | Under a month’s figure |
| `dash.trend.chart` | {measure} by month: {values}. | A chart’s spoken name |
| `dash.new.title` | Add your first {l:site} | New [company] |
| `dash.new.text` | Every {l:shift} happens at a {l:site}, so that comes first. | |
| `dash.new.do` | Add {l:site} | |
| `dash.loaded` | {n, plural, one {# {l:shift}} other {# {l:shifts}}} to fill in 14 days. {w} waiting for you. | Announced |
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

In the browser (1,293 checks on the prototype, in Chromium, and all pass): the figures, the chart, the list and each day's details agree, read from the screen; every state in section 5; keyboard and spoken names; eleven widths from 320 to 2560; axe on every state.

The top bar has the worst real data beside the demo data, and it stays as a test: 30-letter labels, two-letter and very long names, an Arabic [site], an event that needs 240 people, 1,286 requests, one [site] with one request, and 500 [sites] (PRD NFR-PERF-08).

**Found on the way:** labels stop at 30 characters (PRD 5.2). No longest length was found for a [company], [site], [client] or [position] name. The form and the database need the same limit.

## 10. What it was drawn from

Mobbin research, 23 December 2026, web. Each is a reference for a principle, not a layout.

- [Deel](https://mobbin.com/screens/6bd4989c-7a50-413e-be7e-e955b2394a29): each kind of waiting work once, with its count and a way in.
- [Remote](https://mobbin.com/screens/6ceeceaf-4579-484c-9885-3c4f71a83a0e): things to do carry their date, so the order explains itself.
- [Rox](https://mobbin.com/screens/62b4d10c-498e-49eb-bf78-3b944290f407): a finished list says it's finished.
- [Profound](https://mobbin.com/screens/58b40c44-7fe9-4085-9340-aa12d196c8a1): a table of days read by its breaks, not cell by cell.
- [Vanta](https://mobbin.com/screens/eb1d71b4-2b3c-4a83-8435-bdc0e7cbb9e2): a measure next to its target.
