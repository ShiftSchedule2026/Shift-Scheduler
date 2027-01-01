# Release 1 schedule grid: flow spec

21 December 2026, from the product designer. **SCH-01** (week and month grid), **SCH-02** (group and filter by position) and **SCH-14** (hours totals), Release 1, epic 1.6, size L, Lane A. PRD 3, PRD 6, PRD 18.3 (NFR-PERF-01), PRD 18.5, PRD 18.6, PRD 18.7, PRD 22 (design quality bar).

**Status.** First version. On 23 December the designer chose a header in one row (section 3). On 21 December 2026 the designer agreed the recommended answers to questions 1, 2, 7 and 8. Both founders answered questions 1 to 6, 9 and 10 in December 2026, as recommended but for question 10: **the time zone always shows beside the dates**, and the pictures and the prototype show it. The parts of the grid follow [components.md](../components.md) sections 16 to 20 and 36. Five parts of the header have no spec there yet, so they are **proposals** here: the site switcher, the period navigator, the dates with their calendar, the position filter and the options (section 3). Section 8 lists the questions, each with the answer the prototype shows.

**Changed 28 December 2026, from the designer's review.** A calmer week: taller rows, lines across only, drafts hollow instead of dashed (section 4). Places nobody holds are one count for each day, no longer a stack of [shifts] that pushed everyone else down. A foot that never scrolls away holds the totals for each day and what the fills mean (section 6). The cost: ten people show at 1440 by 900 where 14 did.

**Prototype:** the designer has a clickable version of every state here, as one HTML file.

![The week, by Officer](r1-schedule-grid-week.png)

![The month](r1-schedule-grid-month.png)

**Not here, because other features own it.** Adding or editing a [shift] (SCH-03, 04), draft and publish (SCH-05, 06), copying a week (SCH-07), dragging and the action list (SCH-08, 09), selecting several (SCH-11), undo (SCH-12), the coverage strip (SCH-13, Release 4) and exports (SCH-17). The buttons and states they need have their place on the screen, so the layout holds when they arrive. In the prototype they answer with a note and do nothing.

## 1. People

Lines marked **E** are evidence, with the source. Lines marked **A** are assumptions, to check with pilots.

**Aoife Byrne, [manager] at Docklands Main Gate.**
- Goal: "See whether next week is covered, and by whom." (A: words to check)
- Situation: at a computer, many times a day, often while on the phone to someone (A). Builds the [schedule] for her own [sites] only (E: PRD 3).
- Worries: a night with nobody on it, someone on too many hours, someone whose licence has run out (E: PRD 5.6, PRD 13).
- Success: knows within a few seconds where the gaps are (A).

**Niamh Kelly, owner.**
- Goal: the same for any [site], and a look across the month before a busy period (A).
- Situation: moves between [sites] and between weeks. Has to know which [site] and which week she is looking at, without thinking (A).

**Grace Adeyemi, [manager] at Meadowbrook House, a care home.**
- Same screen, other words: Shift, Staff member, Vacant shift, Unit. Days, lates and nights every day of the week (E: PRD Appendix B; A: the pattern).

## 2. What the screen has to answer, in this order

1. **Which [site], which week?** The [site]'s name is the page title. The dates sit beside it.
2. **Where are the gaps?** The [Open shifts] row is first and stays in view while the list scrolls.
3. **Who is working when?** Names stay on the left, days on top. A filled [shift] is published, a hollow one is a draft, a grey one is locked, and the key at the foot says so. The dot and the name say the [position].
4. **What is wrong?** Red and amber are used for nothing else. An icon and a word on the [shift], and an icon on the name.
5. **Who has too much, who has too little?** Hours under each name. **Is each day covered?** People and hours for each day at the foot.

Everything else gives way to these. Nothing on the screen moves when the week changes: arrows, dates, headers and names keep their places, so two weeks can be compared by eye.

## 3. The page

```
[ [=] Site name v   < >  14-20 Dec v  GMT  (Today)  (● Door Supervisor x) [options] Publish 6 ]  56
[ Officers | Mon 14 | Tue 15 | Wed 16 | Thu 17 | Fri 18 | Sat 19 | Sun 20 ]   40, sticks
[ Open shifts row: "2 to fill" for each day                               ]   60, sticks
[ One row for each worker                                                 ]   60, scrolls
[ People on shift | 7 of 7 | 8 of 9 | ...                                 ]   36, fixed
[ Scheduled hours | 59 h 30 min | ...                                     ]   36, fixed
  Published  Draft  Locked                                                    the key, fixed
```

The page is `compact` (design-system.md section 13). It fills the window and only the grid scrolls, both ways, inside its own frame. At 1440 by 900, ten [workers] show with the [Open shifts] row and the foot.

| Part | What it is | Built from |
|---|---|---|
| **Site switcher** (proposal) | The page title is a button with icon `keyboard_arrow_down`. It opens a list of the [sites] the person can open, under their [client]'s name when the client layer is on, with a check on the current one. Someone with one [site] sees plain text and no arrow. More than 10 [sites] add a search field at the top | Select's list (section 6), the page title's type (App shell, section 36) |
| **Period navigator** (proposal) | Previous and next, then the dates, then Today. The arrows come before the dates, so they never move under the pointer when "14-20 Dec" becomes "28 Dec - 3 Jan". Today shows only when today isn't on screen, and comes last, so nothing moves when it appears | Icon buttons, quiet; Button, secondary |
| **Dates** (proposal) | The dates are a button. It opens a small calendar where each week is one press, because the page never shows part of a week. In the month view it shows the 12 months of a year. Its foot has the time zone and Today. Arrow keys move by week or month, and Escape closes | Popover (section 38) |
| **Time zone** | Always beside the dates, as the abbreviation: "GMT", or "IST, then GMT" when the clocks change in the period. The full "Times in GMT" is in the calendar and in the dates' tooltip (question 10) | `type-body-sm-regular`, `color-text-secondary` |
| **Position filter** (proposal) | Chosen in the options. While it is on, it also stands outside them, with the dot, the name and a cross that clears it: a filter nobody notices looks like missing [shifts] | Button, secondary, with the selected outline |
| **Options** (proposal) | One icon button, `tune`, named "Options" in its tooltip. Its menu holds View (Week, Month), Rows (By [worker], By [position]), [Positions] (all, or one) and Copy last week (SCH-07). Ticks show what is on. Choosing closes it. The month has no Rows and no Copy last week, because it has no rows of people and a month isn't copied | Icon button, bordered (section 2); Menu (section 31) |
| **Publish** | Its place only. It counts every unpublished change at the [site] in the period shown, filter or not, because a week is published whole | SCH-05 |

**Why one row** (the designer, 23 December: two rows were too crowded). What people do many times an hour stays out: the [site], the dates, Publish. What they set once in a while is one press away. The grid gains the 48 px of the old toolbar. They chose this from five drawn versions, with the options as an icon alone. The others, and what each would cost: a sentence whose words are the controls (hard to translate, with words a company can rename), the controls in the grid's corner cell (the month has no corner), the weeks themselves in a row (slow for a week far away), and a bar floating at the bottom (it covers the last rows, and ran off the page at 768).

**Cost.** Week, Month, Rows and [Positions] now take two presses where they took one, and an icon alone is slower to find than a word. The tooltip names it. Watch both in the first test with a [manager].

**Which period opens.** The week with today. The view, the rows and the [site] are remembered for the person. The filter isn't: it ends when they leave the page. Week to Month opens the month that holds most of the week. Month to Week opens the week last looked at if the month has it, then the week with today, then the month's first week.

**No motion between weeks.** People move between weeks many times an hour, so the change is instant, from the pointer and the keyboard alike. Lists, menus and popovers move as the design system says.

## 4. Week

**[Open shifts] row.** Always first, in a quiet band of its own, and always one line high. Each day that has places nobody holds shows one count, "2 to fill", with a dot for each [position] in it. Pressing it opens that day's list: the time and [position] of each, with ×2 when one has several places, and Add [shift]. Pressing one opens it (SCH-03). A day with none is an empty cell, with a plus under the pointer. Under the title, all of them added up: "7 to fill". A [shift] with three places and one person on it shows on that person's row, and counts 2 here (SCHEMA.md: open places are the headcount less the people on it).

**Why a count and not the [shifts]** (the user, 28 December: "right now it just pushed down the other shifts"). A day with five places to fill made the row five [shifts] tall, and every name moved down with it. The count keeps the row one height in every week. The cost: times are one press away. The dots say which [positions], which is what decides who could take one.

**Rows by [worker].** Everyone who belongs to the [site], by name, with or without [shifts], so the people who are free can be seen too. The row holds all their [shifts] here.

**Rows by [position].** A heading for each [position] used at the [site], with the number of people under it. Under it, everyone who holds it, and anyone working it that week without holding it (allowed by an override, SET-08), with only their [shifts] in it. Without the second group a [shift] would be in the day's hours and nowhere on the screen. Someone who holds two is under both (components.md section 17). A heading opens and closes its group.

**Filter by [position].** The rows are the people who hold it or work it that week, as above. The grid, the [Open shifts] row and the hours for each day count only its [shifts]. The hours under a name don't change: they are the person's week.

**What sticks.** The days on top and the names at the side. The [Open shifts] row sticks under the days, because later an open [shift] is dragged from it to a name further down (SCH-08). It is one line high whatever the week, so it always fits. Only on a very short window, where it would be more than a third of the grid, does it let go. The foot doesn't scroll at all, and goes sideways with the days. A [position] heading sticks under whatever is above it. components.md section 20 has this rule.

**Cells.** An empty cell shows a plus under the pointer. Cells before today don't: nothing can be added to a day that has passed. A cell with two [shifts] stacks them in time order and the row grows. An empty cell whose person is working at another [site], or in a [position] the filter or the group hides, says so in grey words with no fill or outline, and has no plus (question 2).

**Lines run across only.** [Shifts] already stand in columns, so lines between the days added weight and no information. The row under the pointer is tinted, to follow one person across the week.

**A [shift]** (Shift chip, section 16). Published is filled, a draft is hollow with a soft solid outline, and one that has started is grey. **No dashes** (this replaces decision 72's note on the dashed draft): a week being built is all drafts, and 49 dashed boxes were the loudest thing on the page. Today's locked [shifts] keep the lock. On a day that has passed the grey says it. A tooltip gives its full details after a short wait, or at once from the keyboard. Pressing it opens the [shift] (SCH-03).

## 5. Month

A calendar of the [site]: seven days across, a row for each week, every day a cell of at least 112 (components.md section 19). A day shows its date and up to three [shifts], then "8 more", which opens the whole day in a popover (decision 34).

- **The order in a day is what makes the month useful.** Places nobody holds come first, then [shifts] with a problem, then the rest by start time. With 9 or 10 [shifts] a day only three can show, so they are the three that need someone.
- Days outside the month are there, with their [shifts] and a quiet date, because weeks are published whole.
- The filter works as in the week. Rows don't apply.

## 6. Hours

| Figure | What it adds up | Shown as |
|---|---|---|
| Under a name | Every [shift] of that person in the week shown, published or not. Not the ones being removed | 37 h 30 min |
| Scheduled hours, at the foot | Every [shift] a person holds that starts that day, at this [site], after the filter. Not the places nobody holds, and not the ones being removed | 104 h |
| People on [shift], at the foot | Everyone with a [shift] that starts that day, each person once, out of the same plus the places to fill (PRD 6: "people on shift against people needed"). Red while there are places to fill, plain when there are none, quiet once the day has passed | 8 of 9 |

A [shift] past midnight counts whole on the day it starts. Lengths come from UTC, so a night when the clocks go back is 9 h, and its tooltip says why. No [shifts]: "No [shifts]" under a name, "0 h" at the foot. A day that needs nobody: a dash, read as "Nobody needed".

**The foot** (the user, 28 December: "let the schedule scroll but the footer should be fixed"). Two rows of totals, then the key: Published, Draft, Locked. Each row's name has a help button that says what it counts. The totals used to sit under the dates; there they made every day's heading two lines, and were out of reach of the last names. The month has the key alone.

**Hours aren't measured against a target yet.** Contracts arrive in Release 4, so Release 1 shows the hours alone, with no "of 22 h" (question 1, decision 76). The prototype can show "37 h 30 min of 40 h" to compare.

## 7. States

| State | What the person sees |
|---|---|
| Loading | The page header, the days, the names and the foot's own names stay. After 300 ms, skeleton [shifts] in about half the cells. After 10 seconds, "Still loading" |
| Refreshing | A week seen before opens at once, as it was, with the thin progress line under the days until the new copy is in. If it doesn't arrive, the old copy stays and a warning above the grid says so: "The [schedule] didn't update. This is how it was at 14:20.", with Try again |
| Nothing this week | Days and names stay. A small card over the grid: "No [shifts] this week", with Add [shift] and Copy last week. The cells round it still work |
| Nothing, in a week that has passed | The same card, "No [shifts] that week", with no buttons |
| Filter with no match | "No [shifts] match Control Room Operator", with Clear filter |
| Nobody at the [site] yet | "No [workers] at this [site] yet", with Add [worker] |
| Didn't load | The days stay, and the foot goes. "The [schedule] didn't load. Check your connection, then try again.", with Try again |
| Offline | The offline strip with the time of the copy. Reading works. No plus in the cells, and the buttons that change something say "You're offline". A week not opened before: "Can't open this page offline" |
| No access to the [site] | The Not found page. It never says the [site] exists (PRD 3) |
| Narrower than 1152 | The grid scrolls sideways, and the names stay |
| Narrower than 768 | The week as a list, day by day, in place of the grid (PRD D41, Release 1). Not designed yet. **It isn't only phones:** a 1440 laptop zoomed to 200% is 720 wide, so a [manager] who needs large text would get no [schedule] at all. WCAG 1.4.4 (level AA, NFR-A11Y-01) asks that 200% loses nothing, so Release 1 can't ship without this list |

**Keyboard.** One tab stop, and it remembers the last cell. Arrow keys move one cell, Home and End to the ends of the row, Control or Command with them to the first and last cell, Page Up and Page Down by the rows in view. Enter opens a [shift], or the list behind a count. In a cell with several [shifts], Enter goes in, Up and Down move between them and Escape comes out. A cell that takes focus is never under the headers. Space, Shift and F10 and dragging arrive with their own features.

**Screen reader.** The grid is named by the [site] and the period. A change of period is announced once it has loaded, with the total to fill. A [shift] reads the words on it, in their order, then what they leave out: "22:00–06:00 +1 Door Supervisor, next day, Published, Licence expired 13 Dec". components.md section 16 puts the [position] first, which breaks WCAG 2.5.3 (the spoken name has to hold the visible words, for people who work by voice). A cell with several reads whose and which day, then each [shift]. Colours are never read out.

## 8. Open questions

Each is drawn to the recommended answer, unless it says otherwise.

| # | Question | Who | Recommended | Why it matters |
|---|---|---|---|---|
| 1 | Release 1 has no contracts, and SCH-14 says "daily hours against contract". Hours alone, or against the hours a week in a person's profile (SET-12)? | **Agreed, December 2026: alone** (decision 76, PRD D38) | Hours alone in Release 1 | "Of 40 h" invites managers to fill people up to 40. A test control shows both |
| 2 | An empty cell can mislead. With a filter on, or by [position], someone's other [shift] that day is hidden. A [shift] at another [site] is never shown, though the save would be refused (PRD 6, edge cases) | **Agreed, December 2026: say so** (decision 75, PRD D40) | Say so quietly in the cell, and add the hours elsewhere under the name: "24 h + 8 h elsewhere". On in the prototype, with a test control | Otherwise a manager picks someone who looks free, and finds out on saving |
| 3 | May a [manager] know that someone works at a [site] they can't open? Question 2 needs it. The clash check reveals it anyway | **Agreed, December 2026** (PRD D40) | Yes: the times, and "another [site]", never its name | PRD 3 says a manager sees no data of another [site] |
| 4 | Do hours take off an unpaid break? The [shift] form has one (PRD 6). No document said what the totals do | **Agreed, December 2026** (PRD D38) | Yes, so hours here equal the hours paid. The sample [shifts] have no breaks | Changes every total, and the exports (NFR-INT-06) |
| 5 | Do places nobody holds count in the hours for a day? | **Agreed, December 2026** (PRD D38) | No. "7 to fill" and "8 of 9" already count them | Against a contract, counting them would hide a gap |
| 6 | The first day of the week followed each person's settings (PRD 18.7). Two managers with different settings would see different weeks, totals and publish periods for one [site] | **Agreed, December 2026** (PRD D39) | One setting for the company, for the [schedule] and totals | Two people would publish overlapping weeks |
| 7 | In the month a [shift] says its [position] but not who (components.md section 16). Is that enough? | **Settled by the designer, 21 Dec** (decision 74) | Yes on the calendar, where the job is to spot gaps. In the "8 more" list, add the name | One line of 120 px can't hold both |
| 8 | Where do places nobody holds go in the month, which has no [Open shifts] row? | **Settled by the designer, 21 Dec** (decision 74) | First in their day, with the number at the end | See section 5 |
| 9 | SCH-02 doesn't say where someone goes who works a [position] they don't hold, by an override (SET-08) | **Agreed, December 2026** (PRD 6) | Under that [position] too, for the weeks they work it, and in its filter | Otherwise the [shift] is in the day's hours and nowhere on the screen. The prototype did exactly that until its own checks caught it |
| 10 | The PRD asks for times "in the site's time zone with its abbreviation" (PRD 6, NFR-TIME-01). May the [schedule] keep the abbreviation in the calendar and the dates' tooltip, and show it on the page only when the clocks change? | **The founders, December 2026: no.** It always shows, beside the dates, at the cost of one more thing in the row (decision 90) | The designer had recommended yes | The header was redrawn to hold less, and one line of the PRD says more |

**Found on the way and corrected in the design system on 21 December** (components.md sections 16 to 20, decision 73): "Open Duties" in the Security examples, which PRD Appendix B calls "Uncovered duties"; a [shift]'s spoken name (WCAG 2.5.3); a [shift] drawn 43 px high instead of 40; rows cut short when the grid is shorter than its content; where the [Open shifts] row and the group headings stick; what shows when a refresh fails. **Not corrected:** "Licence" as a problem word doesn't fit care companies, where the same record is a registration or a certificate. It isn't one of the 15 labels a company can rename (PRD section 4), so it needs both founders. **The user's answer, 28 December 2026:** make it a sixteenth label, set by the industry: Licence in security, Registration in care. That changes PRD section 4 and Appendix B, so the PRD has to change before it's built.

## 9. Requirement coverage

| Requirement | Where |
|---|---|
| SCH-01 week and month for each [site] | Sections 3 to 5 |
| SCH-01 [Open shifts] row | Section 4, as a count for each day; section 5 for the month |
| SCH-01 times in the [site]'s time zone, with its abbreviation | Section 3, Time zone |
| SCH-02 group by [worker] or [position] | Section 4 |
| SCH-02 filter by [position] | Sections 3 and 4 |
| SCH-02 [shifts] show the [position]'s colour and name | Shift chip; NFR-A11Y-03 |
| SCH-14 weekly hours per [worker] | Section 6 |
| SCH-14 daily hours against contract | Section 6, at the foot. Hours only: question 1 |
| PRD 6, people on shift against people needed | Section 6, at the foot |
| PRD 6, a [shift] crossing midnight belongs to its start date | Section 6 |
| PRD 6, 7 or 9 hours across a clock change | Section 6 |
| PRD 3, another [site] is Not found | Section 7 |
| NFR-PERF-01, 200 [workers] in 2 seconds | Engineering. The prototype draws 200 to check reading and scrolling, not speed |
| PRD 18.7, time format and first day of the week | Test controls; question 6 |

## 10. Strings

Every string by key. `{L:shift}` and the like are the company's own labels, in the lower-case form inside a sentence and the sentence form at its start (design-system.md section 20). English (UK), sentence case.

### Header

| Key | English | Where |
|---|---|---|
| `sched.site.change` | {site}, change {L:site} | Name of the site button |
| `sched.site.list` | {L:sites} | Name of the list |
| `sched.zone.one` | Times in {zone} | Calendar, and the dates’ tooltip |
| `sched.zone.two` | Times in {before}, then {after} | The same, when the clocks change |
| `sched.zone.short` | {zone} | Beside the dates, always |
| `sched.zone.shortTwo` | {before}, then {after} | Beside the dates, when the clocks change |
| `sched.period.prevWeek` | Previous week | Icon button |
| `sched.period.nextWeek` | Next week | Icon button |
| `sched.period.prevMonth` | Previous month | Icon button |
| `sched.period.nextMonth` | Next month | Icon button |
| `sched.period.prevYear` | Previous year | Calendar, months |
| `sched.period.nextYear` | Next year | Calendar, months |
| `sched.period.choose` | {period}, choose dates | Name of the dates button |
| `sched.period.name` | Choose dates | Name of the calendar |
| `sched.period.thisWeek` | {period}, this week | Name of a week in the calendar |
| `sched.period.today` | Today | Button |
| `sched.period.todayShown` | Today is on screen | Why Today can't be used |
| `sched.options` | Options | Name and tooltip of the icon button, name of its menu |
| `sched.view.name` | View | Heading in the options |
| `sched.view.week` | Week | |
| `sched.view.month` | Month | |
| `sched.rows.worker` | By {L:worker} | Rows |
| `sched.rows.position` | By {L:position} | Rows |
| `sched.rows.name` | Rows | Heading in the options |
| `sched.filter.all` | All {L:positions} | Position filter |
| `sched.filter.name` | {L:positions} | Heading in the options |
| `sched.filter.on` | Showing {position} | Announced |
| `sched.filter.clear` | Clear filter | Clear button, empty state |
| `sched.copyLastWeek` | Copy last week | SCH-07 |
| `sched.publish` | Publish {n} {n, plural, one {{L:shift}} other {{L:shifts}}} | SCH-05 |
| `sched.publishNone` | Everything here is published | Why Publish can't be used |
| `sched.copyPast` | This week has passed | Why Copy last week can't be used |
| `sched.offlineReason` | You’re offline | Why a button can't be used |

### Grid

| Key | English | Where |
|---|---|---|
| `sched.grid.week` | {site}, {from} to {to} | Name of the grid |
| `sched.grid.month` | {site}, {month} | Same |
| `sched.open.toFill` | {n} to fill | Under the row's title |
| `sched.open.none` | None to fill | Same, when every place is held |
| `sched.row.none` | No {L:shifts} | Under a name |
| `sched.row.of` | {hours} of {target} | Question 1, second answer |
| `sched.row.elsewhere` | {hours} + {other} elsewhere | Under a name, question 2 |
| `sched.row.elsewhereFull` | {hours} here, {other} at another {L:site} | Its tooltip and spoken name |
| `sched.group.people` | {n, plural, one {# {L:worker}} other {# {L:workers}}} | Spoken with a group's name |
| `sched.day.today` | today | Spoken with a day |
| `sched.foot.name` | Totals for each day | Name of the table at the foot of the week, spoken |
| `sched.foot.day` | Day | Its first heading, spoken |
| `sched.foot.people` | People on {L:shift} | First row at the foot |
| `sched.foot.peopleHelp` | Everyone working that day, out of how many you need. Red means there are still places to fill. | Its tooltip |
| `sched.foot.of` | {n} of {needed} | Under a day |
| `sched.foot.nobody` | Nobody needed | A day with nothing on it, spoken for the dash |
| `sched.foot.hours` | Scheduled hours | Second row at the foot |
| `sched.foot.hoursHelp` | What everyone works that day, without unpaid breaks. Places still to fill aren’t counted. | Its tooltip |
| `sched.foot.key` | What the fills mean | Name of the key, spoken |
| `sched.foot.about` | About {figure} | Name of the help button beside a row at the foot |
| `sched.cell.empty` | {who}, {day}, no {L:shifts} | Empty cell |
| `sched.cell.several` | {who}, {day}, {n} {L:shifts} | Cell with more than one |
| `sched.cell.more` | {n} more | Month |
| `sched.cell.moreName` | {n} more {L:shifts}, {day} | Its spoken name |
| `sched.cell.elsewhere` | Another {L:site} | Question 2, second line |
| `sched.cell.elsewhereFull` | {who} works at another {L:site}, {time} | Its tooltip |
| `sched.cell.otherPosition` | {who} works as {position}, {time} | Its tooltip, another [position] |

### A [shift]

| Key | English | Where |
|---|---|---|
| `sched.shift.nextDay` | next day | After an end time on a later date |
| `sched.shift.until` | to {end} | Spoken end time in the month, where only the start is shown |
| `sched.shift.published` | Published | State |
| `sched.shift.draft` | Draft | State |
| `sched.shift.changed` | Changed, not published | State |
| `sched.shift.removed` | Removed, not published | State |
| `sched.shift.locked` | Started, so it’s locked | State, today |
| `sched.shift.past` | Locked | State, a day that has passed |
| `sched.shift.notes` | Has notes | |
| `sched.shift.licence` | Licence | Problem, short |
| `sched.shift.licenceWide` | Licence expired | Problem, from 148 px of width |
| `sched.shift.licenceFull` | Licence expired {date} | Problem, full |
| `sched.shift.override` | Override | Problem, short |
| `sched.shift.overrideWide` | Outside {L:position} | Problem, from 148 px of width |
| `sched.shift.overrideFull` | Outside {L:position} | Problem, full |
| `sched.shift.clocksBack` | Clocks go back, so this is {hours} | Tooltip |
| `sched.shift.clocksForward` | Clocks go forward, so this is {hours} | Tooltip |

### States

| Key | English | Where |
|---|---|---|
| `sched.empty.title` | No {L:shifts} this week | |
| `sched.empty.titlePast` | No {L:shifts} that week | A week that has passed |
| `sched.empty.titleMonth` | No {L:shifts} this month | |
| `sched.empty.text` | Add the first one, or start from last week’s. | |
| `sched.empty.add` | Add {L:shift} | SCH-03 |
| `sched.noMatch.title` | No {L:shifts} match {position} | |
| `sched.noMatch.text` | Try another {L:position}, or clear the filter. | |
| `sched.noPeople.title` | No {L:workers} at this {L:site} yet | |
| `sched.noPeople.text` | Add people to this {L:site}, then build their {L:schedule} here. | |
| `sched.noPeople.add` | Add {L:worker} | SET-10 |
| `sched.failed.title` | The {L:schedule} didn’t load | |
| `sched.failed.text` | Check your connection, then try again. | |
| `sched.failed.again` | Try again | |
| `sched.stale` | The {L:schedule} didn’t update. This is how it was at {time}. | A refresh that failed |
| `sched.stillLoading` | Still loading | After 10 seconds |
| `sched.offline.strip` | You’re offline. Showing this page as it was at {time}. | Offline strip |
| `sched.offline.back` | You’re back online. | Offline strip |
| `sched.offline.title` | Can’t open this page offline | A week not opened before |
| `sched.offline.text` | It hasn’t been opened on this device yet. It loads once you’re back online. | |
| `sched.notFound.title` | This page isn’t available | |
| `sched.notFound.text` | It may have been deleted, the link may be wrong, or it may be outside your access. Check the link with whoever sent it. | |
| `sched.notFound.go` | Go to {L:sites} | |
| `sched.loaded` | {period}. {fill} | Announced when a period has loaded |

## 11. Checks

**In the browser** (444 checks on the prototype, in Chromium, and all pass): the totals equal the [shifts] they add up; a night past midnight sits on its start day; the nights the clocks change are 7 and 9 hours; the open row, nine people and the foot at 1440 by 900; the foot in step with the days, down and sideways; the keyboard table; every state above; both companies' labels, and a label with HTML shown as text; 12 and 24-hour time; Monday and Sunday; no sideways scroll outside the grid from 768; axe on every state.

**With people** (a [manager] in security and one in care, 20 minutes each): "Which nights next week have nobody on the door?", "Who could take one?", "What's wrong with Saturday?", "Is anyone over their hours?". Watch for a filter left on by mistake, and whether anyone reads a hollow [shift] as "not published" without looking at the key, and whether they find the times behind "2 to fill".
