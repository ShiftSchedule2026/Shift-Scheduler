# Release 1: sites, positions and people

**SET-01** (sites), **SET-02** (time zone, a site with [shifts] ahead), **SET-03** ([clients]), **SET-06** ([positions]), **SET-10** (invites, with **MSG-01**), **SET-12** (people) and **SET-13** (deactivating someone). Release 1, epics 1.3 and 1.4, tickets R1-03 to R1-07 and R1-09. PRD 3, 4, 5.6 and 6.2 to 6.4.

The designer has a clickable version of every state here, as one HTML file. Words in square brackets are the [company]'s own labels.

![On a computer: the list, adding someone, inviting several, one site, someone who can't be deactivated yet, and a position](r1-sites-and-people-pages.png)

![On a phone: the list, adding someone, one person, and More](r1-sites-and-people-phone.png)

![One person, one site and one client, as cards, on a computer and on a phone](r1-sites-and-people-records.png)

The third picture is from 30 December 2026. Where the first two show one site or one person, it replaces them.

**Decided by the designer, 23 December 2026.**

- This round covers everything the tickets wait for: sites, positions, people, access and invites, with [clients], deactivating someone, and the frame with tabs that a [manager]'s phone uses. CSV import comes after publishing.
- Adding someone tells them nothing. The employer invites them when they choose, one from their page or several from the list.
- Forms open in a panel over the page, and the page behind it is dimmed, so the form is the only thing to look at. **Changed 28 December 2026:** until then the panel sat beside the list.
- One list holds everyone. Access sits beside the name, with a filter for it.
- **28 December 2026:** a person can have a department, to choose people by it on the [schedule]. It isn't in the PRD, so the PRD has to change before it's built.
- **30 December 2026:** the pages of one person, one [site] and one [client] are cards, with what someone opens the page to find out first and the facts after it (decisions 122 to 135). They now show [shifts], which tickets R1-03, R1-04 and R1-06 don't ask for, so those tickets need the change before these pages are built.

**Left out of this round:** a [site]'s own rules (SET-08, epic 1.5), the map pin (Release 3), people needed (SET-05), CSV import (SET-11), and taking a [position] away from someone who has [shifts] in it.

## 1. People

Lines marked **E** are evidence, with the source. Lines marked **A** are assumptions, to check with pilots.

**Niamh Kelly, owner.** Setting the [company] up on a computer.
- Goal: get everyone in so the first [schedule] can be made (E: the plan's Release 1 exit gate).
- Situation: types from a spreadsheet or a phone's contacts, many in a row, and is often interrupted (A).
- Worry: that people get a message before the [schedule] is ready to look at (A).

**Aoife Byrne, [manager] at Docklands Main Gate.** Adds a new starter, often from a phone at the [site] (A).
- Goal: "They start on Thursday. Can I put them on the [schedule]?" (A)
- Sees people at her own [sites] only (E: PRD 3).

## 2. What the pages have to answer, in this order

1. **Who do we have, and can they be scheduled?** Name, [positions], [sites].
2. **Who hasn't got in yet?** Not invited, invited, invite ended.
3. **How do I add the next one quickly?**
4. **What happens if I change or remove this?** Said before it happens.

## 3. The pages

**[Workers].** Search, one Filter button (status, access, [position], [site]), a count, and a table. Next to the count, "3 not invited" shows just those people. Only someone who can be invited has a tick box. With one or more ticked, a dark bar comes up at the bottom with "2 selected", "Invite" and "Clear"; the headings stay. Each name has the person's initials on their own colour in front of it. There's no sorting by column: the list is by name, and whoever was just added stays on top until the page is opened again. The table shows 25 people a page. Its headings and its foot stay in sight while the rows scroll, and the foot has "1–25 of 27", the page numbers and an arrow each way. With 25 or fewer there is no foot. [Sites], [clients] and [positions] work the same way. Coming back from a record, the list is on the page it was left on. On a phone the list grows with "Show 25 more" instead.

**One person.** Their name, with Edit and a menu that holds Deactivate. If they can't sign in yet, one line says why, with the button that fixes it. Then cards.

- *Three figures.* Their next [shift] (or "Now, until 16:30"), this week and next week. A week shows its hours, how many [shifts], and a square for each day: filled for a day they work, outlined for a draft, a dot for a free day. Today's letter is marked. Pointing at a square says the day in words, and pointing at a [shift] below, or reaching it with the keyboard, rings its square. Hours stand alone, never against a target, until Release 4 (PRD D38).
- *[Shifts] ahead.* Every one this week and next: day, time, [position], [site], and "Now", "Changed" or "Draft". To a [manager], one at a [site] they don't run says "Another [site]", with its time and nothing else.
- *Contact and Work* beside it, and *Account* across the page.
- *What isn't set* is one line at the end of its card, "Usual days not set. Add", in place of a row of its own. "Add" opens the panel.

Someone with nothing this week or next gets one line in place of the figures and the list. Someone who works no [shifts] has Contact and Account only.

**[Sites].** A table with the [client], [managers], [positions] and how many people work there. With [clients] on, a switch at the top goes between [Sites] and [Clients].

**One [site].** Three figures: who is scheduled now, this week and next week. With one or two people there, each has a line that says when they finish, the first to leave on top. With more, there's a row of name tags and the first names. Places empty at this moment come under them, "3 to fill now". A week shows its hours, how many [shifts] and drafts, how many places are still to fill, and the same seven squares: a number for the places to fill that day ("99+" from a hundred), filled when everyone is in place, outlined when it's all drafts. A week with nothing in it says so once. Then a list of eight rows. It holds only [shifts] that haven't started, because "Scheduled now" already names who is there. The exception is a place that's empty now: it comes first, with "Now". A place nobody has says "1 to fill", and a [shift] taken off is neither listed nor counted. Up to three later places to fill come under "To fill later". A day's name shows once, with a full line above it and shorter lines between its [shifts]. "And 3 more today." says what the list leaves out of its last day. It sits beside the first six people ("See all 18" opens the list of people, filtered to the [site]). Details run across the page: [client], address, time zone, [managers], [positions], code. It says "Scheduled now", not "on duty", because there's no clock-in before Release 3. Its days are the [site]'s own: when it's already Wednesday in Sydney, Wednesday is marked and "Today" is Wednesday.

**One [client].** The same three figures over all its [sites], and the same list, each [shift] with its [site]. Contact and [Sites] sit beside them, five [sites] and then "See all 12", which opens the list of [sites] filtered to that [client]. The five are those with places to fill, then those with [shifts] this week, then by name. Days follow the [company]'s time zone. With one [site], the list shows the [position] instead, and the [Sites] card adds the address, the [managers] and how many people work there. It counts [shifts] and never shows hours: a [client]'s hours leave handover out (PRD 5.6) and come with contracts in Release 4. Owners and admins only.

**Long and matching names.** On these pages a name or a [position] takes a second line before it's cut, and what's cut is in a tooltip for the pointer and the keyboard. The page's title is never cut. Two people with the same name show their code after it. A [shift] that ends no earlier than it starts says "next day".

**Settings.** Company holds "We staff [sites] for [clients]". [Positions] is a list; pressing one opens it in the panel.

**The panel.** From 768 px it's a sheet 480 px wide over the right side of the page. The page behind it is dimmed and can't be pressed, tabbed to or read out until the panel closes. Pressing the dimmed page or Escape closes the panel, and asks first if something was typed. Tab goes round inside it. The offline strip stays in reach. Under 768 px the panel fills the screen, with a back arrow and its buttons along the bottom.

- *A person:* name, email, phone, access, [positions], [sites], department. Hours and usual days are folded away until asked for. A department is one from the list, or a new one an owner or admin names on the spot. A [manager] sees the field once the [company] has a department. "Add another" keeps the panel open, and keeps the [sites], [positions], department and employment type for the next one.
- *[Positions], [sites] and [managers]* are each one field that opens a list with a tick box in front of each name, and "Select all" on top. What's chosen sits in the field, eight names at most and then "+6", each with a cross to take it out. Over ten in a list and it has a search.
- *A [site]:* name, [client] (with a new one named on the spot), address, postcode, time zone with the time there now, [managers], [positions]. Every [position] starts chosen.
- *A [position]:* name, one of ten named colours, handover, [sites]. Every [site] starts chosen.
- *A [client]:* name, contact name, email, phone.

**The phone's frame, for owners, admins and [managers].** A header, the page, and four tabs: [Schedule], Inbox, [Workers], More. More lists [Sites], Licences (once its page is built, epic 1.12), Settings, the account and the [company]. Each of its pages has a back arrow to More, [Sites] and [Clients] included (R1-10.AC5). Ticket R1-10 builds the frame.

## 4. Rules

| Rule | From |
|---|---|
| Names of live [sites], [clients] and [positions] are unique, whatever the capitals. An archived name can be used again | R1-03, R1-04 |
| Archived things leave every list to choose from, and stay readable | R1-03 |
| Someone who has an archived [position] keeps it. It can't be given to anyone else | R1-06 |
| A [manager] sees people at their own [sites], and is told that someone works at other [sites], never which | R1-06.AC3 |
| A [manager] adds and changes [workers] only. An owner or admin gives other access | R1-06.AC4 |
| Nobody changes their own access, hours, [sites] or [positions]. The owner can't be changed here | R1-06 |
| Two people in one [company] can't have the same email | R1-06 |
| An invite works for 7 days, once. Sending again ends the old link | R1-07 |
| Changing the email of someone invited ends their invite | R1-07.AC7 |
| No text messages until the [company] has a card | NOTIFICATIONS rule 13 |
| With [clients] on, every [site] has one. With it off, no page mentions them | R1-04 |
| Turning [clients] on asks for each [site] that lacks one, and saves all of them or none | R1-04 |
| Moving a [site] with [shifts] ahead to another time zone asks whether to keep the clock times (chosen at first) or the exact moments, and says how many change. With none ahead it doesn't ask | R1-05 |
| [Shifts] that would fall at a time that doesn't exist or happens twice, or would clash, are listed. Nothing changes until they're settled | R1-05 |
| Someone with published [shifts] ahead can't be deactivated. The [shifts] are listed. At a [site] the [manager] doesn't run, it says "Another [site]" | R1-09, PRD D40 |
| Handover is 0 to 60 minutes. It's paid, and left out of [client] hours | PRD 5.6 |

## 5. States

| State | What shows |
|---|---|
| Loading | Nothing for 300 ms, then grey bars in the shape of the page. The header stays |
| New [company] | People: the owner's own row, then "Add your first [worker]". [Sites] and [positions]: one message with the button |
| Nobody matches | What was searched for, and "Clear search and filters" |
| 5,000 people | 25 a page, 200 pages. Search and filter go through all of them, and start again at page 1. "Select everyone who can be invited" takes in every page, and the count says how many |
| Something wrong in a form | The message under its field when you save, and the first one gets the focus. It clears as soon as it's right |
| Didn't save | One red box at the top of the panel. What was typed stays |
| Someone else changed it first | One red box, with a button that loads their version |
| Leaving with changes | The panel's buttons become "Discard your changes?" No second box opens |
| Offline | The last copy with its time. Buttons that need the server say why they can't be used. A form keeps what was typed |
| Not found, no access | R1-03's 404 for a [site] that isn't theirs, which never says it exists; "You don't have access" for Settings |
| Nothing scheduled this week or next | One person, [site] or [client]: one line, "No [shifts] this week or next.", with "Open schedule". No empty figures |
| Something not set | One line at the end of its card says what, with "Add". Someone who can't change it sees no button |
| Someone who has left | Their drafts show as places to fill (answer 3) |
| Archived | Behind a button under the list. Its page says it's archived and can't be changed |

## 6. Why it works this way

- **Commitment & Consistency, Spark Effect:** adding someone needs a name and an email. The rest is marked optional or folded away.
- **Default Bias:** every [position] is chosen on a new [site], and every [site] on a new [position], because that's true for most small [companies]. "Keep the clock times" is chosen first for the same reason.
- **Feedforward:** the invite shows the words the person will get, before it's sent. Every dialog says what changes and what stays.
- **Selective Attention, Cognitive Load:** the dimmed page leaves one thing to look at. The email check catches someone who's already there, now that the list can't be read beside the form.
- **Recognition over recall:** a department is chosen from the ones already used, so two spellings of one are less likely.
- **Hick's Law:** one Filter button holds four filters. Only what's in use shows as a chip.
- **Good Friction:** archiving and deactivating ask first, with the safe answer already in focus. Inviting several shows their names.
- **Ethics check:** nobody is messaged without a press on "Send". A person's hours, days and phone number are optional, and the form says what the phone number is for. An employer sees that a [worker] is deactivated and nothing about why.

- **Visual Hierarchy, Chunking:** on the pages of one person, [site] and [client] each card answers one question, and the one asked most is first and largest.
- **Recognition Over Recall:** the places to fill that a week's numbers count are named in the list under it, so nobody opens the [schedule] to find out which they are.
- **Law of Proximity:** short lines inside a day and a full line between days keep each day together.
- **Von Restorff Effect:** a place to fill is a hollow circle in a column of name tags, so it's seen without a colour or a warning.

## 7. Questions, all answered

Both founders have answered all fourteen.

| # | For | Question | Answer |
|---|---|---|---|
| 1 | Both founders | R1-05: archiving a [site] with [shifts] ahead | **Agreed, December 2026:** refused, with how many, until they're moved or removed |
| 2 | Both founders | R1-04: turning [clients] off | **Agreed, December 2026:** they're hidden, not deleted, and come back when it's turned on again |
| 3 | Both founders | R1-09: draft [shifts] ahead of someone who is deactivated | **Agreed, December 2026:** they stay, with nobody in them. The dialog says how many |
| 4 | Both founders | R1-06: changing the email or phone of someone who has already joined | **Agreed, December 2026:** it changes the [company]'s record only, never the email they sign in with, and MSG-04 goes to the old address or number. The help under Email, "They sign in with it", is wrong for someone who has joined, so the designer rewords it for them |
| 5 | Both founders | Nothing in the tickets brings an archived [site], [client] or [position] back | **Agreed, December 2026:** no way back in Release 1. The dialog says so before it's done |
| 6 | Both founders | Can a [manager]'s [sites] be set from the person's form as well as the [site]'s? | **Agreed, December 2026:** yes, "[Sites] they manage", for owners and admins |
| 7 | Both founders | Naming a new [client] inside the [site] form | **Agreed, December 2026:** yes, name only. The rest is on the [client]'s page |
| 8 | Both founders | Inviting several by text when some have no phone number | **Agreed, December 2026:** those people get an email. The dialog names them first |
| 9 | Both founders | A [manager] types the email of someone they can't see | **Agreed, December 2026:** it says the email belongs to someone at the [company] and to ask an owner or admin |
| 10 | Both founders | Is a [manager] in their own list of people? | **Agreed, December 2026:** yes, as a row they can't change |
| 11 | Both founders | "Eircode" instead of "Postcode" for a [company] in Ireland | **Agreed, December 2026:** yes |
| 12 | Both founders | R1-01's tabs name four. What is in More, and are Licences there in Release 1? | **Agreed, December 2026:** as drawn, but Licences shows as soon as its page is built, in Release 1 (epic 1.12, SET-09), here and in the side menu. The frame has a ticket of its own, R1-10 |
| 13 | Both founders | An industry brings its sample [positions] (ACC-10). Is "Add your positions" on the setup checklist already done? | **Agreed, December 2026:** not yet. It's done once the owner has opened the page and seen them, as drawn |
| 14 | Both founders | In the middle of a sentence, does a label keep its capital? design-system.md section 20 says labels are never changed, so these pages and the [schedule] say "Add Site". The label engine (R0-23) has a lower-case form, and the first page uses it: "Add site" | **Agreed, December 2026:** the lower-case form everywhere: "Add site". design-system.md section 20 has the rule. The prototype follows it since 28 December 2026; the two pictures beside this file were taken before |

## 8. Strings

Every string by key. `{L:site}` and the like are the [company]'s own labels, in the lower-case form inside a sentence and the sentence form at its start (design-system.md section 20). English (UK), sentence case. `{product}` stands where the product's name, Okwa, goes.

| Key | English | Where |
|---|---|---|
| `com.and` | and | Between the last two names in a list |
| `com.again` | Try again | Button |
| `com.failed.title` | The page didn’t load | |
| `com.failed.text` | Check your connection, then try again. | |
| `com.stale` | The page didn’t update. This is how it was at {time}. | A refresh that failed |
| `com.offline.reason` | You’re offline | Why a button can't be used |
| `com.offline.back` | You’re back online. | Offline strip |
| `com.offline.strip` | You’re offline. Showing this page as it was at {time}. | Offline strip |
| `com.offline.title` | Can’t open this page offline | |
| `com.offline.text` | It hasn’t been opened on this device yet. It loads once you’re back online. | |
| `com.stillLoading` | Still loading… | After 10 seconds |
| `com.noAccess.title` | You don’t have access to this page | |
| `com.noAccess.text` | Only owners and admins can open it. If you need it, ask an owner or admin at {company}. | |
| `com.noAccess.as` | Signed in as {name} | |
| `com.goPeople` | Go to {L:workers} | Button |
| `com.goTo` | Go to {page} | Button |
| `com.missing.title` | This page isn’t available | |
| `com.missing.text` | It may have been deleted, the link may be wrong, or it may be outside your access. Check the link with whoever sent it. | |
| `com.back` | Back to {page} | The phone's back arrow |
| `com.backList` | Back | The back arrow of a form on a phone |
| `com.close` | Close | |
| `com.done` | Done | A list on a phone where several can be picked |
| `com.noMatch` | Nothing matches “{q}” | In a list to choose from |
| `com.results` | {n, plural, one {# result} other {# results}} | Announced |
| `com.search` | Search {what} | In a list to choose from |
| `com.about` | About {field} | Name of a help button |
| `com.optional` | (optional) | After a label |
| `com.choose` | Choose | Nothing chosen yet |
| `com.chosen` | {n} chosen | Announced after Select all |
| `com.selectAll` | Select all {n} | First in a list to choose several from |
| `com.remove` | Remove {name} | The cross on a chosen name |
| `com.page.name` | Pages | Name of the group |
| `com.page.range` | {from}–{to} of {n} | Foot of a table |
| `com.page.go` | Page {n} | Read out for a page number |
| `com.page.prev` | Previous page | Arrow, and its tooltip |
| `com.page.next` | Next page | Arrow, and its tooltip |
| `com.another` | Add another | Tick box in the panel |
| `com.unsaved` | Unsaved changes | In the panel |
| `com.discard.title` | Discard your changes? | |
| `com.discard.keep` | Keep editing | |
| `com.discard.do` | Discard | |
| `com.cancel` | Cancel | |
| `com.save` | Save changes | |
| `com.saving` | Saving… | |
| `com.adding` | Adding… | |
| `com.fix` | {n, plural, one {# thing to fix} other {# things to fix}} | Announced |
| `com.save.failed` | That didn’t save | |
| `com.save.failedText` | Nothing was changed. Check your connection, then try again. | |
| `com.conflict.title` | Someone else changed this first | |
| `com.conflict.text` | Your changes weren’t saved. Load the new version, then make them again. | |
| `com.conflict.do` | Load the new version | |
| `com.conflict.done` | The new version is loaded. | Announced |
| `com.saved` | {name} saved | |
| `com.added` | {name} added | |
| `com.add` | Add | The add button on a phone; its full name is read out |
| `com.edit` | Edit | |
| `com.moreFor` | More for {name} | Name of the menu button |
| `com.archived` | Archived | Badge |
| `com.archivedText` | This is archived. It can’t be chosen or changed, and past records still show it. | |
| `com.showArchived` | Show {n} archived | |
| `com.hideArchived` | Hide archived | |
| `com.notSet` | Not set | |
| `com.code` | Code | PE, SI and CL codes |
| `com.missing` | {list} not set. | One line at the end of a card, in place of a row for each |
| `com.fill` | Add | Opens the form. Read out with what is missing |
| `com.today` | Today | In place of the date |
| `com.tomorrow` | Tomorrow | In place of the date |
| `com.nextDay` | ends the next day | Read out after a time |
| `com.nextDayShort` | next day | Shown after a time that ends no earlier than it starts, such as 18:00–18:00 |
| `com.week.this` | This week | Heading |
| `com.week.next` | Next week | Heading |
| `com.duties` | {n, plural, one {# {L:shift}} other {# {L:shifts}}} | |
| `com.drafts` | {n, plural, one {# draft} other {# drafts}} | When every one is a draft |
| `com.someDrafts` | {n, plural, one {# of them a draft} other {# of them drafts}} | After “8 [shifts]” |
| `com.allDrafts` | All drafts | On a [client]’s page |
| `com.noDuties` | No {L:shifts} | A week with none |
| `com.none` | No {L:shifts} this week or next. | |
| `com.noneAhead` | No {L:shifts} ahead | |
| `com.toFill` | {n} to fill | Places nobody has, as on the [schedule] |
| `com.fillOn` | {n} to fill on {day} | Read out for a day |
| `com.filled` | None to fill | |
| `com.draft` | Draft | State of a [shift] |
| `com.changed` | Changed | State of a [shift]: changed, and the change isn’t published |
| `com.removed` | Removed | State of a [shift]: taken off, and that isn’t published |
| `com.now` | Now | State of a [shift] |
| `com.dayTip` | {day}: {what} | Pointing at a day in a week, such as “Sat 19 Dec: 1 [shift], 1 to fill” |
| `more.title` | More | Tab and page |
| `more.account` | Your account | |
| `more.company` | Change company | |
| `ppl.add.do` | Add {L:worker} | Button and panel title |
| `ppl.edit` | Edit {L:worker} | Panel title |
| `ppl.search` | Search by name or email | |
| `ppl.filter.do` | Filter | |
| `ppl.filter.name` | Filters | |
| `ppl.filter.search` | Search filters | |
| `ppl.filter.remove` | Remove filter: {filter} | Spoken name of a chip |
| `ppl.count.all` | {n, plural, one {# person} other {# people}} | |
| `ppl.count.found` | {n} found | |
| `ppl.count.waiting` | {n} not invited | Opens just those people |
| `ppl.col.name` | Name | Column |
| `ppl.col.access` | Access | Filter group |
| `ppl.col.hours` | Hours | Column: hours a week |
| `ppl.col.status` | Status | Column |
| `com.andMore` | +{n} | After the first of several |
| `ppl.noPosition` | No {L:position} yet | Under a name on a phone |
| `ppl.otherSites` | {n, plural, one {# other {L:site}} other {# other {L:sites}}} | To a [manager], for [sites] that aren't theirs |
| `ppl.more` | Show {n} more | |
| `ppl.none.title` | Nobody matches “{q}” | |
| `ppl.none.filter` | Nobody matches these filters | |
| `ppl.none.text` | Check the spelling, or clear what’s set. | |
| `ppl.none.clear` | Clear search and filters | |
| `ppl.first.title` | Add your first {L:worker} | New [company] |
| `ppl.first.text` | Nobody gets a message until you invite them. | New [company] |
| `ppl.first.do` | Add {L:worker} | New [company] |
| `ppl.sel.one` | Select {name} | Tick box |
| `ppl.sel.all` | Select everyone who can be invited | Tick box |
| `ppl.sel.name` | Selected people | Name of the group |
| `ppl.sel.count` | {n} selected | |
| `ppl.sel.invite` | Invite | In the dark bar, beside the count |
| `ppl.sel.clear` | Clear | In the dark bar |
| `ppl.status.active` | Active | |
| `ppl.status.notInvited` | Not invited | |
| `ppl.status.invited` | Invited | |
| `ppl.status.ended` | Invite ended | |
| `ppl.status.deactivated` | Deactivated | |
| `ppl.status.until` | to {day} | After Invited: the last day it works |
| `ppl.role.owner` | Owner | |
| `ppl.role.ownerText` | Can do everything, including billing. | |
| `ppl.role.admin` | Admin | |
| `ppl.role.adminText` | Runs every {L:site}, everyone’s records and settings. Can’t open billing. | |
| `ppl.role.manager` | Manager | |
| `ppl.role.managerText` | Runs the {L:sites} they manage, and the people who work there. | |
| `ppl.role.worker` | Worker | |
| `ppl.role.workerText` | Sees their own {L:shifts}. | |
| `ppl.line.notInvited` | {name} hasn’t been invited | |
| `ppl.line.notInvitedText` | You can put them on the {L:schedule} now. They see it once they join. | |
| `ppl.line.invited` | {name}’s invite ends on {day} | |
| `ppl.line.invitedText` | You can put them on the {L:schedule} now. They see it once they join. | |
| `ppl.line.ended` | {name}’s invite ended on {day} | |
| `ppl.line.endedText` | The link no longer works. Send a new one. | |
| `ppl.line.deactivated` | {name} is deactivated | |
| `ppl.line.deactivatedText` | They can’t sign in or be put on the {L:schedule}. An invite brings them back. | |
| `ppl.line.self` | This is you. Someone else with access changes your work details. | |
| `ppl.line.owner` | The owner’s details can’t be changed here. | |
| `ppl.line.notYours` | Only an owner or admin can change this person. | |
| `ppl.sec.work` | Work | Heading |
| `ppl.sec.contact` | Contact | Heading |
| `ppl.sec.access` | Account | Heading over Access, Status and Code |
| `ppl.next` | Next {L:shift} | Heading |
| `ppl.until` | Now, until {time} | Under the heading “[Shift]”, while they’re on one |
| `ppl.next.none` | No {L:shifts} published ahead | |
| `ppl.ahead` | {L:shifts} ahead | Heading |
| `ppl.elsewhere` | Another {L:site} | To a [manager], for a [site] that isn’t theirs |
| `ppl.f.name` | Name | |
| `ppl.f.email` | Email | |
| `ppl.f.emailHelp` | They sign in with it, so use one only they can open. | Tooltip |
| `ppl.f.emailHelpIn` | This changes your record only. They still sign in with the email they joined with. | Tooltip, for someone who has joined (answer 4) |
| `ppl.f.phone` | Mobile number | |
| `ppl.f.phoneHelp` | For invites and {L:schedule} changes by text message. | Tooltip |
| `ppl.f.access` | Access | |
| `ppl.f.status` | Status | |
| `ppl.f.manages` | {L:sites} they manage | |
| `ppl.f.works` | Also works {L:shifts} | Switch, for an admin or a manager |
| `ppl.f.worksText` | They can be put on the {L:schedule}. | |
| `ppl.f.noPositions` | No {L:positions} yet. Add them in Settings. | |
| `ppl.f.noSites` | No {L:sites} yet. | |
| `ppl.f.keeps` | Also has {names}, which is archived. | |
| `ppl.f.week` | Hours and usual days | |
| `ppl.f.weekOpen` | Add hours and usual days | Button |
| `ppl.f.type` | Employment type | |
| `ppl.f.days` | Usual days | |
| `ppl.f.hours` | Hours a week | |
| `ppl.f.max` | Most hours a week | |
| `ppl.f.maxHelp` | You get a warning when a week goes over this. | Tooltip |
| `ppl.dept.name` | Department | Label of the field, a fact on the person's page, and the spoken name of the filter when choosing people |
| `ppl.dept.many` | departments | In “Search departments”, with more than ten |
| `ppl.dept.none` | No department | First in the list |
| `ppl.dept.new.do` | Add new department | At the end of the list, for owners and admins |
| `ppl.dept.new.name` | New department’s name | |
| `ppl.dept.new.list` | Choose from the list | |
| `ppl.dept.err.name` | Enter a name | |
| `ppl.dept.err.taken` | You already have a department called {name} | |
| `ppl.type.full` | Full time | |
| `ppl.type.part` | Part time | |
| `ppl.type.casual` | Casual | |
| `ppl.type.contractor` | Contractor | |
| `ppl.days.run` | {from} to {to} | Three or more days in a row |
| `ppl.err.name` | Enter their name | |
| `ppl.err.email` | Enter their email | |
| `ppl.err.emailShape` | Enter a full email, like name@example.com | |
| `ppl.err.taken` | {name} already has this email. | |
| `ppl.err.takenOpen` | Open {name} | Link after the message |
| `ppl.err.takenElsewhere` | Someone at {company} already has this email. Ask an owner or admin. | |
| `ppl.err.phone` | Enter a full number, like +353 20 911 0140 | |
| `ppl.err.hours` | Enter hours from 1 to 168 | |
| `ppl.err.max` | Enter the same as hours a week, or more | |
| `ppl.added` | {name} added. They haven’t been told. | |
| `ppl.savedEnded` | {name} saved. Their old invite no longer works. | |
| `inv.do` | Send invite | |
| `inv.again` | Send a new invite | |
| `inv.many.do` | Invite {n, plural, one {# person} other {# people}} | |
| `inv.title` | Invite {name} | |
| `inv.others` | {n, plural, one {# other} other {# others}} | After three names |
| `inv.how` | How should they get it? | |
| `inv.email` | Email | |
| `inv.emailMany` | To the address each of them has here. | |
| `inv.text` | Text message | |
| `inv.textMany` | To the number each of them has here. | |
| `inv.sms.noCard` | Text messages start once you add a card. | |
| `inv.sms.noPhone` | No mobile number yet. | |
| `inv.sms.some` | {names} {n, plural, one {has} other {have}} no mobile number, so they get an email. | |
| `inv.theyGet` | They get | Above the words of the invite |
| `inv.sms` | {company} has invited you to {product} to see your {L:shifts}. Join: {domain}/j/7KQ2 (expires {day}) | MSG-01 text message |
| `inv.mail` | {company} has invited you to {product} | MSG-01 email subject |
| `inv.oldEnds` | The link they have now stops working. | |
| `inv.send` | Send invite | |
| `inv.sendMany` | Send {n} invites | |
| `inv.sending` | Sending… | |
| `inv.sent` | Invite sent to {name}. It ends on {day}. | |
| `inv.sentMany` | {n} invites sent. They end on {day}. | |
| `inv.failed` | The invite wasn’t sent | |
| `inv.takeBack.do` | Take back invite | |
| `inv.takeBack.title` | Take back {name}’s invite? | |
| `inv.takeBack.text` | The link stops working. {name} isn’t told, and you can invite them again. | |
| `inv.takeBack.keep` | Keep invite | |
| `inv.takeBack.doing` | Taking it back… | |
| `inv.takeBack.done` | {name}’s invite no longer works. | |
| `deact.do` | Deactivate | |
| `deact.title` | Deactivate {name}? | |
| `deact.text` | {name} is signed out within a minute and can’t be put on the {L:schedule}. Past {L:shifts} and records stay. An invite brings them back. | |
| `deact.drafts` | {n, plural, one {Their # draft {L:shift} stays, with nobody in it.} other {Their # draft {L:shifts} stay, with nobody in them.}} | |
| `deact.keep` | Keep active | |
| `deact.doing` | Deactivating… | |
| `deact.done` | {name} is deactivated. | |
| `deact.blocked.title` | {name} still has {n, plural, one {# published {L:shift}} other {# published {L:shifts}}} | |
| `deact.blocked.text` | Give {n, plural, one {it} other {them}} to someone else first, then deactivate {name}. | |
| `deact.blocked.do` | Open {L:schedule} | |
| `deact.anotherSite` | Another {L:site} | To a [manager], for a [site] that isn't theirs |
| `deact.notYours` | Also works at another {L:site}. Ask an owner or admin. | Why a [manager] can't |
| `site.add.do` | Add {L:site} | Button and panel title |
| `site.edit` | Edit {L:site} | Panel title |
| `site.show` | Show | Name of the switch |
| `site.people` | {n, plural, one {# person} other {# people}} | Under a name on a phone |
| `site.first.title` | Add your first {L:site} | New [company] |
| `site.first.text` | Every {L:shift} happens at a {L:site}, so that comes first. | New [company] |
| `site.first.do` | Add {L:site} | New [company] |
| `site.noneYours.title` | No {L:sites} yet | A [manager] with none |
| `site.noneYours.text` | An owner or admin gives you the ones you manage. | A [manager] with none |
| `site.sec.details` | Details | Heading |
| `site.now` | Scheduled now | Heading. From the [schedule], since nobody clocks in before Release 3 |
| `site.now.n` | {n, plural, one {# {L:worker}} other {# {L:workers}}} | |
| `site.now.none` | Nobody | |
| `site.now.until` | until {time} | After a name |
| `site.now.more` | {names} and {n} more | More than two |
| `site.now.fill` | {n} to fill now | Places nobody has in a [shift] that has started |
| `site.now.next` | Next: {when}, {time} | When nobody is there now |
| `site.next` | Next {L:shifts} | Heading, on a [client]’s page too. The first eight |
| `site.later` | To fill later | Heading under the next [shifts]: up to three places nobody has |
| `site.next.more` | And {n} more {day}. | When the last day shown has more |
| `site.openSchedule` | Open {L:schedule} | |
| `site.seeAll` | See all {n} | |
| `site.noPeople.title` | Nobody works here yet | |
| `site.noPeople.old` | Nobody works here | An archived [site] |
| `site.noPeople.text` | Add someone, or give this {L:site} to someone you have. | |
| `site.f.name` | Name | |
| `site.f.address` | Address | |
| `site.f.postcode` | Postcode | |
| `site.f.eircode` | Eircode | A [company] in Ireland |
| `site.f.zone` | Time zone | |
| `site.f.zoneNow` | {time} there now | |
| `site.f.zoneHelp` | {L:shift} times here are shown in this time zone. | Tooltip |
| `site.f.zoneSearch` | Search cities | |
| `site.f.positions` | {L:positions} used here | |
| `site.f.noManagers` | Nobody can manage it yet. Give someone Manager access first. | |
| `site.f.noPositions` | No {L:positions} yet. Add them in Settings. | |
| `site.err.name` | Enter a name | |
| `site.err.taken` | You already have a {L:site} called {name} | |
| `zone.title` | Move {site} to another time zone? | |
| `zone.text` | {n, plural, one {# {L:shift} ahead changes} other {# {L:shifts} ahead change}} from {from} to {to} time. | |
| `zone.ask` | What should stay the same? | |
| `zone.clock` | The clock times | |
| `zone.clockText` | A {time} start stays {time}, in the new time zone. | |
| `zone.moment` | The exact moments | |
| `zone.momentText` | A {time} start becomes {other} in {city}. | |
| `zone.published` | {n, plural, one {# of them is published. It shows} other {# of them are published. They show}} as “Changed, not published” until you publish again. | |
| `zone.stuck` | {n, plural, one {# {L:shift} has} other {# {L:shifts} have}} to be moved first | |
| `zone.stuckWhy` | Move those first, or keep the exact moments | Why the button can't be used |
| `zone.missing` | {when} doesn’t exist in {city}: the clocks go forward. | |
| `zone.twice` | {when} happens twice in {city}: the clocks go back. | |
| `zone.clash` | {name} would work two at once on {when}. | |
| `zone.do` | Change time zone | |
| `zone.done` | {site} saved. {n, plural, one {# {L:shift}} other {# {L:shifts}}} changed. | |
| `cli.add.do` | Add {L:client} | Button and panel title |
| `cli.edit` | Edit {L:client} | Panel title |
| `cli.first.title` | Add your first {L:client} | |
| `cli.first.text` | Then choose which of your {L:sites} are theirs. | |
| `cli.first.do` | Add {L:client} | |
| `cli.sites` | {n, plural, one {# {L:site}} other {# {L:sites}}} | |
| `cli.noSites` | No {L:sites} yet | |
| `cli.noSitesText` | Add one, or choose this {L:client} on a {L:site} you have. | |
| `cli.week` | {n, plural, one {# {L:shift}} other {# {L:shifts}}} this week | Under a [site], when the [client] has more than one |
| `cli.weekNone` | No {L:shifts} this week | |
| `cli.sec.contact` | Contact | Heading |
| `cli.f.name` | Name | |
| `cli.f.contact` | Contact name | |
| `cli.f.email` | Email | |
| `cli.f.phone` | Phone | |
| `cli.choose` | Choose {L:client} | |
| `cli.search` | Search {L:clients} | |
| `cli.new.do` | Add new {L:client} | At the end of the list |
| `cli.new.name` | New {L:client}’s name | |
| `cli.new.list` | Choose from the list | |
| `cli.err.name` | Enter a name | |
| `cli.err.taken` | You already have a {L:client} called {name} | |
| `cli.err.choose` | Choose a {L:client} | |
| `pos.add.do` | Add {L:position} | Button and panel title |
| `pos.edit` | Edit {L:position} | Panel title |
| `pos.first.title` | Add your first {L:position} | |
| `pos.first.text` | The jobs you fill on each {L:shift}. | |
| `pos.first.do` | Add {L:position} | |
| `pos.everySite` | Every {L:site} | |
| `pos.sites` | {n} {L:sites} | |
| `pos.minutes` | {n} min | |
| `pos.f.name` | Name | |
| `pos.f.colour` | Colour on the {L:schedule} | |
| `pos.f.handover` | Handover | |
| `pos.f.minutes` | minutes | After the number |
| `pos.f.handoverHelp` | Time one person overlaps with the next. It’s paid, and left out of {L:client} hours. | Tooltip |
| `pos.f.handoverHelpNone` | Time one person overlaps with the next. It’s paid. | Tooltip, with [clients] off |
| `pos.f.sites` | {L:sites} that use it | |
| `pos.hue.teal` | Teal | |
| `pos.hue.violet` | Violet | |
| `pos.hue.sky` | Sky | |
| `pos.hue.magenta` | Magenta | |
| `pos.hue.petrol` | Petrol | |
| `pos.hue.brown` | Brown | |
| `pos.hue.orchid` | Orchid | |
| `pos.hue.graphite` | Graphite | |
| `pos.hue.plum` | Plum | |
| `pos.hue.grape` | Grape | |
| `pos.err.name` | Enter a name | |
| `pos.err.taken` | You already have a {L:position} called {name} | |
| `pos.err.handover` | Enter minutes from 0 to 60 | |
| `arch.do` | Archive | |
| `arch.title` | Archive {name}? | |
| `arch.site.text` | It leaves every list you choose from. Past {L:shifts} and records still show it. You can’t bring it back. | |
| `arch.client.text` | It leaves every list you choose from. Past records still show it. You can’t bring it back. | |
| `arch.position.text` | It can’t be given to anyone else, and past {L:shifts} still show it. You can’t bring it back. | |
| `arch.position.held` | {n, plural, one {# person has it and keeps} other {# people have it and keep}} it. | |
| `arch.blocked.title` | {name} can’t be archived yet | |
| `arch.site.blocked` | {n, plural, one {# {L:shift} is} other {# {L:shifts} are}} still planned there. Move or remove {n, plural, one {it} other {them}} first. | |
| `arch.client.blocked` | {names} still {n, plural, one {belongs} other {belong}} to it. Archive {n, plural, one {it} other {them}} or choose another {L:client} first. | |
| `arch.keep` | Keep | |
| `arch.doing` | Archiving… | |
| `arch.done` | {name} archived | |
| `set.title` | Settings | |
| `set.company.title` | Company | |
| `set.company.subOn` | You staff {L:sites} for {L:clients} | |
| `set.company.subOff` | How you work | |
| `set.positions.none` | None yet | |
| `set.clients.title` | {L:clients} | Heading |
| `set.clients.name` | We staff {L:sites} for {L:clients} | Switch |
| `set.clients.text` | Each {L:site} belongs to one {L:client}. | |
| `set.clients.which` | Which {L:client} is each {L:site} for? | |
| `set.clients.whichText` | Once this is on, every {L:site} belongs to one. | |
| `set.clients.turnOn` | Turn on | |
| `set.clients.turningOn` | Turning on… | |
| `set.clients.on` | {L:clients} are on | |
| `set.clients.offTitle` | Turn off {L:clients}? | |
| `set.clients.offText` | {n, plural, one {Your # {L:client} is} other {Your # {L:clients} are}} hidden, not deleted. They come back if you turn this on again. | |
| `set.clients.keep` | Keep on | |
| `set.clients.turnOff` | Turn off | |
| `set.clients.turningOff` | Turning off… | |
| `set.clients.off` | {L:clients} are off | |

## 9. Checks

In the browser (910 checks on the prototype, in Chromium, and all pass). Each rule in section 4 is checked on the screen, in both [companies]' words. Also every state in section 5; adding, changing, inviting and archiving by mouse and by keyboard; spoken names; widths from 320 to 1920; axe on every state. The figures on the pages of one person, [site] and [client] are checked against the [schedule]'s own data.

## 10. What it was drawn from

Mobbin research, 23 December 2026, web. Each is a reference for a principle, not a layout.

- [ClickUp](https://mobbin.com/screens/443b32f9-164a-4134-890a-1f1f077db43c), [Square](https://mobbin.com/screens/061864d2-cf26-4ae7-9ef9-4a5abc7c9cf1): one list of people, with access beside the name.
- [Square, one person](https://mobbin.com/screens/8958b061-bdcd-4afa-b1e7-49f8cbf321dd): the list stays in view behind a person's details.
- [Contra](https://mobbin.com/screens/47536f9e-ab8b-4203-96e0-899a3f270556), [folk](https://mobbin.com/screens/394bd1aa-b929-4fd3-acd7-dd98c5b22f15): adding in a side panel.
- [Attio](https://mobbin.com/screens/875fe7d7-a2e0-4521-bfc8-78a654b163d9): several picked at once, with what can be done to them in one place.
- [Rover](https://mobbin.com/screens/07475354-e57e-45b7-b108-1f6d88a2143b): what still blocks a removal, listed.
- [Canva](https://mobbin.com/screens/d782843b-ad58-40dd-a072-f6359d0ad1fe): each kind of access explained where it's chosen.
