# Workforce scheduling — notification spec

Dec 16, 2026 · @Michael

## Purpose

This spec sets every message the product sends: what triggers it, who gets it, on which channel, and the exact words. It lists 63 messages, MSG-01 to MSG-63.

- Agents build each template word for word from this spec. A ticket that adds or changes a message updates this spec in the same pull request.
- PRD section 11 sets the channel rules and PRD Appendix A is the short list. Where either differs from this spec, this spec wins.
- Tests are named with the message ID, for example `it('MSG-07 sends one combined message per publish')`.
- Examples use the seed companies from the test plan. Harbour Guard Security uses the Security preset (Officer, Supervisor, Duty, Uncovered duty, Book on). Meadowbrook Care uses the Care preset (Staff member, Shift lead, Unit, Vacant shift, Sign in). Chidi Okafor works for both.
- `{product}` stands for the product name, which is not chosen yet. `{domain}` stands for the sending domain, `getokwa.com`.

## Rules every message follows

Every message names the company, uses the company's labels, shows times in the site's zone and carries nothing sensitive.

1. **Company first.** A push title is always `{company_short}`. Every SMS starts with `{company_short}:`, except contact-change notices, which belong to the person rather than a company. Emails from a company come from "{company} via {product}". This is how Chidi Okafor tells Harbour Guard from Meadowbrook Care.
2. **Labels, never fixed words.** Templates use label tokens (section Placeholders), never Worker, Shift, Site and so on. A label appears only as a noun or a base-form verb ("Tap to {L:clock\_in}" gives "Tap to book on"). Never conjugate a label ("booked on") or add an "s" to it; counts use the plural form. Never put "a" or "an" before a label, since the right one depends on the company's word; use "the", "their" or a number instead.
3. **Site time, no relative words.** Shift times show in the site's time zone with its abbreviation, in the recipient's 12 or 24-hour setting: "Tue 9 Feb, 18:00-06:00 GMT". Never "today", "tonight" or "tomorrow", because a message can be read hours later or in another zone.
4. **Nothing sensitive.** No push, SMS, email subject or email body contains an absence category, absence note, sensitive time-off type, a worker's free-text note or pay. The message links to the screen, where access grants apply.
5. **Colleague names follow colleague visibility.** Where colleague visibility (ACC-11) hides names from workers, a worker's message says "a colleague" instead of `{person}`. Managers always see names.
6. **Length.** A push title is up to 30 characters. A push body aims for 120 characters and never exceeds 150; an email subject aims for 60 and never exceeds 78; an SMS never exceeds 160. When a filled message is over its limit, values are shortened in this order until it fits: site, position, people's names (to first name and initial), qualification, client. None is cut below 12 characters, and a cut ends with "…" ("..." in SMS). A first name and initial can be shorter than that by itself. If the message is still too long, its end is cut the same way.
7. **SMS is one segment.** At most 160 characters after filling, in the GSM-7 character set only. Accented letters are converted to plain ones (Zieliński becomes Zielinski), dashes and curly quotes to plain ones. One letter outside GSM-7 switches the whole text to a format that fits only 70 characters, which doubles or triples the cost. A filled SMS that is too long is shortened by rule 6.
8. **One link, one purpose.** Every message links to the screen it is about: the app screen from Release 5, the web page before that. SMS links are short links on `{domain}`, valid until the thing they point to ends. Opening a link never accepts, approves or declines anything without a signed-in session.
9. **Tone.** Plain, second person, present tense, sentence case, UK English. No exclamation marks, emoji or blame ("Your {L:shift} started at 18:00", not "You are late").
10. **One message per event.** At most one message per event, channel and recipient, even when a job retries. A publish sends each worker one combined message (PRD 11).
11. **Mandatory messages** (column Can turn off = No) cannot be turned off. Everything else follows the person's preferences per category.
12. **Quiet hours.** Non-urgent messages wait out the recipient's quiet hours (default 22:00 to 07:00 in their own zone) and then go as one message per category. Urgent messages ignore quiet hours only for people who opted in.
13. **SMS limits.** SMS goes only to verified numbers, within the company's daily cap and country allow-list (PRD 21). The one exception is an invite (MSG-01), which still counts against both. Trial companies with no card on file send no SMS: those messages go by push and email instead.

## Channels by release

Push arrives in Release 5, but pilots start in Release 2. Until the app ships, every message the catalogue sends by push goes another way: urgent ones by SMS, the rest by email. The in-app inbox carries every message from Release 1.

| Release | Channels in use | Messages that start |
| --- | --- | --- |
| 0 Foundation | Email | MSG-03, 61 to 63 |
| 1 Run a rota | In-app inbox, email; SMS for invites | MSG-01, 04, 07 to 09, 43 to 48 |
| 2 Change a shift | SMS for urgent messages; preferences and quiet hours | MSG-10 to 16, 21 to 33, 49 |
| 3 Clock in | No new channel | MSG-34 to 42 |
| 4 Prove cover | No new channel | MSG-02, 17 to 20 |
| 5 Go mobile | Push; approve from a push | MSG-05, 06 |
| 6 Sell it | No new channel | MSG-50 to 59 |
| v1.1 | No new channel | MSG-60 |

Before Release 5:

- A push marked urgent in the catalogue goes by SMS. This covers cover offers, cover approvals, missed clock-in alerts to managers and the other urgent rows. Managers are few, so most of this cost is small; cover offers are the main SMS spend.
- Any other push goes by email.
- From Release 5, push replaces these substitutes. A message keeps email only where its row lists email itself.
- Email volume before the app is higher than after it. The Resend paid plan from the first pilot (technical decisions) covers it.

## Placeholders

Templates use two kinds of token: data tokens filled from the record, and label tokens filled from the company's labels (PRD 4).

| Token | Filled with | Harbour Guard example |
| --- | --- | --- |
| `{company}` | Company name, up to 30 characters | Harbour Guard Security |
| `{company_short}` | Company short name, up to 15 characters. A company setting; by default the name cut at a word | Harbour Guard |
| `{first_name}` | Recipient's first name, as this company knows them | Aoife |
| `{person}` | The person the message is about, full name | Sean Murphy |
| `{person2}` | A second person, in swaps | Liam O'Connor |
| `{actor}` | The person who made the change | Tomasz Nowak |
| `{site}` | Site name | Docklands Main Gate |
| `{client}` | Client name, only where the client layer is on | Docklands Retail Park |
| `{position}` | Position name | Door Supervisor |
| `{when}` | Shift date and time range in the site's zone | Tue 9 Feb, 18:00-06:00 GMT |
| `{date}` | Date | Tue 9 Feb |
| `{time}` | Time with zone | 18:00 GMT |
| `{range}` | Date range, with times for part days | Mon 15 Feb to Fri 19 Feb |
| `{period}` | Schedule or pay period | 8 Feb to 14 Feb |
| `{count}` | A number; nouns after it use the plural label unless it is 1 | 3 |
| `{qualification}` | Qualification type | PSA licence |
| `{expiry}` | Expiry date | Fri 12 Mar |
| `{distance}` | Distance from the site pin | 420 m |
| `{deadline}` | Date and time something must happen by | Mon 8 Feb, 17:00 GMT |
| `{code}` | Six-digit sign-in code | 482913 |
| `{link}` | Deep link, web link or short link to the screen | {domain}/s/Ab3dE7Gh |

Label tokens are written `{L:term}`. Lower case gives the label in lower case, a capital first letter raises the label's first letter and leaves the rest as the company typed it ("Wellbeing Specialist"), and a final "s" gives the plural form. Words in capitals, such as WBS, are never lowered.

| Token | Harbour Guard | Meadowbrook Care |
| --- | --- | --- |
| `{L:shift}`, `{L:Shift}`, `{L:shifts}` | duty, Duty, duties | shift, Shift, shifts |
| `{L:open_shift}`, `{L:open_shifts}` | uncovered duty, uncovered duties | vacant shift, vacant shifts |
| `{L:worker}` | officer | staff member |
| `{L:manager}` | supervisor | shift lead |
| `{L:site}` | site | unit |
| `{L:clock_in}`, `{L:clock_out}` | book on, book off | sign in, sign out |
| `{L:schedule}` | schedule | schedule |

The other labels follow the same pattern: `{L:client}`, `{L:position}`, `{L:availability}`, `{L:time_off}`, `{L:coverage}`, `{L:contract}`. The clock-out labels and plurals shown here are pending confirmation, as is their table in Appendix B of the PRD.

## Event catalogue

The product sends 63 messages, 8 of them urgent. Channels are as from Release 5; before it, urgent pushes go by SMS and other pushes by email (Channels by release). Every message except MSG-03, MSG-04 and MSG-61 to 63 also lands in the in-app inbox.

| ID | Message | To | Channels | Can turn off | Urgent | Release |
| --- | --- | --- | --- | --- | --- | --- |
| MSG-01 | Invite to join | Invited person | Email or SMS, as the admin chooses | No |  | 1 |
| MSG-02 | Client viewer invite | Client viewer | Email | No |  | 4 |
| MSG-03 | Sign-in code, after a password on a new device | Person signing in | Email (PRD D34: never SMS) | No |  | 0 |
| MSG-04 | Email or phone number changed | The person, at the old address or number | Email or SMS | No |  | 1 |
| MSG-05 | App set up on a new phone | Worker, their managers | Push, email | No |  | 5 |
| MSG-06 | Clock-in paused: phone's face or fingerprint settings changed | Worker, site managers | Push, email | No | Yes | 5 |
| MSG-07 | Schedule published or changed | Affected workers | Push, email | No |  | 1 |
| MSG-08 | Shift assigned to you | Worker | Push, email | No |  | 1 |
| MSG-09 | Shift removed or given to someone else | Worker | Push, email | No |  | 1 |
| MSG-10 | Shift reminder, 25 hours before (NOT-10) | Worker | Push | No |  | 2 |
| MSG-11 | Open shift posted | Eligible workers | Push | Yes |  | 2 |
| MSG-12 | Open shift requested | Site managers | Push, email | Yes |  | 2 |
| MSG-13 | Claims ready to confirm | Site managers | Push, email | No |  | 2 |
| MSG-14 | Pickup or release over the limit | Site managers | Push | No |  | 2 |
| MSG-15 | Open shift request approved or declined | Worker | Push | Yes |  | 2 |
| MSG-16 | Open shift unfilled at start | Site managers | Push, SMS | No | Yes | 2 |
| MSG-17 | Cover offer | Ranked eligible workers, in waves | Push; SMS from wave 3, or from wave 1 when the shift starts within 2 hours | Yes | Yes | 4 |
| MSG-18 | Cover accepted, needs approval | Site managers; after 15 minutes the next manager, then an admin | Push | No | Yes | 4 |
| MSG-19 | Cover found | Site managers | Push | Yes |  | 4 |
| MSG-20 | Cover not found | Site managers | Push, SMS | No | Yes | 4 |
| MSG-21 | Can't make it requested | Site managers | Push, email | Yes, except in Needs manager approval mode |  | 2 |
| MSG-22 | Can't make it approved, declined or cancelled | Worker | Push, email | No |  | 2 |
| MSG-23 | Your shift was taken by a colleague | Original worker | Push | No |  | 2 |
| MSG-24 | Shift still uncovered before start | Worker, site managers | Push, SMS | No | Yes | 2 |
| MSG-25 | Absence reported | Site managers | Push, SMS | No | Yes | 2 |
| MSG-26 | Absence recorded for you | Worker | Push, email | No |  | 2 |
| MSG-27 | Swap proposed to you | Colleague | Push | Yes |  | 2 |
| MSG-28 | Swap needs approval | Site managers | Push | Yes |  | 2 |
| MSG-29 | Swap confirmed | Both workers | Push, email | No |  | 2 |
| MSG-30 | Swap declined or expired | Worker who proposed it | Push | No |  | 2 |
| MSG-31 | Time off requested | Site managers | Push, email | Yes |  | 2 |
| MSG-32 | Time off approved or declined | Worker | Push, email | No |  | 2 |
| MSG-33 | Approved time off withdrawn | Site managers | Push, email | Yes |  | 2 |
| MSG-34 | Missed clock-in | Worker | Push | No |  | 3 |
| MSG-35 | Shift not started | Site managers | Push | No | Yes | 3 |
| MSG-36 | Missed clock-out | Worker | Push | No |  | 3 |
| MSG-37 | Attendance flag: outside site, location not confirmed, unscheduled time | Site managers | In-app | Yes |  | 3 |
| MSG-38 | Daily attendance summary | Site managers | Email | Yes |  | 3 |
| MSG-39 | Your clock times were corrected | Worker | Push | No |  | 3 |
| MSG-40 | Correction disputed | Manager who corrected | Push, email | No |  | 3 |
| MSG-41 | Timesheets ready for approval | Site managers | Email | Yes |  | 3 |
| MSG-42 | Calendar sync paused | Worker | Push, email | No |  | 3 |
| MSG-43 | Qualification expiring, 30 and 7 days before | Worker; admins in a daily digest | Push, email | No |  | 1 |
| MSG-44 | Qualification expired | Worker, admins, managers of affected shifts | Push, email | No |  | 1 |
| MSG-45 | Renewal waiting for a check | Admins, except the one who uploaded it | Push, email | No |  | 1 |
| MSG-46 | Renewal checked | Worker | Push, email | No |  | 1 |
| MSG-47 | Import finished or failed | Admin who ran it | Email, in-app | No |  | 1 |
| MSG-48 | Export ready | Person who asked for it | Email, in-app | No |  | 1 |
| MSG-49 | SMS allowance at 80% and 100% | Owner, admins | Email, in-app | No |  | 2 |
| MSG-50 | Trial ending | Owner | Email | No |  | 6 |
| MSG-51 | Payment failed | Owner, admins | Email | No |  | 6 |
| MSG-52 | Company is read-only | Owner, admins | Email | No |  | 6 |
| MSG-53 | Suspension coming | Owner | Email | No |  | 6 |
| MSG-54 | Subscription cancelled | Owner | Email | No |  | 6 |
| MSG-55 | Support session started | Owner, admins | Email, in-app | No |  | 6 |
| MSG-56 | Support session needs your approval | Owner | Email | No |  | 6 |
| MSG-57 | Timesheet period unlocked by support | Owner | Email | No |  | 6 |
| MSG-58 | Sub-processor change notice | Owner | Email | No |  | 6 |
| MSG-59 | Personal data request due | Admins | Email | No |  | 6 |
| MSG-60 | Monthly client report | Client viewers | Email | Yes |  | v1.1 |
| MSG-61 | Sign-up code | Person signing up | Email | No |  | 0 |
| MSG-62 | Password reset code | Person resetting a password | Email | No |  | 0 |
| MSG-63 | You already have an account | The person whose address was used to sign up again | Email | No |  | 0 |

Not in this spec: announcements (NOT-09, v1.1), whose wording the company writes.

## Wording: account and sign-in

These messages reach people before they use the product, or protect their account. A push title is always `{company_short}`; a dash means the message has no such channel.

| ID | Push body | SMS | Email subject | Opens |
| --- | --- | --- | --- | --- |
| MSG-01 | — | {company\_short} has invited you to {product} to see your {L:shifts}. Join: {link} (expires {date}) | {company} has invited you to {product} | Invite page: verify email or phone, confirm name |
| MSG-02 | — | — | {L:Coverage} for {client} shared with you | Client portal sign-up |
| MSG-03 | — | — | {code} is your {product} sign-in code | Nothing; the code is typed in. A link in the safety line opens Reset your password |
| MSG-04 | — | {product}: the mobile number on your account was changed. If this wasn't you, contact your employer now. | Your {product} email address was changed | Account security page |
| MSG-05 worker | {product} is set up on this phone. Your old phone is signed out. | — | {product} was set up on a new phone | Your devices |
| MSG-05 managers | {person} set up the app on a new phone. Nothing to do unless you didn't expect it. | — | — | The person's devices |
| MSG-06 worker | {L:Clock\_in} is paused: this phone's face or fingerprint settings changed. Ask your {L:manager} to approve it again. | — | {L:Clock\_in} paused on your phone | Help page for this block |
| MSG-06 managers | {person} can't {L:clock\_in} until you approve their phone again. Its face or fingerprint settings changed. | — | Approve {person}'s phone so they can {L:clock\_in} | Device approval, with Approve |

Notes:

- MSG-01 goes by the channel the admin picks when inviting. The invite is single-use, bound to that email or number, and expires after 7 days (PRD 5.7). The email ends: "If you weren't expecting this, you can ignore it."
- MSG-02 says the viewer will see only {client}'s sites.
- MSG-03 is worded in full below, under Sign-in code email. The code also goes in the subject, so it shows in the inbox list without opening the email.
- MSG-61 to MSG-63 are worded in full below, under Sign-up and password reset emails.
- The internal test message is not one of the 63. It exists for the exit check of epic 0.6 and is sent only on staging, by hand (`docs/runbooks/environments.md`, Email and SMS). By email. Subject: "Test message: {L:shift} at {site}, {date}". First line: "This is a test for {first_name}: the {L:shift} at {site}, {when}. Nothing to do." Details: {L:Site}, {L:Position}, When, Who. Button: "View {L:schedule}". Footer reason: "You can't turn this off because only the product's own team sends it."
- MSG-04 goes to the old address or number, so a person whose account was taken over still hears about it.
- Example, MSG-06 to an officer at Harbour Guard: "Book on is paused: this phone's face or fingerprint settings changed. Ask your supervisor to approve it again."

### Sign-in code email

Sent by R0-10. The words are the designer's (`docs/design/components.md`, section 45). Both founders agreed them on 29 December 2026. The parts come in this order, in HTML and in plain text.

| Part | MSG-03 Sign-in code |
| --- | --- |
| Subject | {code} is your {product} sign-in code |
| Preview | It expires in 10 minutes. Never share it. |
| First line | {code} is your {product} sign-in code. It expires in 10 minutes. Never share it. |
| The code | {code} |
| Safety line | Didn't just enter your password? Someone else may know it. Reset your password now. "Reset your password" is a link. In plain text: Didn't just enter your password? Someone else may know it. Reset your password now: {link} |
| Footer | You got this email because someone asked to sign in to {product} with this address. You can't turn these emails off, because they keep your account safe. Replies to this address aren't read. |

The link opens the web app's Reset your password page and holds no token. The safety line never says to ignore the email, because the code is sent only after the right password: if it wasn't the person, someone else knows their password.

### Sign-up and password reset emails

Sent by R0-09. The words are the designer's (`docs/design/components.md`, section 45), as the founders chose on 25 December 2026. The parts of each email come in this order, in HTML and in plain text.

| Part | MSG-61 Sign-up code | MSG-62 Password reset code |
| --- | --- | --- |
| Subject | {code} is your {product} sign-up code | {code} is your {product} password reset code |
| Preview | It expires in 10 minutes. Never share it. | It expires in 10 minutes. Never share it. |
| First line | {code} is your {product} sign-up code. It expires in 10 minutes. Never share it. | {code} is your {product} password reset code. It expires in 10 minutes. Never share it. |
| The code | {code} | {code} |
| Safety line | Didn't create an account? You can ignore this email. Nothing happens unless the code is used. | Didn't ask for this? You can ignore this email, and your password won't change. |
| Footer | You got this email because someone created an account on {product} with this address. Replies to this address aren't read. | You got this email because someone asked to reset the password for this account on the sign-in page. Replies to this address aren't read. |

| Part | MSG-63 You already have an account |
| --- | --- |
| Subject | You already have an account on {product} |
| Preview | Someone tried to make a new account with this address. |
| Title | You already have an account |
| Text | Someone tried to create an account on {product} with {email}. This address already has one, so nothing new was made. |
| Second paragraph | If it was you, sign in with the button below. In plain text: If it was you, sign in with this link: |
| Button | Sign in. It opens the web app's sign-in page, and the link holds no token |
| Link line | If the button doesn't work, copy this link into your browser: |
| Safety line | Wasn't you? You can ignore this email. Your account hasn't changed. |
| Footer | You got this email because someone tried to create an account on {product} with this address. Replies to this address aren't read. |

`{email}` is the address the email goes to. Until the product has a name, `{product}` is "Shift Scheduler", from one setting: `product` in `apps/api/src/resources/en.json`. An address with no account gets no MSG-62. The page says the same either way, so it never shows who has an account.

## Wording: schedule and shifts

A publish sends each worker one message (MSG-07). MSG-08 and MSG-09 are only for changes made outside a publish, such as a manager's reassign, split or release. Swaps, cover and open shifts use their own messages, so a worker never gets two messages for one change.

| ID | Push body | Email subject | Opens |
| --- | --- | --- | --- |
| MSG-07 first publish | Your {L:schedule} for {period} is out: {count} {L:shifts}, first on {when}. | Your {L:schedule} for {period} | My schedule for that period |
| MSG-07 changes | {count} changes to your {L:shifts} from {date}. Tap to see what changed. | Changes to your {L:shifts} from {date} | My schedule, changes highlighted |
| MSG-08 | New {L:shift}: {position} at {site}, {when}. | New {L:shift} on {date} | The shift |
| MSG-09 | You're no longer on the {L:shift} at {site}, {when}. | {L:Shift} on {date} removed from your {L:schedule} | My schedule |
| MSG-10 | Reminder: {position} at {site}, {when}. | Reminder: {L:shift} at {site} on {date} | The shift, with the site address and a map link |

Notes:

- MSG-07's email lists every affected shift, each marked New, Changed (old time, then new time) or Removed.
- Every phrase with a count has a singular and a plural version, for words that are not labels too: "1 change to your duty", "3 changes to your duties".
- MSG-10 goes 25 hours before every shift, and workers can't turn it off (NOT-10). That is one hour before the default Can't make it cutoff (PRD 7.2), so a worker who can't go still has that option. If that moment falls in the worker's quiet hours, it goes just before their quiet hours begin, so it never arrives after the cutoff. A shift assigned or picked up less than 25 hours before it starts gets no reminder, because the message that gave it to them already says when it is. Reminders due within the same hour for one worker go as one message.
- Example, MSG-07 to Sean Murphy: "Your schedule for 8 Feb to 14 Feb is out: 4 duties, first on Mon 8 Feb, 18:00-06:00 GMT."

## Wording: open shifts and cover

Open shift and cover messages ask someone to act, so each names the position, site and time, and opens straight on the action. Every row has an email subject, because push-only rows go by email before Release 5.

| ID | Push body | SMS | Email subject | Opens |
| --- | --- | --- | --- | --- |
| MSG-11 manager approves | {L:Open\_shift} at {site}: {position}, {when}. Tap to request it. | — | {L:Open\_shift} at {site} on {date} | The open shift, with Request |
| MSG-11 first claim wins | {L:Open\_shift} at {site}: {position}, {when}. First to claim it gets it. | — | {L:Open\_shift} at {site} on {date} | The open shift, with Claim |
| MSG-11 collect then rank | {L:Open\_shift} at {site}: {position}, {when}. Apply by {deadline}. | — | {L:Open\_shift} at {site} on {date} | The open shift, with Apply |
| MSG-11 several | {count} {L:open\_shifts} at {site} from {date}. Tap to see them. | — | {count} {L:open\_shifts} at {site} | Open shifts at that site |
| MSG-12 | {person} asked for the {L:open\_shift} at {site}, {when}. {count} requests so far. | — | {person} asked for the {L:open\_shift} on {date} | The open shift, requests ranked; Approve and Decline |
| MSG-13 | {count} applied for {site}, {when}. Confirm by {deadline} or the top pick gets it. | — | Confirm who gets the {L:open\_shift} on {date} | The ranked claims, with Confirm |
| MSG-14 pickup | {person} has used {used} of {limit} pickups this week and asked for {site}, {when}. Approve or decline. | — | Approval needed: {person} is over the pickup limit | The request, with the count |
| MSG-14 release | {person} has used {used} of {limit} releases in 30 days and asked to release {site}, {when}. Approve or decline. | — | Approval needed: {person} is over the release limit | The request, with the count |
| MSG-15 approved | You got it: {position} at {site}, {when}. | — | You got the {L:shift} on {date} | The shift |
| MSG-15 not given | The {L:open\_shift} at {site}, {when} went to someone else. | — | {L:Open\_shift} on {date} went to someone else | Other open shifts |
| MSG-16 | Nobody has taken the {L:open\_shift} at {site}. It started at {time}. | {company\_short}: nobody is on the {L:open\_shift} at {site}, started {time}. {link} | Unfilled: {site}, started {time} | The shift, with Find cover |
| MSG-17 | Can you cover? {position} at {site}, {when}. Tap to accept. | {company\_short}: can you cover {position} at {site}, {when}? Accept: {link} | Cover needed at {site}, {date} | The offer: Accept, Accept part (where split cover is on), Decline |
| MSG-18 | {person} accepted the {L:shift} at {site}, {when}. Approve? | {company\_short}: {person} accepted cover for {site}, {when}. Approve: {link} | Approve cover: {person} for {date} | The acceptance, with Approve and Decline |
| MSG-18 passed on | Passed to you after 15 minutes: {person} accepted {site}, {when}. Approve? | {company\_short}: passed to you. {person} accepted cover for {site}, {when}. Approve: {link} | Approve cover: {person} for {date} | As above |
| MSG-19 | Covered: {person} is taking {site}, {when}. | — | Covered: {site}, {date} | The shift |
| MSG-19 part | Part covered: {person} takes {part}. The rest is still open and the search goes on. | — | Part covered: {site}, {date} | The shift, open part shown |
| MSG-20 | No cover found for {site}, {when}. {count} asked, nobody accepted. | {company\_short}: no cover found for {site}, {when}. {count} asked. {link} | No cover found: {site}, {date} | The shift: who was asked, reassign options |
| MSG-20 nobody eligible | No cover search for {site}, {when}: nobody is eligible. | {company\_short}: no one is eligible to cover {site}, {when}. {link} | No cover possible: {site}, {date} | The shift, with the reason |

Notes:

- `{used}` and `{limit}` are the pickup or release count and the limit (PRD 7.7); `{part}` is the accepted part, such as 18:00-22:00.
- With First claim wins, the person who claimed sees the result on screen and gets no MSG-15.
- When an open shift or offer is filled, the others asked get no new message. Their inbox item and offer screen show "Filled", and an old SMS link opens "Already filled, thank you" (PRD 14).
- MSG-18 passes to the next manager after 15 minutes without an answer, then to an admin (PRD 21, A7).
- Example, MSG-17 by SMS from Harbour Guard: "Harbour Guard: can you cover Door Supervisor at Docklands Main Gate, Tue 9 Feb, 18:00-06:00 GMT? Accept: {link}" is about 140 characters, one segment.

## Wording: can't make it, absence, swaps and time off

These messages never carry a reason, absence category, time-off type or note, even to managers; the screen they open shows those to people with the grant.

| ID | Push body | SMS | Email subject | Opens |
| --- | --- | --- | --- | --- |
| MSG-21 stay responsible | {person} can't make {site}, {when}. Cover is being sought; they stay on it until someone takes it. | — | {person} can't make {date} | The request |
| MSG-21 needs approval | {person} asked to be released from {site}, {when}. Approve or decline. | — | Release request: {person}, {date} | The request, with Approve and Decline |
| MSG-21 instant release | {person} released {site}, {when}. It's open now. | — | {person} released {date} | The open shift |
| MSG-22 approved | Approved: {site}, {when} is open for cover. You stay on it until someone takes it. | — | Release approved for {date} | The shift |
| MSG-22 declined | Not approved: you're still on {site}, {when}. | — | Release not approved for {date} | The shift |
| MSG-22 cancelled | Your request for {date} was cancelled because the {L:shift} changed. Check the new time and ask again if you need to. | — | Your request for {date} was cancelled | The shift |
| MSG-23 | {person} is taking your {L:shift} at {site}, {when}. It's off your {L:schedule}. | — | Your {L:shift} on {date} is covered | My schedule |
| MSG-24 worker | Nobody has taken {site}, {when} yet. You're still on it. | {company\_short}: nobody has taken your {L:shift} at {site}, {when}. You're still on it. {link} | Still uncovered: {site}, {date} | The shift |
| MSG-24 managers | {person}'s {L:shift} at {site}, {when} is still uncovered. They're still on it. | {company\_short}: {person}'s {L:shift} at {site}, {when} is still uncovered. {link} | Still uncovered: {site}, {date} | The shift, with Find cover |
| MSG-25 | {person} is absent from {site}, {when}. The {L:shift} is open; cover finding has started. | {company\_short}: {person} is absent from {site}, {when}. Cover finding started. {link} | Absence: {person}, {date} | The open shift |
| MSG-25 no automatic cover | {person} is absent from {site}, {when}. The {L:shift} is open. | {company\_short}: {person} is absent from {site}, {when}. The {L:shift} is open. {link} | Absence: {person}, {date} | The open shift, with Find cover |
| MSG-26 | {actor} recorded you as absent for {site}, {when}. | — | Absence recorded for {date} | The shift |
| MSG-27 trade | {person} wants to swap: their {when} for your {when2}. | — | {person} proposed a swap | The swap, with Accept and Decline |
| MSG-27 give | {person} offered you their {L:shift}: {position} at {site}, {when}. | — | {person} offered you their {L:shift} on {date} | The swap, with Accept and Decline |
| MSG-28 | {person} and {person2} agreed a swap for {date}. Approve or decline. | — | Approve swap: {person} and {person2} | The swap, with Approve and Decline |
| MSG-29 receiving | Swap confirmed. Your {L:schedule} now has {position} at {site}, {when}. | — | Swap confirmed for {date} | My schedule |
| MSG-29 giving | Swap confirmed. {site}, {when} is off your {L:schedule}. | — | Swap confirmed for {date} | My schedule |
| MSG-30 declined | {person} declined your swap for {date}. Your {L:shifts} stay as they were. | — | Swap for {date} isn't going ahead | My schedule |
| MSG-30 not approved | Your swap with {person} for {date} wasn't approved. Your {L:shifts} stay as they were. | — | Swap for {date} isn't going ahead | My schedule |
| MSG-30 expired | Your swap for {date} expired unanswered. Your {L:shifts} stay as they were. | — | Swap for {date} isn't going ahead | My schedule |
| MSG-31 | {person} asked for {L:time\_off}: {range}. It overlaps {count} of their {L:shifts}. | — | {L:Time\_off} request: {person}, {range} | The request, with Approve and Decline |
| MSG-32 approved | {L:Time\_off} approved: {range}. | — | {L:Time\_off} approved: {range} | The request |
| MSG-32 declined | {L:Time\_off} not approved: {range}. Tap to see why. | — | {L:Time\_off} not approved: {range} | The request, with the manager's note |
| MSG-33 | {person} withdrew approved {L:time\_off} for {range}. {L:Shifts} released for it are not restored. | — | {L:Time\_off} withdrawn: {person}, {range} | The person's shifts in that range |

Notes:

- `{when2}` is the second shift in a trade, in the same format as `{when}`.
- MSG-31 drops its second sentence when the request overlaps no shifts.
- When a manager records an absence for a worker, MSG-25 goes to the site's other managers, not the one who recorded it, and the worker gets MSG-26.
- A swap offer expires at the start of the earlier shift (PRD 7.4); the email and the swap screen show that deadline.
- Example, MSG-25 by SMS from Meadowbrook Care: "Meadowbrook: Fatima Begum is absent from Riverside Lodge, Wed 10 Feb, 20:00-08:00 GMT. Cover finding started. {link}"

## Wording: attendance and clock-in

Attendance messages avoid conjugating the clock-in label: they say a shift "started" or "ended" and use the label only as "Tap to {L:clock\_in}". Managers get one alert per missed start (MSG-35) and a daily summary for the rest (MSG-38).

| ID | Push body | SMS | Email subject | Opens |
| --- | --- | --- | --- | --- |
| MSG-34 | Your {L:shift} at {site} started at {time}. Tap to {L:clock\_in}, or tell your {L:manager} if you can't. | — | Your {L:shift} at {site} started at {time} | The clock screen |
| MSG-35 | {person} hasn't started their {L:shift} at {site} ({time} start). Find cover for the rest of it? | Before Release 5 only: {company\_short}: {person} hasn't started their {L:shift} at {site} ({time} start). {link} | Not started: {person}, {site}, {time} | The shift: Find cover for the rest, {L:Clock\_in} for them with a reason, Mark absent |
| MSG-36 | Your {L:shift} at {site} ended at {time}. Tap to {L:clock\_out}. Until then your hours show as estimated. | — | {L:Clock\_out} missing for {date} | The clock screen |
| MSG-37 outside | {person}, {site}, {time}: Outside {L:site} ({distance}). | — | — (in daily summary) | The clock event |
| MSG-37 not confirmed | {person}, {site}, {time}: Location not confirmed. | — | — (in daily summary) | The clock event |
| MSG-37 unscheduled | {person}, {site}, {time}: Unscheduled time, {duration}. Approve or reject. | — | — (in daily summary) | The time record, with Approve and Reject |
| MSG-38 | — | — | Attendance for {date}: {count} to review | Attendance list for that day, filtered to items needing action |
| MSG-39 | {actor} corrected your times for {date} at {site}: now {new\_times}. Tap if you disagree. | — | Your times for {date} were corrected | The record, with the reason and I disagree |
| MSG-40 | {person} disagrees with your correction for {date}. Tap to read their note. | — | {person} disagrees with a correction for {date} | The record and the note |
| MSG-41 | — | — | Timesheets for {period} are ready to approve: {count} | Timesheets for that period |
| MSG-42 | Your calendar stopped updating. Tap to reconnect it. | — | Reconnect your calendar to keep your {L:shifts} in it | Calendar settings |

Notes:

- MSG-37 is an inbox item only, with no push or email of its own; MSG-38 gathers them.
- MSG-38 goes at 07:00 in the manager's zone, only when something needs review. It has one line per site: not started, late, missing {L:clock\_out}, outside {L:site}, location not confirmed and unscheduled time, each with a count and a link.
- MSG-39's email shows the original and corrected times side by side. The manager's reason shows on the screen it opens, not in the message.
- MSG-41 goes at 08:00 in the company's zone the day after a pay period ends. Its body counts timesheets per site and how many have estimated hours.
- `{new_times}` is the corrected start and end, such as 18:04-06:02 GMT; `{duration}` is a length of time, such as 2 h 15 min.
- Example, MSG-34 to Fatima Begum at Meadowbrook Care: "Your shift at Riverside Lodge started at 20:00 GMT. Tap to sign in, or tell your shift lead if you can't."

## Wording: qualifications

Qualification messages differ by type: a Required qualification blocks work when it expires, a Record only one never does (PRD 5.6). None of these messages is sent when the company has the qualifications module off.

| ID | Push body | Email subject | Opens |
| --- | --- | --- | --- |
| MSG-43 Required | Your {qualification} expires on {expiry}. Upload the renewal to keep working {L:shifts} that need it. | Your {qualification} expires on {expiry} | The qualification, with Upload renewal |
| MSG-43 Record only | Your {qualification} expires on {expiry}. Upload the renewal when you have it. | Your {qualification} expires on {expiry} | The qualification, with Upload renewal |
| MSG-43 admin digest | — | Qualifications expiring or expired: {count} people | Qualifications list, filtered to these people |
| MSG-44 worker, Required | Your {qualification} expired on {expiry}. You can't work {L:shifts} that need it until your renewal is checked. | Your {qualification} has expired | The qualification, with Upload renewal |
| MSG-44 worker, Record only | Your {qualification} expired on {expiry}. Upload the renewal when you have it. | Your {qualification} has expired | The qualification, with Upload renewal |
| MSG-44 managers | {person}'s {qualification} expired on {expiry}. {count} of their upcoming {L:shifts} need it and are flagged. | {person}: {qualification} expired, {count} {L:shifts} flagged | The flagged shifts |
| MSG-45 | {person} uploaded a renewed {qualification}. Check it so they can work {L:shifts} that need it. | Check {person}'s {qualification} renewal | The renewal, with Verify and Reject |
| MSG-46 verified | Your {qualification} renewal was checked. You can work {L:shifts} that need it again. | Your {qualification} renewal was checked | The qualification |
| MSG-46 rejected | Your {qualification} renewal wasn't accepted. Tap to see why and upload it again. | Your {qualification} renewal needs another look | The qualification, with the reason |

Notes:

- Workers get MSG-43 at 30 and 7 days before expiry and MSG-44 on the day, at 08:00 in their own zone. Managers get MSG-44 only for Required types with shifts affected.
- Admins get no message per person. One digest email at 08:00 in the company's zone lists everyone who crossed 30 days, 7 days or expiry that day, with upcoming shifts that need the qualification.
- MSG-45 never goes to the admin who uploaded the renewal, because nobody verifies their own (PRD 5.6).
- Example, MSG-44 to Sean Murphy at Harbour Guard: "Your PSA licence expired on Wed 3 Feb. You can't work duties that need it until your renewal is checked."

## Wording: admin, billing, client and platform

These are emails, some with an inbox copy. MSG-47 to MSG-59 are about the account, so they come from "{product}" rather than "{company} via {product}".

| ID | Email subject | The body says | Opens |
| --- | --- | --- | --- |
| MSG-47 finished | Import finished: {count} records added | Records added per type, rows skipped and why, how to undo | The import report |
| MSG-47 failed | Import stopped: {count} rows need fixing | Nothing was saved; download the rows with their errors, fix them, upload again | The import report |
| MSG-48 | Your export is ready: {export\_name} | What it contains; the link needs sign-in and works for 7 days | The download |
| MSG-49 at 80% | SMS allowance: 80% used for {month} | Which messages used SMS, how many are left, what happens at 100% | SMS usage |
| MSG-49 at 100% | SMS allowance used up for {month} | What happens until the allowance resets on {date} | SMS usage and plan |
| MSG-50 | Your {product} trial ends on {date} | Add a card to keep everything running; after the trial the company is read-only | Billing |
| MSG-51 | Payment failed for {company} | Amount, card ending, the next retry on {date}; after 14 days of retries the company becomes read-only | Billing, with Update card |
| MSG-52 | {company} is read-only | What still works: viewing, clocking in to published shifts, exports. How to restore it. Suspension date | Billing |
| MSG-53 | {company} will be suspended on {date} | After that only the owner can sign in, to pay or export | Billing |
| MSG-54 | Your {product} subscription is cancelled | Runs to {date}, then read-only for 30 days for exports, then deleted after the retention period | Billing and export |
| MSG-55 | {product} support opened a session in {company} | Staff member's name, the reason, start time, end by (60 minutes), read-only unless each change is confirmed | The company audit log |
| MSG-56 | {product} support asks to access {company} | Staff member's name, the reason, how long; the request lapses after 60 minutes unanswered | The request, with Approve and Decline |
| MSG-57 | Timesheets for {period} were unlocked by {product} support | Who asked, the reason; later changes show as adjustment lines | Timesheets for that period |
| MSG-58 | Changes to {product}'s sub-processors from {date} | Who is added or removed, what they do, where data is processed, how to object within 30 days | The sub-processor list |
| MSG-59 | Data request for {person} is due on {date} | Request type, date received, what is left to do | The request |
| MSG-60 | {L:Coverage} report for {client}, {month} | Headline coverage and hours against contract for the month | The client portal report |

Notes:

- MSG-50 goes 3 days before the trial ends and on its last day. MSG-53 goes 7 days before suspension. MSG-58 goes 30 days before the change (PRD 20.3). MSG-59 goes 7 days before the due date and on it.
- MSG-51 goes on the first failed payment and again 3 days before the company would turn read-only.
- MSG-55 also shows as a banner to the company's admins while the session lasts.
- `{export_name}` and `{month}` are the export's name and the month, such as February 2027.

## Email layout

Every email uses one layout, so a template only supplies its subject, first line, details and button.

1. **From.** "{company} via {product}" for work messages, "{product}" for account messages (MSG-03, 04, 47 to 59, 61 to 63), both from `notifications@{domain}`. Replies go to a no-reply address.
2. **Subject.** Up to 60 characters after filling. No company name, because it is in From.
3. **Header.** The company name as text, or "{product}" for account messages. No images, logos or tracking pixels.
4. **First line.** The push body for that message, or the line in the table for email-only messages.
5. **Details.** One line per fact, with labels from the company: {L:Site}, {L:Position}, When, Who. Only the facts the message is about.
6. **One button.** Its action matches the Opens column, such as "View {L:shift}" or "Approve". The link is also written out below the button for mail apps that hide buttons.
7. **Footer.** Why the person got it ("Sent to you as part of {company}"). For mandatory messages: "You can't turn this off because it changes your {L:schedule}" (or the reason that fits). For others: a link to notification settings. Then: "To reply, contact {company} directly."

Every email also goes as plain text, is readable at 320 pixels wide and in dark mode, and has open and click tracking switched off in Resend. Tracking adds personal data and rewrites links, which breaks deep links.

## Timings

Most timings come from the PRD and are company or site settings; the rest are set here.

| Timing | Default | Who can change it | Message | Source |
| --- | --- | --- | --- | --- |
| Sign-in code expires | 10 minutes | Nobody | MSG-03 | This spec |
| Invite expires | 7 days | Nobody | MSG-01, 02 | PRD 5.7 |
| Shift reminder | 25 hours before start, one hour before the default Can't make it cutoff; just before quiet hours begin if it would fall inside them | Nobody | MSG-10 | NOT-10 |
| Release still uncovered | 12 hours before start | Company | MSG-24 | PRD 7.2 |
| Cover wave 1 | Top 5 ranked, then 10 minutes | Company | MSG-17 | PRD 14 |
| Cover wave 2 | Next 10, then 10 minutes | Company | MSG-17 | PRD 14 |
| Cover wave 3 | All remaining eligible and the wider pool, with SMS, until escalation | Company | MSG-17 | PRD 14 |
| Shift starts within 2 hours | Waits halve, SMS from wave 1 | Company | MSG-17 | PRD 14 |
| Cover escalation | 2 hours before start, or at once if the search starts later | Company | MSG-20 | PRD 14 |
| Cover approval passes on | After 15 minutes, to the next manager, then an admin | Company | MSG-18 | PRD 21, A7 |
| Missed clock-in, worker | 5 minutes after start | Company, site | MSG-34 | PRD 9.1 |
| Shift not started, managers | 15 minutes after start | Company, site | MSG-35 | PRD 9.1 |
| Missed clock-out | 60 minutes after end | Company, site | MSG-36 | PRD 9.1 |
| Daily attendance summary | 07:00, manager's zone | Manager can turn it off | MSG-38 | This spec |
| Timesheets ready | 08:00, company's zone, the day after the period ends | Nobody | MSG-41 | This spec |
| Qualification reminders | 30 days and 7 days before, and on the day, 08:00 | Nobody | MSG-43, 44 | PRD 5.6 |
| Quiet hours | 22:00 to 07:00, recipient's zone | Each person | All non-urgent | PRD 11 |
| Push that fails | Goes by email within 2 minutes | Nobody | All push | PRD 11 |
| Support approval request lapses | 60 minutes unanswered | Nobody | MSG-56 | This spec |

## Delivery, failures and batching

Every send is recorded, failures fall back to another channel, and a broken address stops being used until someone fixes it.

**Recording.** Each send stores the message ID, event, recipient, channel, company, provider ID, state (queued, sent, delivered, failed) and, for SMS, its cost. Delivery states come from Expo push receipts, Brevo and Resend webhooks. The text is deleted after 90 days and the delivery record kept (PRD 20.4). Admins see delivery state per person; the platform console sees failure rates (PRD 17).

**Retries.** All sends run as background jobs keyed by event, recipient and channel, so a retry never sends twice. Provider errors retry with back-off for up to 15 minutes for urgent messages and about 6 hours for others, then the send is marked failed. For others that is 10 tries, the last one 4 to 8 hours after the first. The 15-minute rule comes with the first urgent message (Release 2).

**Fallbacks.**

- A push with no device or a failed push goes by email within 2 minutes (PRD 11).
- An SMS that fails goes by push and email. Two hard failures in a row mark the number invalid.
- An email that hard-bounces marks the address undeliverable, and a spam complaint stops every optional email to that person. Either shows on the person's profile and to admins. Later messages use push, and SMS where the row allows it.
- An invalid number or undeliverable address is cleared when the person or an admin changes it.

**Batching.**

- A publish gives each worker one combined message (MSG-07).
- Several open shifts posted together at one site give one message (MSG-11 several).
- Messages held by quiet hours go at 07:00 as one message per category.
- Admins get qualification news in one daily digest (MSG-43), and managers get attendance flags in one daily summary (MSG-38).
- A filled offer sends nothing new to the others asked; their inbox item changes to "Filled".

## Acceptance criteria

These apply across all messages; tests are named with these IDs. Each message's own trigger is tested in the ticket that builds its feature.

- **MSG.AC1** Every template, filled with 20-character labels and 30-character names, sites, positions, qualifications and clients, stays within rule 6's limits after shortening, and every SMS is one GSM-7 segment. One test renders all 63 messages.
- **MSG.AC2** Chidi Okafor gets a shift from each company. The Meadowbrook Care push title reads "Meadowbrook" and its SMS starts "Meadowbrook:"; the Harbour Guard ones read "Harbour Guard".
- **MSG.AC3** Renaming Shift to Duty changes the wording of every new message (PRD 11).
- **MSG.AC4** With test values in the absence category, absence note, a sensitive time-off type, worker notes and pay, no push, SMS, email subject or email body contains any of them.
- **MSG.AC5** A worker named Zieliński receives "Zielinski" in an SMS sent as one segment.
- **MSG.AC6** With push not yet available, MSG-08 reaches the worker by email and inbox, and MSG-35 reaches managers by SMS.
- **MSG.AC7** A non-urgent message created at 23:00 in the recipient's zone arrives at 07:00. A cover offer created at 23:00 arrives at once only for workers who opted in to urgent messages.
- **MSG.AC8** Once cover is filled, the others asked get no new message, and an old SMS link opens "Already filled, thank you".
- **MSG.AC9** With colleague visibility off, MSG-23 reads "A colleague is taking your duty at Docklands Main Gate, …".
- **MSG.AC10** A hard-bounced email marks the address undeliverable and shows it to admins; the person's next mandatory message goes by push.
- **MSG.AC11** A trial company with no card on file sends MSG-25 by push and email, never by SMS.
- **MSG.AC12** A notification job that runs twice after a crash sends one message, not two (PRD 11).
- **MSG.AC13** No template contains "today", "tonight" or "tomorrow"; a test scans all of them.
- **MSG.AC14** Opening a cover-offer SMS link on a phone with no session asks for sign-in before anything is accepted.
- **MSG.AC15** A worker with a shift starting at 18:00 on Tuesday gets MSG-10 at 17:00 on Monday, in the site's time zone. With default quiet hours, a shift starting at 06:30 on Tuesday gets it at 21:55 on Sunday, before quiet hours begin. A shift assigned at 09:00 on Tuesday for 18:00 that day gets no reminder.

## Open questions

- [ ] Product name. It fills `{product}` in every message.
- [ ] Confirm SMS for urgent messages before Release 5. The main cost is cover offers: up to about 15 SMS per search before someone accepts, about $0.90 a search at Brevo's Irish rate of about $0.06.
- [ ] Accepting cover by SMS reply (PRD 14 edge case) needs a two-way number in each country. Proposed: a link only at launch, replies later.
- [ ] At 100% of the SMS allowance: stop SMS and fall back to push and email, or keep sending and charge per message.
- [ ] Collect then rank: how long managers get to confirm before the top pick is assigned automatically (MSG-13).
- [ ] A daily digest of requests for managers, instead of one email each, for v1.1.
- [ ] SMS sender name: the product name (proposed) or each company's name. Sender names can't receive replies, have at most 11 letters and digits, and must be registered in some countries, Ireland among them.
- [ ] Confirm the preset values for clock-out and plural labels (book off, sign out, duties). R0-23 uses the values now in PRD Appendix B, marked as pending there.
- [ ] US English for companies in the US, or UK English everywhere at launch.
