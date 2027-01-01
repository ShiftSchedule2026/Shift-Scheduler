# Release 1 creating a [shift] and publishing: flow spec

23 December 2026, from the product designer. **Parts A and B of four.** Part A: the form (**SCH-03**, **SCH-04**), usual times (**SET-15**), drafts, publish and discard (**SCH-05**, **SCH-06**), two people editing one [shift] (**SCH-15**) and the lock at the start (**SCH-16**). Release 1, epics 1.7 and 1.8. PRD 5.6, 6, 18.5 and 22.

**Changed 28 December 2026, from the designer's review.** The form now lies over the [schedule], which is dimmed and can't be used until the form closes. [Workers] are chosen from a list with a filter by department and Select all. Places to fill open from the day's count (section 2). **The designer approved these.** Departments aren't in the PRD, so it has to change before they're built.

**Status.** First version, reviewed by the designer on 28 December. Four things here go past the PRD or fill a gap in it. The designer chose them on 23 December: section 9, questions 1 to 4.

**Prototype:** the designer has a clickable version of every state here, as one HTML file.

![A day's places to fill, the form for several people and days, choosing people by department, and the summary before publishing](r1-shift-and-publish-pages.png)

**Part B, 29 December 2026:** copying a week, moving, picking several and undo (SCH-07 to SCH-12), sections 12 to 17. Drawn to the recommended answers. Approved by the designer on 1 January 2027.

![Moving one, with the places that can take it in blue; three picked, with the dark bar; who can fill a place; and copying a week, with what won't copy](r1-shift-and-publish-moving.png)

**Still to draw:** C, the managers' week as a list on a phone (PRD D41). D, what the [worker] gets: the email, the inbox and their own [shifts].

## 1. Who and why

- **Aoife Byrne, [manager].** Builds next week for 14 people, about 70 [shifts], mostly the same three or four times (A: the pattern, to check with pilots). Wants to be done in one sitting.
- **Niamh Kelly, owner.** The same for any [site], and the first week of a new company. Release 1's gate is a new owner publishing a first week in under 30 minutes (E: scope and release plan).
- **Their worry:** sending out a week with a mistake in it, to everyone at once (A).

At 70 [shifts], 30 minutes is 25 seconds each, with nothing left for checking. So the design has two fast ways in, and one careful way out.

## 2. The three ways to add, and filling a gap

| Way | For | Steps |
|---|---|---|
| **Press an empty cell** | One person, one day, a usual time | A small list opens at the cell with the [site]'s usual times. One press adds a draft. Only times in a [position] the person holds are listed. A time they can't work is greyed, with the reason |
| **Other times**, in that list | The same person and day, at another time | Opens the form with the person and the day filled in. A [site] with no usual times goes straight here |
| **Add [shift]**, in the header | Several people, several days | The same form, empty. Pick the times once, then the people and the days |

**Filling a place nobody holds.** Pressing a day's "5 to fill" lists that day's places, by start time, with Add [shift] under them. Pressing one lists who can work it (section 15).

## 3. The form

One panel over the [schedule], at the right, 480 wide, in this order: usual times, [position], start, end, unpaid break, [workers], days, the list of what will be added, then notes.

- **Usual times come first** because one press fills four fields. Choosing one marks it. Changing a field unmarks it, and offers "Save as usual times".
- **Nobody chosen means nobody's on it yet**: the form asks how many places to fill (the PRD's Quantity). With people chosen, each person gets their own [shift] on each day, and there is no number to fill in (question 5).
- **Days are the week on screen.** Days that have passed can't be pressed. The arrows go to another week.
- **The week is dimmed behind it** (the designer, 28 December), so the form is the only thing to look at. It can't be scrolled, pressed or reached by key. Pressing the dimmed part closes the form, and asks first if something was typed. The cost: the week can't be checked while filling the form in, so the form brings what is needed from it: each person's hours that week, what they can't work and why, and the list of what will be added.
- **Everything is a draft.** Only owners, admins and [managers] see it until it's published.

**Checks before anything is saved.** With more than one [shift], or with something wrong, the form lists every [shift] it will add. What's wrong is first, in red, with what can be done about it in the row. Nothing is added until every row is right.

| Found | The words | In the row |
|---|---|---|
| Overlaps another [shift], at any [site] | Already works Thu 17 Dec, 08:00-16:00 at Westpoint Reception | Someone else, or take it out |
| The same, at a [site] this [manager] can't open | ... at another [site] (PRD D40) | The same |
| Doesn't hold the [position] | Doesn't hold Door Supervisor | Add this [position] to them, someone else, or take it out |
| Licence run out before the [shift] ends | Licence expired 13 Dec | Someone else, or take it out |
| The start has passed | 06:00 on Tue 15 Dec has passed | Take it out |
| The start or end doesn't exist that night | 01:30 doesn't exist on Sun 28 Mar. The clocks go forward | Take it out |

A time that happens twice when the clocks go back asks which one is meant, once, under the times.

**Choosing [workers]** (the designer, 28 December). One list, opened from the field, that stays open while people are ticked:

- **Who can work it comes first**, fewest hours that week first. Then the others, each with the reason. Choosing one of those is allowed, and it shows as something to fix.
- **A row of departments filters it**, All first. One line, however many there are: it scrolls sideways and fades where there is more. Someone with no department is under All alone. With no departments in the [company], there is no row.
- **Select all takes everyone in view who can work it**, never the ones with something to fix, and says how many. It's half ticked when some are chosen. Someone chosen under one department stays chosen under the next.
- **The foot of the list** says how many are chosen, with Clear and Done.
- More than 200 [shifts] at once are refused under Days, with the number, so one request can't lock the [schedule] for others.
- Where only one person fits, as on a [shift] that exists, there are no ticks and no Select all.

**Someone else** lists who can work it first, fewest hours that week first, then the others with the reason.

## 4. Changing one [shift]

Pressing a [shift] opens the same form for that one [shift].

| It is | What shows |
|---|---|
| A draft | The form. The menu has Delete draft |
| Published | The form. Saving makes a change that waits for the next publish. The menu has Remove |
| Changed, not published | The form, and what [workers] still see: "Officers see this until you publish: 21:00-06:00, Ana Kowalska". The menu adds Undo changes |
| Removed, not published | Its facts, and Put it back |
| Started | Its facts, with a lock and why. Nothing can be changed (SCH-16) |
| Changed by someone else while open | Saving is refused: who changed it and when, and Refresh (SCH-15) |

**Several places to fill.** Choosing a [worker] on one of these gives them one place, and the form says how many stay to fill. The rest keeps its place in the [open shifts] row (SCHEMA.md: open places are the headcount less the people on it).

Deleting and removing don't ask first. The message that confirms them has Undo.

**Where messages show.** On the key's line at the foot of the week, at the right, so a message covers no [shift] and no total (the designer, 28 December 2026). It is as wide as its words. With a form open it sits left of the form, and a long one may take a second line over the dimmed week.

## 5. Publishing

**Publish** in the header counts every unpublished change in the period shown, filter or not. It opens the summary in the panel. In the month it covers every week on screen, as the grid spec has it.

1. **What stops it.** [Shifts] that can't go out as they are: a licence that ran out since, a start that has passed. Each can be given to someone else, or the person taken off so it's left to fill. One whose start has passed can only be deleted, or put back to how it was. Publish waits until there are none (question 3).
2. **What changes.** Added, changed and removed, in day order. A changed [shift] says what it was. Pressing one opens it, and closing it comes back here.
3. **Who's told.** How many, by email and in their inbox, one message each however many [shifts] changed (NOT-03). Then two things nobody should find out later: people who haven't joined yet get no message, and nobody is told about [open shifts] in Release 1.

It's all or nothing. If it fails, nothing went out and nobody was told, and it says so. If someone else changed the [schedule] in the meantime, the list is updated first and has to be looked at again.

**Discard all** is in the same place, quieter, and asks first, because it can't be undone.

## 6. Usual times

A usual time is a [position], a start, an end and a break. The PRD calls it a [shift] template. This spec calls it "usual times", because people who have never used scheduling software know what that means (question 6). It belongs to one [site] or to all of them. Saved from the form, for this [site]. The list is opened with Change, beside the heading: remove one, or offer it at every [site]. A usual time in a [position] another [site] doesn't use never shows there.

## 7. States

| State | What the person sees |
|---|---|
| Form untouched, changed, wrong, saving, didn't save | As every form (sites and people spec, section 6) |
| Leaving with something typed | "Discard your changes?" in place of the buttons, for every way out |
| List at a cell: all possible, some greyed, all greyed | Section 2 |
| Nothing to publish | Publish is greyed. Its tooltip says why |
| Summary: clean, stopped, publishing, failed, list updated, published | Section 5 |
| Choosing [workers]: all, a department, none match, some or all ticked, over 200 | Section 3 |
| Offline | Adding, saving and publishing say "You're offline". A [shift] still opens |
| Narrower than 768 | Part C |

**Keyboard.** Enter on an empty cell opens the list at the cell, with the arrow keys and Enter to choose. After adding, the focus is on the new [shift], so the arrow keys carry on to the next cell. Tab goes round inside the panel, because the week behind can't be used. Escape closes the innermost thing open, a list and then the panel, and goes back to where it was opened. In the list of [workers], Tab goes from the search to the departments, Select all and Done; the arrow keys change department in the row and move in the list.

## 8. Strings

Every string by key. Words shared with other forms (`com.`) are in the [sites and people spec](r1-sites-and-people.md), section 8.

| Key | English | Where |
|---|---|---|
| `shf.addMany` | Add {n, plural, one {{L:shift}} other {# {L:shifts}}} | Button in the form |
| `shf.edit` | Edit {L:shift} | Title |
| `shf.start` | Start | Field |
| `shf.end` | End | Field |
| `shf.break` | Unpaid break | Field |
| `shf.min` | min | After the break |
| `shf.long` | That’s {len}. Check the end time. | Over 12 hours |
| `shf.nextDay` | ends the next day | After the length |
| `shf.none` | Nobody yet | Field with no one chosen, and in a list of people |
| `shf.whoHelp` | Leave this empty if nobody’s on it yet. | Tooltip |
| `shf.places` | Places to fill | Field, when nobody’s chosen |
| `shf.rest` | {n, plural, one {# place stays} other {# places stay}} to fill | Under {L:worker}, giving away one of several places |
| `shf.day` | Day | Field, one {L:shift} |
| `shf.days` | Days | Field |
| `shf.notes` | Notes | Field |
| `shf.notesHelp` | Whoever works this {L:shift} sees them. | Tooltip |
| `shf.list` | {n, plural, one {# {L:shift}} other {# {L:shifts}}} | Heading of the list |
| `shf.list.bad` | {n} to fix | Beside it |
| `shf.list.all` | Show all {n} | |
| `shf.list.out` | {n} taken out | |
| `shf.list.back` | Put back | |
| `shf.takeOutName` | Take out {who}, {day} | Its spoken name |
| `shf.other` | Someone else | |
| `shf.search` | Search {L:workers} | |
| `shf.allDepts` | All | First choice in the row of departments, over a list of people. The row’s spoken name is `ppl.dept.name` |
| `shf.selectAll` | Select all {n} | Tick box: the people who can work it and are showing |
| `shf.clear` | Clear | Under the list, when someone is chosen |
| `shf.can` | Can work it | Heading in a list of people |
| `shf.cannot` | Something to fix first | Heading in a list of people |
| `shf.hours` | {hours} that week | Under a name |
| `shf.hoursNone` | No {L:shifts} that week | Under a name |
| `shf.addPosition` | Add this {L:position} to {name} | Button |
| `shf.addedPosition` | {name} now holds {position} | Announced |
| `shf.bad.overlap` | Already works {when} | |
| `shf.bad.overlapAt` | Already works {when} at {site} | Another {L:site} this person can open |
| `shf.bad.overlapAway` | Already works {when} at another {L:site} | One they can’t open |
| `shf.bad.overlapList` | Overlaps another {L:shift} in this list | |
| `shf.bad.position` | Doesn’t hold {position} | |
| `shf.bad.licence` | Licence expired {date} | |
| `shf.bad.started` | {time} on {day} has passed | |
| `shf.bad.missing` | {time} doesn’t exist on {day}. The clocks go forward | |
| `shf.cant` | Can’t assign | Before a reason, in the form for one {L:shift} |
| `shf.twice` | {time} happens twice on {day}. Which one? | |
| `shf.twice.first` | The first, before the clocks go back | |
| `shf.twice.second` | The second, after they go back | |
| `shf.err.position` | Choose the {L:position} | |
| `shf.err.start` | Enter the start time, like 06:00 | |
| `shf.err.end` | Enter the end time, like 14:00 | |
| `shf.err.same` | Start and end can’t be the same | |
| `shf.err.break` | Enter minutes, like 30 | |
| `shf.err.breakLong` | The break is as long as the {L:shift} | |
| `shf.err.places` | Enter a number from 1 to 99 | |
| `shf.err.days` | Choose at least one day | |
| `shf.err.most` | Add up to {most} {L:shifts} at a time. This is {n}. | Under Days, when people times days is over the limit |
| `shf.err.twice` | Choose which one | |
| `shf.added` | {n, plural, one {{L:shift} added as a draft} other {# {L:shifts} added as drafts}} | |
| `shf.saved` | {L:shift} saved as a draft | |
| `shf.seen` | {L:workers} see this until you publish: | |
| `shf.locked` | This {L:shift} has started, so it can’t be changed | |
| `shf.gone` | This {L:shift} goes when you publish | |
| `shf.restore` | Put it back | |
| `shf.remove` | Remove {L:shift} | Menu, published |
| `shf.delete` | Delete draft | Menu |
| `shf.revert` | Undo changes | Menu |
| `shf.deleted` | Draft deleted | |
| `shf.removed` | {L:shift} goes when you publish | |
| `shf.reverted` | {L:shift} is back to how it was published | |
| `shf.undo` | Undo | |
| `shf.more` | More for this {L:shift} | Name of the menu button |
| `shf.conflict` | This {L:shift} changed since you opened it | |
| `shf.conflictText` | {name} changed it at {time}. Your changes weren’t saved. | |
| `shf.refresh` | Refresh | |
| `tpl.title` | Usual times | Heading, and title of the list |
| `tpl.other` | Other times | |
| `tpl.keep` | Save as usual times | |
| `tpl.kept` | Saved to usual times | |
| `tpl.change` | Change | |
| `tpl.changeName` | Change the usual times | Its spoken name |
| `tpl.all` | At every {L:site} | Tick box |
| `tpl.allName` | {what}, at every {L:site} | Its spoken name |
| `tpl.remove` | Remove {what} | Name of the bin button |
| `tpl.removed` | {what} removed | With Undo |
| `tpl.none` | No usual times yet. Save them from the form as you add {L:shifts}. | |
| `pub.title` | Publish {period} | |
| `pub.fix` | {n, plural, one {# {L:shift} to fix first} other {# {L:shifts} to fix first}} | Heading, and why Publish can’t be used |
| `pub.takeOff` | Take {name} off | |
| `pub.tookOff` | {name} is off it. It’s left to fill. | |
| `pub.gave` | {name} has it now | |
| `pub.added` | {n} added | Heading |
| `pub.changed` | {n} changed | Heading |
| `pub.removed` | {n} removed | Heading |
| `pub.was` | Was {what} | |
| `pub.told` | Who’s told | Heading |
| `pub.toldN` | {n, plural, one {# {L:worker} gets one message, by email and in their inbox.} other {# {L:workers} get one message each, by email and in their inbox.}} | |
| `pub.toldNone` | Nobody. No one’s own {L:shifts} change. | |
| `pub.toldNames` | Show names | |
| `pub.notIn` | {names} {n, plural, one {hasn’t} other {haven’t}} joined yet, so there’s no message. They see their {L:shifts} when they join. | |
| `pub.open` | Nobody is told about {L:openShifts}. | |
| `pub.doing` | Publishing… | |
| `pub.done` | {n, plural, one {{L:shift} published} other {# {L:shifts} published}}. {told, plural, one {# {L:worker} told.} other {# {L:workers} told.}} | |
| `pub.failed` | Nothing was published | |
| `pub.failedText` | Nobody was told, and your changes are still drafts. Check your connection, then try again. | |
| `pub.moved` | The {L:schedule} changed while this was open | |
| `pub.movedText` | The list is up to date now. Check it, then publish. | |
| `pub.discard` | Discard all | |
| `pub.discard.title` | Discard {n, plural, one {# change} other {# changes}}? | |
| `pub.discard.text` | {period} goes back to what {L:workers} see now. You can’t undo this. | |
| `pub.discard.keep` | Keep them | |
| `pub.discard.do` | Discard {n, plural, one {# change} other {# changes}} | |
| `pub.discard.doing` | Discarding… | |
| `pub.discard.done` | {n, plural, one {# change} other {# changes}} discarded | |
| `mov.edit` | Edit | In the list of actions |
| `mov.open` | Open | The same, for one that can’t be changed |
| `mov.move` | Move to… | |
| `mov.copy` | Copy to… | |
| `mov.assign` | Assign to… | |
| `mov.release` | Release to {L:openShifts} | |
| `mov.publish` | Publish | Dark bar |
| `mov.delete` | Delete | Dark bar |
| `mov.moving` | Moving {what} | Dark bar |
| `mov.copying` | Copying {what} | Dark bar |
| `mov.choose` | Choose where it goes | Dark bar, one {L:shift} |
| `mov.chooseDay` | Choose the new day for the first one | Dark bar, several |
| `mov.keys` | Use the arrow keys, then Enter. Escape stops. | Read out only |
| `mov.barPut` | Choosing a place | Name of the dark bar |
| `mov.barPicked` | What to do with the ones selected | Name of the dark bar |
| `mov.can` | It can go here | Read out, on a cell |
| `mov.cant` | It can’t go here. {reason} | Read out, on a cell |
| `mov.here` | It’s here now | Read out, on a cell |
| `mov.bad.group` | This {L:shift} is {position} | On a cell in another {L:position}’s group |
| `mov.bad.one` | {name}: {reason} | On a cell, moving several |
| `mov.moved` | Moved to {where} | |
| `mov.copied` | Copied to {where} | |
| `mov.movedMany` | {n} {L:shifts} moved {by} | |
| `mov.copiedMany` | {n} {L:shifts} copied {by} | |
| `mov.later` | {n, plural, one {# day later} other {# days later}} | |
| `mov.earlier` | {n, plural, one {# day earlier} other {# days earlier}} | |
| `mov.stopped` | Nothing moved | Read out only |
| `mov.gave` | {name} has these {n} {L:shifts} now | |
| `mov.deleted` | {n, plural, one {Draft deleted} other {# drafts deleted}} | |
| `mov.removed` | {n, plural, one {{L:shift} goes} other {# {L:shifts} go}} when you publish | |
| `mov.noPublish` | These are published already | Why Publish can’t be used |
| `mov.back` | Back to the day’s list | Name of the back button |
| `mov.day` | See the day’s list | The same, when there is only one place |
| `mov.undo` | Undo: {what} | Name of the undo button |
| `mov.undone` | Undone: {what} | |
| `cpy.title` | Copy a week into {period} | |
| `cpy.from` | Copy from | Field |
| `cpy.add` | {n, plural, one {# {L:shift} to add} other {# {L:shifts} to add}} | Heading |
| `cpy.how` | They’re drafts, with the same people, times and notes. | |
| `cpy.stay` | {period} already has {n, plural, one {# {L:shift}. It stays as it is.} other {# {L:shifts}. They stay as they are.}} | |
| `cpy.none` | No {L:shifts} in that week | |
| `cpy.noneAdd` | None of these can be added | Why Add can’t be used |
| `cpy.skip` | {n} won’t be copied | Heading |
| `cpy.late` | {n, plural, one {# has a start that has passed} other {# have a start that has passed}}. | |
| `cpy.there` | {n, plural, one {# is} other {# are}} there already, with the same person and times. | |
| `cpy.skipped` | {n} not copied | In the message |
| `cpy.movedText` | The list is up to date now. Check it, then add them. | |

## 9. Questions and answers

Each is drawn to the recommended answer. The designer chose 1 to 3 on 23 December 2026, and on 28 December asked for the recommended answer to be used for all the others. The first ten are decided. 11 to 20 came with part B, and the designer approved it on 1 January 2027, so those are decided too. 1, 6 and 8 change what the PRD says, so the PRD has to change before they're built.

| # | Question | Recommended | Why it matters |
|---|---|---|---|
| 1 | The PRD's form makes one [shift]. May it make several, for several people on several days? | **Chosen by the designer, 23 Dec.** Yes | 70 [shifts] one at a time don't fit in the 30 minutes of Release 1's gate |
| 2 | Pressing an empty cell opens the usual times, not the form | **Chosen by the designer, 23 Dec.** Yes | One press for most [shifts]. The form is one press further away for the rest |
| 3 | The PRD doesn't say what happens at publish to a draft that has gone wrong since it was made | **Chosen by the designer, 23 Dec.** It stops the publish until it's fixed, in the summary | Publishing round it would leave a gap nobody noticed |
| 4 | A draft whose start passes before it's published | **Chosen by the designer, 28 Dec.** Treat it as wrong: it stops the publish | Publishing it would tell someone about a [shift] that has begun |
| 5 | Three people chosen: three [shifts] with one person each, or one [shift] with three places? | **Chosen by the designer, 28 Dec.** Three. Places are asked for only when nobody is chosen | Changes what the data holds (a [shift]'s headcount), and what changing one of them does |
| 6 | "Usual times" on the screen for what the PRD calls a [shift] template, with no name to fill in | **Chosen by the designer, 28 Dec.** Yes. The checklist's step in `r1-onboarding.md`, "Make a [shift] template", then takes the same words | The time and the [position] say it already. SCHEMA.md has a name on the template, which could then be left empty |
| 7 | May a [manager] save usual times, and offer them at every [site]? | **Chosen by the designer, 28 Dec.** Save for their own [sites], yes. Every [site], owners and admins only. The prototype does this | PRD 3's table doesn't list it |
| 8 | PRD 5.6 says a [worker]'s account must be active to be given a [shift]. A new company's people haven't joined yet when the first week is built | **Chosen by the designer, 28 Dec.** Let people who haven't joined be given [shifts], as the people pages already say. The summary names them | Otherwise a new owner can't build a first week until everyone has accepted an invite, and the 30-minute gate can't be met |
| 9 | Publishing [open shifts] tells nobody in Release 1, because picking them up arrives in Release 2 | **Chosen by the designer, 28 Dec.** Say so in the summary | A manager would think the team had been asked |
| 10 | Is a [shift] of over 12 hours worth a warning before working-time rules arrive in Release 2? | **Chosen by the designer, 28 Dec.** Yes, a line under the times that stops nothing | Catches 06:00 to 05:00 typed by mistake |
| 11 | SCH-09 names Split in Release 1's menu. The release plan has it with reassigning, in Release 2 (CHG-13), and so does the design system | Leave it out until Release 2 | The two documents disagree, so one of them has to change |
| 12 | Where can a [shift] go? The PRD says people, days and [open shifts], not times | The person and the day change, never the times. Times change in the form | Dropping can't change hours by accident |
| 13 | May someone move a [shift] to a person who can't work it, as the form lets them choose one? | No. The place is refused, with the reason | A move is done at once. There is no form to fix it in first |
| 14 | What does moving several do? | It changes the day. Each person keeps their own, and either all go or none | One place on the screen can't stand for several people |
| 15 | Copying a week into one that has [shifts] | What's there stays. Only what fits is added | Nothing anyone made is lost |
| 16 | What copies | Drafts and changes as they stand now, notes too. Not the ones being removed, and nothing already there | The PRD lists people, times and [positions], and says nothing of notes |
| 17 | How far back does Undo go? | The last 20, for this person, until the page is reloaded. Publishing and discarding clear it. No redo | SCH-12 says "recent" |
| 18 | Undo of something someone else has changed since | Refused, and it says who changed it | Undo would throw their work away |
| 19 | Filling a place: the form, or a list of who can work it? | The list, with the form one press further. Fewest hours first. Who is free joins the order when availability arrives (Release 2) | SCH-10 asks for a ranked list |
| 20 | Moving onto a night when a time happens twice | The first of the two, as the form's list has it first. The form can change it | A move has nowhere to ask |

## 10. Requirement coverage

| Requirement | Where |
|---|---|
| SCH-03 the form's fields | Section 3 |
| SCH-04 checks on saving: [position], [site], clash, qualification | Section 3. People at another [site] aren't offered |
| [Open shifts] of one day, listed (SCH-01) | Section 2 |
| SCH-05 drafts, publish, discard, count, all or nothing | Section 5 |
| SCH-06 the summary, and one message each | Section 5. The message itself is part D |
| SCH-15 two people on one [shift] | Section 4 |
| SCH-16 lock at the start | Section 4 |
| SET-07 one eligibility rule | Section 3's table is used in every place a person is chosen |
| SET-08 Block, with "Add this [position]" | Section 3. **Allow with reason isn't drawn yet**: it's a company setting, off by default |
| SET-15 usual times | Section 6 |
| PRD 6, a start that doesn't exist, a time that happens twice | Section 3 |
| SCH-07 copy a week, with what doesn't fit listed | Section 13 |
| SCH-08 drag, and Alt to copy | Section 12 |
| SCH-09 the list of actions | Section 12. Split: question 11 |
| SCH-10 fill a place in one press, best first | Section 15 |
| SCH-11 several at once | Section 14 |
| SCH-12 undo | Section 16 |
| MIG-05 imported [shifts] marked Needs review stop the publish | With the import (R1-08), in the same place as section 5's first group |

## 11. Checks

**In the browser** (699 checks on the prototype, in Chromium, and all pass). **With people:** give a [manager] a real week on paper and time it: how many [shifts] in ten minutes, which way in they choose without being told, whether they miss the week while the form is over it, and whether anyone thinks a draft has been sent.

# Part B: copying a week, moving, picking several, undo

## 12. Moving and copying one [shift]

Three ways, one set of rules.

| Way | How |
|---|---|
| **Drag** | Press and move 4 pixels, by mouse or pen. By finger, hold for 300 ms, then move. Alt or Option copies. Near an edge the week scrolls by itself. Escape, or letting go anywhere it can't land, puts it back |
| **Move to…, Copy to…** | From the list of actions, then press a place. It needs no dragging (WCAG 2.5.7), works by key, and reaches other weeks with the header's arrows |
| **The form** | Change the person or the day there |

**The list of actions** opens with a right click, Shift and F10, or the menu in the form: Edit, Move to…, Copy to…, Assign to…, Release to [open shifts], Undo changes, then Delete draft or Remove. Pressing a [shift] still opens the form.

**Where it can go.** Another person, another day, both, or [Open shifts]. The times never change. A place it can't go says why, in the same words as the form: already works, doesn't hold the [position], licence run out, passed. In rows by [position], another [position]'s group is refused.

- One of several places given to a person takes one, and the rest stay to fill.
- A published [shift] that moves becomes a change, and [workers] see the old one until the next publish. Moved back, it's published again.
- Moving is saved at once, as a draft, with Undo in the message.

**How it looks.** While one is moving, only the places that can take it stand out, and the names of people who can't go quiet. A place that can't is hatched only under the pointer, with the reason. A dark bar on the key's line says what's moving, and has Cancel.

## 13. Copying a week

"Copy last week" is in the options, and on an empty week. It opens a panel, because what doesn't copy has to be seen before it happens, not after.

1. **Copy from.** Last week, with arrows to any other.
2. **What will be added.** How many, and one line: they're drafts, with the same people, times and notes. If the week already has [shifts], how many, and that they stay.
3. **What won't be copied, and why.** One row each: person, day, times, reason, and Someone else. Two kinds need no row, because there's nothing to do about them, so each is one line: ones already in the week with the same person and times, and ones whose start has passed.

Then one button, "Add 68 [shifts]". Every one is checked again: a licence that ran out since is caught here. Undo takes the whole copy back.

## 14. Several at once

- **Picking.** A tick box shows at the end of a [shift]'s second line, under the pointer and on the ones that are picked. Command or Control and a press picks one, Shift and a press picks everything between. By key, Space. By finger, hold and let go. While any are picked, a press picks or unpicks.
- **The dark bar** says how many, then Assign to…, Move to…, Publish, Delete and Clear. Escape clears.
- **Assign to…** gives all of them to one person. People who can't work every one are greyed, with the first reason.
- **Move to…** changes the day (question 14). A whole day's column is the target.
- **Publish** opens the summary for just those.
- **Delete** deletes drafts, and marks published ones to go at the next publish. It doesn't ask: Undo is in the message.
- Ones that have started, or are being removed, can't be picked. Another week, [site] or view clears the picks.

Setting times, breaks or notes on several is SCH-20, v1.1.

## 15. Filling a place

Pressing a day's count lists that day's places. Pressing one swaps the list for the people who can work it, fewest hours that week first, then the ones who can't, greyed, with the reason. One press assigns, and the list of places comes back while any are left. A day with one place goes straight to the people. The pencil opens the form.

## 16. Undo

An undo button appears in the header after the first thing done, and its tooltip says what it takes back. Command or Control and Z does the same, except while typing. It takes back adding, changing, moving, copying, assigning, deleting and copying a week, one at a time, newest first (question 17). If it happened in another week or at another [site], the page goes there.

Publishing isn't undone, because people have been told.

## 17. States and keys, part B

| State | What the person sees |
|---|---|
| A [shift]: under the pointer, picked, picked up, left behind, landing | Tick box; blue outline and tick; lifted, following the pointer; a dashed outline, with grey text; settles in 200 ms |
| A place: it can go, it can't, it will, it's here now | Section 12 |
| Placing in another week | The bar stays. The week loads as always |
| Changed by someone else while moving | The move is refused on saving, and the week refreshes (SCH-15) |
| Copying: some to skip, nothing in that week, none possible, adding, didn't save, changed while open | Section 13 |
| Offline | No dragging, picking or undo. The list of actions says "You're offline" |
| Month | A right click opens the actions. Move to… goes to that week first. No dragging |

| Key | Does |
|---|---|
| Enter | Opens it. While placing, puts it there |
| Space | Picks it. Shift and Space picks a range |
| Shift and F10, or the menu key | The list of actions |
| Arrow keys, while placing | Move from place to place, and read out whether it can go there |
| Escape | Stops placing, or clears the picks |
| Command or Control and Z | Undo |

By key nothing animates, and Escape stops a drag at once. With less motion asked for, a moved [shift] is simply in its new place. Undo or another drag finishes one that's still settling.

Held near an edge, or over the totals, a dragged [shift] scrolls the week. It's scrolled into view before it lands, so it never lands under the totals.
