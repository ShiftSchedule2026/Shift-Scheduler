# Release 0 web sign-in: flow spec

18 December 2026, from the product designer. Ticket **R0-12** (web sign-in screens), built on **R0-09**, **R0-10** and **R0-11**. Groundwork for ACC-01 and ACC-04 (feature IDs). PRD D34, PRD D35, PRD 5.1, PRD 18.1 (NFR-SEC-03, NFR-SEC-05), PRD 18.6, PRD 21 (A17), PRD 22 (design quality bar). Release 0, epic 0.3.

"PRD D34" always means the founders' sign-in decision in the PRD's decisions log. The design system's own decisions are written "design-system decision 35" and so on.

**Status.** On 21 December 2026 the designer chose one way to sign in: an email address and password, then a six-digit code by email on a new device. This spec is drawn to it (design-system decision 62). Agreed by both founders, December 2026: PRD D34 and tickets R0-09 to R0-12 now say the same. The authenticator app went on 18 to 20 December (PRD D35).

**Who creates an account, 23 December 2026.** The designer set the rule before any code: employers create accounts, and the people who work for them join only from an invite. It matches PRD 5.1 and 5.7. The sign-in page, the create page and "Your account is ready" now say so, and the invite's own pages, JN-1 to JN-5, are drawn here for Release 1 (SET-10). Agreed by both founders, December 2026 (PRD D36). Questions 20 and 22 are still open.

**One login, two ways in.** There is one kind of login. Nothing on it says employer or worker: that is the access role on a membership (ACC-06), and one person can own one company and work for another (ACC-08). Starting a company makes an owner. Opening an invite makes a worker. R0-09 AC10 already fails a build that puts company data on the login.

| Open point | Where |
|---|---|
| The wording of the sign-up code, the reset code and "already registered" | **Settled 25 December 2026:** as in components.md section 45, now NOTIFICATIONS.md MSG-61 to MSG-63 |
| Whether Google and Microsoft sign-in also ask for the code | Release 1. Not on these screens |
| NFR-SEC-04: how long a session lasts | **Settled 25 December 2026 (PRD D47):** 30 days since last use for workers, 12 hours for everyone else. Still no string promises a length, and there is no "Keep me signed in" |
| The soft outline on fields, 1.44:1 on white | Decided by the designer, 29 Dec 2026 (design-system.md, decision 108). It is under PRD NFR-A11Y-01's 3:1 on purpose |

Other gaps are in section 9, each with a recommended answer.

![Sign in, the code, a code that wasn't sent, create an account, an invite and a deactivated account, on a phone](r0-sign-in-pages.png)

Screen IDs: SI-3, SI-4, SU-3, SU-4, SU-5, PW-4 and PAC belonged to the old flow. They aren't reused. SI-1 is now the page with both fields.

Components and tokens are from [components.md](../components.md) and [design-system.md](../design-system.md). Strings are given by key; the English for every key is in section 12.

## 1. People

Lines marked **E** are evidence, with the source. Lines marked **A** are assumptions, to check in the test in section 13.

**Sean Murphy, security officer at Harbour Guard (worker).**
- Goal: "Get into the app so I can see my duties." (A: words to check)
- Situation: on his own phone, often between duties or on a break, in a phone browser until Release 5 (E: release plan, epic 1.10; PRD 19). Signs in with a password, and with a code by email the first time on a phone (the designer, 21 Dec 2026). Little experience of technology (E: PRD D34's reason). Uses email rarely, mostly through the Gmail app on Android (A).
- Worries: forgetting which password, waiting for an email that doesn't come, typing a code wrong and being locked out, being asked to install something (E: PRD D34's reason for no app). Under the new flow he can't get in without a password, so the reset has to be easy.
- Success: in within a minute or two, without calling anyone (A).

**Niamh Kelly, owner of Harbour Guard (owner).**
- Goal: "Sign in and get on with the rota."
- Situation: at a desktop most days (E: components.md, who they serve). Signs in the same way as everyone. On her own computer that is usually the password alone.
- Worries: being locked out of the account that runs the business; someone else getting in (E: PRD D34's stated cost, a taken-over inbox).
- Success: quick on her own computer, and a clear warning if someone else has her password.

**Chidi Okafor, works at both companies (worker).**
- Situation: one login, two companies (E: PRD D31, TESTING.md). Signs in the same way whichever company he is going to.
- Worry: "Why does it ask me for a code now and not before?" (A) A new phone, or 30 days since the last code. SI-2 says "to check it's you".

**Someone who has just signed up, with no company yet.** Release 0 has sign-up but no company sign-up or invites (E: R0-09 AC1, R0-12 AC7). In Release 0 this is mainly the founders and the end-to-end test.
- Success: knows the account works and what happens next.

**A person on a shared computer** in a care home office or a security control room (A). Needs to know they are signed out when they leave.

## 2. Rules every screen follows

1. **One task per card.** Each step is one card in the signed-out frame (components.md section 36) with one main button (R0-12, Build).
2. **One way in, for everyone.** An email address and password, then a code by email when the device is new. No card offers another way to sign in.
3. **Nothing reveals whether an account exists** (R0-09 AC3, AC4; R0-10 AC5). Until the person proves something, every screen, message, wait and timing is the same for an address with an account and one without. That includes:
   - the message for a wrong password and for an unknown address;
   - SU-2 after signing up with an address that already has an account, and PW-2 after asking to reset one that has none;
   - on SU-2 and PW-2, one message for a wrong, expired or replaced code, a code for another step, and an address that got no code;
   - the "this code has stopped working" message after 5 wrong tries;
   - every rate limit that counts per email address.
   The last three need the server to keep counting for addresses with no account. On SI-2 the password was right, so there is nothing left to hide and an expired code can say so.
4. **A new device is never let in with one factor.** After a right code this device is remembered for that person for 30 days, and their password is enough on it. A reset ends that on every other device. Signing out doesn't end it: on a shared computer the password is still needed.
5. **Nothing to install** (R0-12 AC8). No card mentions an authenticator app, and the app itself is removed (PRD D35).
6. **Plain words.** "Code". Never "second step", "two-factor", "2FA", "OTP", "MFA", "verification" or "recovery code" (design-system decision 45).
7. **No session length.** No string says how long someone stays signed in or how long a device is remembered, and there is no "Keep me signed in" (PRD D47 sets the lengths).
8. **No renameable terms.** Before sign-in there is no company, so no labels. The strings avoid all 15 renameable terms (PRD 4), including "company": the no-company card says "employer".
9. **Secrets stay out of addresses and analytics.**
   - An email address, code or password never goes in a URL. Cards pass the address in the page's own state.
   - The step between two pages (which one, whose address, when) lives on the server, behind a short-lived HttpOnly cookie. No email carries a link that does anything but open SI-1, or PW-1 from MSG-03.
   - Pages before sign-in send no referrer (`Referrer-Policy: no-referrer`).
   - No analytics loads on sign-in pages (R0-28 AC6). Codes, passwords and links are never logged (SEC-12, R0-09 AC9, R0-10 AC8).
   - A "next page" address after sign-in is a path on our own site only.
10. **Busy, offline and failure** look the same on every card (section 4.4).

## 3. Flow map

### 3.1 Signing in, signing up and resetting a password

```mermaid
flowchart TD
  SI1["SI-1 Sign in: email address and password"]
  SI2["SI-2 Check your email: code"]
  KNOWN{"Device remembered?"}
  HOME{"In a company?"}
  APP["The app: the person's first page"]
  NC1["NC-1 Your account is ready: Release 0 only"]
  NC2["NC-2 Your account has been deactivated: from Release 1"]
  SU1["SU-1 Create your account"]
  SU2["SU-2 Check your email: code"]
  PW1["PW-1 Reset your password"]
  PW2["PW-2 Check your email: code"]
  PW3["PW-3 Set a new password"]
  CO1["Set up your company: Release 1, ACC-01, not drawn here"]

  SI1 -- "Right password" --> KNOWN
  KNOWN -- "Yes" --> HOME
  KNOWN -- "No" --> SI2
  SI2 -- "Right code" --> HOME
  SI1 -- "Right password, sign-up never finished" --> SU2
  SI1 -- "Are you an employer? Create an account" --> SU1
  SI1 -- "Forgot your password?" --> PW1
  SU1 -- "Create account" --> SU2
  SU2 -- "Right code, Release 0" --> HOME
  SU2 -- "Right code, from Release 1" --> CO1
  PW1 -- "Send code" --> PW2
  PW2 -- "Right code" --> PW3
  PW3 -- "Save and sign in" --> HOME
  HOME -- "Yes" --> APP
  HOME -- "No, Release 0" --> NC1
  HOME -- "No, from Release 1: never in one" --> CO1
  HOME -- "No, from Release 1: deactivated in every one" --> NC2
  APP -- "Account menu, Sign out" --> SI1
  NC1 -- "Sign out" --> SI1
  NC2 -- "Sign out" --> SI1
```

A right code on SI-2 or SU-2, and saving on PW-3, all leave this device remembered for 30 days.

### 3.2 Joining from an invite (Release 1, SET-10)

```mermaid
flowchart TD
  LINK(["Opens the link in the invite"])
  OK{"Link still works?"}
  WHO{"Signed in?"}
  SAME{"With the invited address?"}
  JN1["JN-1 Join the company"]
  HAS{"Address has a login?"}
  JN2["JN-2 Create your account"]
  JN3["JN-3 Check your email: code"]
  SI1["SI-1 Sign in, then SI-2 on a new device"]
  JN4["JN-4 This invite is for another address"]
  JN5["JN-5 This invite link has ended"]
  APP["The app: the person's first page"]

  LINK --> OK
  OK -- "No" --> JN5
  OK -- "Yes" --> WHO
  WHO -- "No" --> JN1
  WHO -- "Yes" --> SAME
  SAME -- "Yes" --> JN1
  SAME -- "No" --> JN4
  JN4 -- "Sign out and continue" --> JN1
  JN1 -- "Join, when signed in" --> APP
  JN1 -- "Continue" --> HAS
  HAS -- "No" --> JN2
  HAS -- "Yes" --> SI1
  JN2 -- "Create account" --> JN3
  JN3 -- "Right code" --> APP
  SI1 -- "Signed in" --> APP
  JN5 -- "Sign in" --> SI1
```

Opening the link uses nothing up. The invite is spent when the person joins, so a mail app that opens links to check them can't spend it.

### 3.3 The authenticator app

Not designed, and not in the product: removed by the designer on 18 Dec 2026 and from the PRD on 20 Dec 2026 (PRD D35). Nothing replaces it.

## 4. The frame and the parts every card shares

### 4.1 The signed-out card

The signed-out frame of the app shell (components.md section 36, design-system decisions 57 and 61): no navigation. From `breakpoint-grid` of the frame's own width, a day panel sits on the start side and the form sits bare on the page beside it. Below that there is only the form. Either way the form is in the middle, and the one other way in, when a card has one, is a line in the top end corner. SI, SU, PW and NC cards all use it. The error before sign-in uses it without the panel (`plain`). "Card" still names each step's form, though it no longer sits on a card.

**Desktop, from `breakpoint-grid` up.**

```
| panel, 2 parts, the palest blue        | form column, 3 parts, white                       |
|  color-surface-signed-out-panel        |  color-surface-signed-out                         |
|  space-inset-dialog (24)               |                                                   |
|  Okwa                      Sun 20 Dec  |          The corner, optional: a lead-in and link |
|  space-gap-section (24)                |  the form, in the middle, held once it's open     |
|  09:00 ---------------------------     |  Title, up to 400      type-display-lg-semibold   |
|  12:00 ---- [07-15]  [14-22]  [   ]    |  space-gap-close (8)                              |
|   ...  ---- sample shifts, position    |  Line, optional, 352   type-body-md-regular       |
|           colours, now line 19:04      |  space-gap-section (24)                           |
|  09:00 ---------------------------     |  [ Banner, only when there is one ]               |
|  space-gap-section (24)                |  Label                 type-body-md-medium        |
|  See where you're                      |  [ Field, 40 high, 352 wide ]                     |
|  needed next. type-heading-lg-semibold |  Help or message line  type-body-sm-regular (13)  |
|                                        |  Link about the field, space-gap-field (6) under  |
|                                        |  space-gap-section (24), after the last field     |
|                                        |  [ Main button, primary, 352 wide, 40 ]           |
|                                        |  space-gap-group (16)                             |
|                                        |  Links, standalone, one per line, no gap          |
|                                        |  space-gap-group (16)                             |
|                                        |  Quiet line, optional: a lead-in, then one link   |
|                                        |  or one inline button, and its status line if any |
```

The gaps inside the form are the same as before the frame changed. `space-gap-field` (6) runs from a label to its field and from the field to its help line, and `space-gap-form` (20) sits between two fields. A quiet line's status line sits `space-gap-field` under it. The panel is decoration, hidden from screen readers (components.md section 36, Signed out, the day).

**The corner** (decision 61). One line, a lead-in and an inline link: "Are you an employer? Create an account" on SI-1, and "Already have an account? Sign in" on SU-1 and SU-2. No other card has one. It keeps signing up and signing in one press apart, in the place people look for it, and off the pile of actions under the button.

**Where the form sits** (decision 61). In the middle of its column, across and down. Its place is worked out when the card opens and when the height that can be seen changes (a keyboard, a turn of the phone, a resized window), then held: an error opens downwards, and the title and the field being fixed stay where they are. So titles aren't at one height from card to card; the title slides to its new place as the card changes.

**Under the main button, a second choice is centred and information isn't** (the designer, 23 December 2026; design-system decision 85). "Back to sign-in", "Stay signed in" and "Skip for now" are blue text in the middle of the button, never an outlined button, one at most. Everything that is read keeps the form's left edge: the quiet line, also when an inline button ends it, its status, and the button's own reason. An error is the box under the title (4.3).

**The quiet line on a code card** ("Didn't get it? Check your spam folder. Send a new code" on SI-2, SU-2 and PW-2). "Send a new code" is an inline button (components.md section 1, Inline): it does something, so it is a `<button>`, drawn like a link in a sentence, with a target `size-control-target-min` high. Its status line ("New code sent at 09:14. Only the newest code works.") takes the look of Button's reason line on these cards, `type-body-sm-regular` in `color-text-secondary`, `space-gap-field` under the quiet line. It is a polite `role="status"` region and isn't tied to the button with `aria-describedby`, because it reports what happened rather than why the button can't be pressed. When the button is disabled, its reason is the card's Banner, the field's message or the offline strip, so the two never compete for the line. Until 20 Dec 2026 this was a group with a heading, two lines of help and a full-width secondary button; the designer asked for lighter code cards, and one line says the same.

The form's title runs up to 400 px at 40 px, and everything under it stops at 352 (decision 60). The 352 column is what sits in the middle, so a one-line title can run 48 past its end side. The title wraps to two lines at most.

**Phone, 360 wide, touch.**

```
| space-gap-close (8), then a row 44 high                    |
|            Are you an employer? Create an account | 16 |
|                                                             |
|   the middle of what can be seen                            |
| 16 |------------ form, 328 -------------| 16 |
      Title type-heading-lg-semibold, the line under it
      Fields, buttons: 44 high (size-control-default, touch)
      Field text 16 px, so iOS doesn't zoom
      Hints and messages type-body-sm-regular (14)
      Links: standalone, 44 high targets, stacked with no gap
```

- Below `breakpoint-grid` the form fills the width less `space-inset-page` on each side, up to 400, in the middle of the screen, on white. There is no band, so nothing on the page names the product until it has a mark (decision 61).
- **With a keyboard up,** the form moves to the middle of the height that is left, or to the top when it doesn't fit: `space-inset-page` from the top, or `space-gap-tight` under the corner's row. Measured with 340 of a 640-high phone left, at 360 wide: no field ends below 280, and the main button is in view on PW-1 (270) and PW-2 (319). On SI-2 (343), PW-3 (354), SI-1 (382), SU-2 (383) and SU-1 (394) it sits under the keyboard, as accepted on 20 Dec 2026 (section 9, question 15): the codes check themselves, and the keyboard's Go key submits every card. SI-2 and PW-3 were in view until the hints grew to 14 (decision 67). With both errors showing, the last field ends at 306 on SI-1 and SU-1. At 320 wide the corner line takes two rows on SI-1, so its password field ends at 304, and at 350 with both errors showing: 10 past the line, and the page scrolls to it.
- The main button stays in the card under its fields. It doesn't move to a bar at the foot of the screen (components.md section 1, Phone), because the keyboard would cover the bar and each card holds one short task (decision 44).
- In a card's line the address is set in `type-body-md-medium` and `color-text-primary`, and stays in one piece, so the person can check it at a glance: when "niamh.kelly@harbourgate.example" doesn't fit the line, all of it starts the next (decision 60). An address over 40 characters breaks after its "@" or after a hyphen: it is written with a `<wbr>` after the "@", and `overflow-wrap: anywhere` breaks inside a part only when that part is still too wide.
- At 200% text the card grows downwards and the page scrolls. Nothing is cut.

**Parts, in reading and focus order.** Skip link, then the offline strip's button when offline, then the corner's link, then the card: title, line, banner and its action, fields in order with each field's own button (show password) and any link about it straight after its input, main button, links, the quiet line with its inline link or button. The panel is hidden from screen readers, so it's not in the order. The title is the page's level 1 heading and the document title (components.md section 36). Each card is one `<form>` with `noValidate`; Enter in any one-line field submits through the main button.

**From one card to the next** (decision 60). The frame stays and only the card changes, over `duration-card-change`: forwards from the end side, back from the start side. The title, the full-width button and an email field that both cards have slide to their new place, and the rest fades in once the old card has gone. How far on each card is: SI-1; then SI-2, SU-1 and PW-1; then SU-2 and PW-2; then PW-3; then NC-1 and NC-2. Focus and typing don't wait for it. With reduced motion the old card goes at once and the new one fades in (components.md section 36).

**Focus when a card opens** (decision 66). On a computer, in the first empty field, or the first field when all are filled in. PW-3's account email is read-only and doesn't count. On a phone, and on NC-1 and NC-2, which have no field, to the title, so the page is read from the top and the keyboard stays closed. Cards whose one task is a code (SI-2, SU-2, PW-2) put focus in the code box on every device: the phone opens the number pad and offers a code where it can (components.md sections 36 and 39). A message that says where focus goes (4.3) wins over this. The `<form>` is named by the card's title and described by its line, so a screen reader that lands in a field hears both.

**The panel's day** (decisions 65 and 68). Its 24 hours start 8 to 11 hours ago, on a 3-hour label, so there is always more ahead of the now line than behind it. The label at midnight is the date, "Tue 22". The date is in the top row too, and the time is on the now line. On the first page of a visit the line runs down from the top of the day to the time, once. The hours behind it sit under a wash. On NC-1 and NC-2 the day has no shifts in it.

### 4.2 Fields

| Field | Component | Attributes | Used on |
|---|---|---|---|
| Email address | Text field, email | `type="email" name="email" autocomplete="username" spellcheck="false" autocapitalize="none"` | SI-1, SU-1, PW-1 |
| Password, signing in | `PasswordField` | `type="password" name="password" autocomplete="current-password"`. Paste allowed | SI-1 |
| New password | `PasswordField` | `type="password" name="new-password" autocomplete="new-password" minlength="12" passwordrules="minlength: 12;"`. The form has `noValidate`, so our messages show, not the browser's | SU-1, PW-3 |
| The account's email beside a password | Read-only text field on PW-3 | `type="email" autocomplete="username"` with the address as its value, so a password manager saves or fills the right account | PW-3 |
| Emailed code | `OneTimeCode` | `inputmode="numeric" pattern="[0-9]*" autocomplete="one-time-code" name="code"` | SI-2, SU-2, PW-2 |

- Each password field has the show-password toggle at its end, named "Show password", with `aria-pressed` (components.md section 5).
- **Help is a tooltip, never a line under the field** (the designer, 23 December). An info icon sits by the label, named "About {field}" (`auth.common.about`). It opens under the pointer, on keyboard focus or on a tap, closes on leaving, Escape or a tap elsewhere, and moves nothing. The field names it as its description, so a screen reader still reads it. Errors stay under the field.
- **Links are never underlined** (the designer, 23 December), at rest, under the pointer or in focus: under the pointer the blue darkens (`color-link-hover`). Focus has its ring. A link inside a grey line is also medium weight, so colour isn't its only mark. The design system's Link follows it (decision 83).
- While a password field has focus and Caps Lock is on, its message line shows the warning "Caps Lock is on" (section 5). SI-1's password has no help line, so there the warning sits at the end of the row with "Forgot your password?" and moves nothing. Under 360 px it drops its icon, so the two fit on one row.
- On a new password, the info icon by the label becomes a ring that fills with each character and becomes a tick at 12 (decision 65, components.md section 5). It shows the length only. The server still refuses a password found in a breach.
- Fields are checked when the person leaves them, and again on submit. A press on the card's button, on a link or on "Show password" counts as leaving once it's let go, not as it starts, so a message never moves the button during a press. Once a field has an error, it is checked on every change, but only to take the error away: a different one waits until the person leaves the field or submits (components.md section 4).
- No phone number field anywhere (R0-10 AC9).

### 4.3 Messages on a card

| Message | Where | Component | Announced |
|---|---|---|---|
| A field's own error | Under the field | Form field, error | Polite, with `aria-describedby` |
| Email and password don't match (401) | Under the card's line, above the fields | Banner, danger, title only | `role="alert"`. Focus goes to the password field with its text selected |
| Too many tries, or too many requests (429), from any button | Same place | Banner, danger: title, then the wait (4.5) | `role="alert"`. The button that has to wait is disabled and points to the Banner |
| The request didn't go through, from any button | Same place | Banner, danger, title only | `role="alert"`. Nothing typed is lost |
| Signed out; password changed; the time to choose a password ran out | Same place, when the card opens | Banner, info, success or warning | `role="status"` |
| A code card's own states (wrong, expired, stopped working, locked) | The code field's message line | One-time code field | Polite |
| "New code sent at 09:14" | Under the "Send a new code" button | Button's reason line, `color-text-secondary`: caption size, and 14 on a phone | Polite |

**One look for an alert** (the designer, 23 December 2026; design-system decision 87). Anything that went wrong with the whole card is the danger Banner under the card's line, whichever button was pressed. Red text under a button is gone. When "Send a new code" isn't sent, the main button ignores a press for half a second, because the Banner has just pushed it down to where the pointer is. If the Banner opens above what is in view on a short phone, the page scrolls to show it.

One banner at a time, the most serious first (components.md section 24). Banners in the card follow the designer's choice: no stripe on the leading edge.

**Nothing jumps** (decision 65). When a message opens, the rows under it slide down over `duration-reveal` and the message is uncovered as they go. When a field's message goes, its room stays until the card changes, so typing an error away moves nothing. Typing never brings a message or changes one. With two sentences that don't share a line, the second starts the next line, unless that takes one line more (a Banner on a narrow phone). A message that is there when the card opens doesn't move.

### 4.4 Busy, offline, failure and timed out

- **Busy.** The main button shows its spinner after 300 ms and says what is happening ("Sending code…"). It keeps its width and ignores more presses (components.md section 1). Fields stay as typed.
- **Offline.** The offline strip runs across the top, and the form gives up that height above it, so the field in use stays where it is: "You're offline." with "Try again" (components.md section 43, "Nothing on the device", because a sign-in card holds no data to date). Fields still take typing. The main button is disabled, with "You're offline" (`auth.common.offlineReason`) on the line under it (components.md section 1). On code cards the code field's message says it instead and nothing repeats under the button (section 39). When the connection returns, the strip says "You're back online." and the button works again. Nothing is sent by itself.
- **The request didn't go through** (a 5xx, or no answer within the client's time limit): danger Banner "That didn't go through. Check your connection, then try again." The button works again at once.
- **Timed out** (SI-2: the step between the password and the code has expired): the code box is disabled and the message reads "This sign-in timed out." As after 5 wrong tries, the quiet line hides and the main button is the one way on: it becomes "Sign in again", takes the focus and goes to SI-1 (section 39).
- **Page reloaded** (iOS Safari can discard a tab while the person is in Mail): the server still holds the step, so the same page comes back with the same address, and the code still works. If the step has gone, SI-2 opens SI-1, SU-2 opens SU-1, and PW-2 and PW-3 open PW-1.

### 4.5 How long to wait

R0-12 AC5 asks for how long to wait, from `Retry-After`, in words. Design-system decision 42: say the length and the clock time, and never count down.

- Under 60 minutes: whole minutes, rounded up, at least 1. "Try again in 12 minutes, at 09:17."
- 60 minutes or more: whole hours, rounded up. "Ask again in 7 hours, at 16:40." (10 codes a day, R0-10 AC4)
- The clock time is the device's own, in its own 12 or 24-hour format: there is no signed-in person whose setting could be used.
- At that time the card opens again by itself, without a reload, and "You can try again now" is announced politely.
- The plural forms are in the strings (ICU), so other languages can follow (PRD 18.7). Keys: `auth.common.waitMinutes` and `auth.common.waitHours` for tries, `auth.common.askCodeMinutes` and `auth.common.askCodeHours` for codes, and `auth.common.tryAgainNow` when the wait ends.

## 5. Sign-in, sign-up and reset screens

Each screen lists what differs from 4.1 to 4.5. "Desktop" means from `breakpoint-form` up; "360" means the phone frame in 4.1. Copy is by key (section 12).

### SI-1 Sign in

**Job.** Sign in with an email address and password. Password managers fill both.

| Order | Part | Detail | Copy key |
|---|---|---|---|
| 0 | Corner | "Are you an employer?" and the link Create an account (4.1, decision 61). The lead-in says who the link is for, so someone who works for an employer doesn't follow it (23 Dec 2026) | `auth.start.signUpLead`, `auth.start.signUp` |
| 1 | Title | Also the document title | `auth.start.title` |
| 2 | Banner, when it applies | Info: signed out by the person, or by the system; danger: 401, 429 or failure | `auth.start.signedOut`, `auth.start.signedOutBySystem`, `auth.start.wrong`, `auth.common.tooManyTries`, `auth.common.failed` |
| 3 | Email address | Text field, email (4.2) | `auth.common.emailLabel` |
| 4 | Password | Show-password toggle; Caps Lock warning | `auth.common.passwordLabel`, `auth.common.showPassword`, `auth.common.capsLock` |
| 5 | Link about the field | Standalone, right under the password: Forgot your password? (decision 61) | `auth.start.forgot` |
| 6 | Main button | Primary, full width | `auth.start.submit`, busy `auth.start.submitBusy` |
| 7 | Quiet line | For someone with no login who works for an employer: where their way in is. Text only, nothing to press | `auth.start.invited` |

- Nothing under the button can be pressed, and nothing offers another way to sign in (rule 2). The one line there tells someone who was invited to use their invite.
- **Opened from an invite** (JN-1, for an address that has a login): no corner and no quiet line, the invited address is filled in, and an info Banner says why they are here (`auth.join.signInFirst`). Signing in joins them.
- Tab from the password goes to the show-password button, then "Forgot your password?", then Sign in. Enter in either field signs in without any of them.
- What was typed in the email field goes with the person to SU-1 or PW-1, in the page's state, never in the URL.
- No Google or Microsoft buttons (Release 1). Nothing to install (R0-12 AC8).

| State | What the person sees | Copy key |
|---|---|---|
| Default | Two empty fields | |
| Missing or badly formed, on submit | Field errors on both; focus to the first one | `field.email.missing`, `field.email.invalid`, `field.password.missing` |
| Busy | "Signing in…" | |
| Wrong email or password (401) | One danger Banner for an unknown address and a wrong password alike (R0-09 AC4, R0-12 AC5). Both fields keep their text; focus to the password, selected | `auth.start.wrong` |
| 5 failures for one address in 15 minutes, or 20 a minute from one network (429) | Danger Banner "Too many tries" and the wait (4.5). Button disabled, pointing to the banner. The same for an address with no account | `auth.common.tooManyTries`, `auth.common.waitMinutes` |
| Right, device remembered | Signed in: the person's first page, or NC-1 | |
| Right, new device | SI-2 | |
| Right, new device, too many codes already sent (429) | Danger Banner "You’ve asked for several codes" and the wait. Safe to show, because the password was right | `auth.common.tooManyCodes` |
| Right, sign-up never finished | SU-2, with a new code on its way | |
| Failed, offline | 4.4 | |
| After signing out | Info Banner | `auth.start.signedOut`, `auth.start.signedOutBySystem` |
| Empty, loading, no permission | n/a. The card needs no data; anyone may sign in | |

Desktop and 360 as 4.1. Meets: R0-12 AC1 to AC5, AC8; R0-09 AC4; R0-11 AC1.

### The code cards: SI-2, SU-2 and PW-2

**Job.** Type the 6-digit code from the email. One layout and one set of rules; the words say why the code came and what happens next.

| Order | Part | SI-2, signing in | SU-2, signing up | PW-2, forgotten password |
|---|---|---|---|---|
| 0 | Corner | None | "Already have an account? Sign in", as SU-1, so it stays put. It is the way on for someone whose address already has an account | None |
| 1 | Title | `auth.code.title`, "Check your email", on all three | | |
| 2 | Line | `auth.code.signInLine` | `auth.code.signUpLine` | `auth.code.resetLine` |
| 3 | Banner, when it applies | Danger: 429 on "Send a new code"; failure | Same | Same |
| 4 | Code field | `OneTimeCode`, `auth.code.label`, with `auth.code.help` in a tooltip by the label (section 4.1). It checks itself on the 6th digit (decision 40) | Same | Same |
| 5 | Main button | `auth.code.signInSubmit`, "Sign in" | `auth.code.signUpSubmit`, "Finish signing up" | `auth.code.resetSubmit`, "Continue" |
| 2a | Link, under the line and by the address it changes (23 December). It was under the button until then, on top of "Send a new code" | Sign in as someone else: SI-1, emptied. `auth.code.someoneElse` | Use a different email address: SU-1, address kept. `auth.code.changeEmail` | The same link: PW-1, address kept |
| 6 | Quiet line, now the only action under the button | "Didn't get it? Check your spam folder." and the inline button Send a new code (4.1), then its status line. `auth.code.notThere`, `auth.code.resend`, `auth.code.resendBusy`, `auth.code.resent` | Same | Same |

- **SU-2's line is true for everyone.** It says "We’ve sent an email", not "a code", because an address that already has an account gets "You already have an account" instead (rule 3). **PW-2's** starts with "If", because an address with no account gets nothing.
- The tooltip says the code is at the start of the email's subject, so people can read it from the notification without opening the email (NOTIFICATIONS MSG-03: "The code also goes in the subject").
- The button stays for people who'd rather press it. It shows "Checking code…" with its spinner whichever way the check started, and nothing in the code field moves (decision 63).
- A code works for its own step only (R0-10 AC3), for 10 minutes, once. A new one stops the last.
- SI-2's email has the "this wasn't me" path: "Didn't just enter your password? Someone else may know it. Reset your password now."

| State | What the person sees | Copy key |
|---|---|---|
| Default, focus in the box | Empty box, number pad on a phone | |
| Checking, started by the sixth digit or by the button | Boxes read-only where they stand; the button says "Checking code…" with its spinner. When the sixth digit started it, the words are announced politely too (components.md section 39) | `auth.code.submitBusy` |
| Right code | The six boxes turn green for a moment. SI-2 and SU-2: signed in, to the person's first page or NC-1. PW-2: PW-3 | |
| Wrong code, SI-2 | The six boxes turn red, nothing moves. Code selected | `field.code.wrong` |
| Expired, SI-2 | Same, and says so | `field.code.expired` |
| Any code that fails, SU-2 and PW-2 | Same look. One message whatever the cause (rule 3) | `field.code.wrongAny` |
| Too few digits, on press | Field error | `field.code.incomplete` |
| 5 wrong tries | The code has stopped working (R0-10 AC2). Box disabled; the main button becomes "Send a new code" and takes the focus, and the quiet line hides, so there is one way on | `field.code.dead` |
| New code sent | Box empties and takes the focus; the main button gets its own label back; status line under the quiet line | `auth.code.resent` |
| Too many codes asked for (429) | Danger Banner: "You’ve asked for several codes" and the wait (4.3). "Send a new code" is disabled and points to it. The box still works, because the last code may still be good | `auth.common.tooManyCodes`, 4.5 |
| The new code wasn't sent | Danger Banner (4.3). The last code still works | `auth.common.failed` |
| Check failed | Code kept, message, button works | `field.code.checkFailed` |
| Offline | Box takes typing; no check starts; button disabled; message is the reason | `field.code.offline` |
| Timed out, SI-2 | 4.4 | `field.code.timedOut` |
| Page reloaded | The same page and address (4.4) | |
| Empty, loading, no permission | n/a: the card needs no data | |

Desktop: 4.1, with the line on two lines. 360: the line wraps to two or three, and the address stays in one piece when it fits a line. Meets: R0-12 AC1 to AC4; R0-10 AC1 to AC5; R0-09 AC1, AC3 and AC5.

### SI-5 and SI-6: the code from an app, and backup codes

Not designed: the authenticator app is removed (PRD D35, 20 Dec 2026). The IDs stay unused.

### SU-1 Create your account

**Job.** An employer makes a login with an email address and a password of 12 or more characters (R0-09 AC1, AC2). From Release 1 the company page follows the code (ACC-01).

| Order | Part | Copy key |
|---|---|---|
| 0 | Corner: "Already have an account?" and the link Sign in, as SI-1's the other way round (decision 61) | `auth.signUp.haveAccount`, `auth.signUp.signIn` |
| 1 | Title | `auth.signUp.title` |
| 1a | Line: who the page is for, and where everyone else goes | `auth.signUp.line` |
| 2 | Banner, when it applies | `auth.common.tooManyTries`, `auth.common.tooManyCodes`, `auth.common.failed` |
| 3 | Email address | `auth.common.emailLabel` |
| 4 | New password, with its help in a tooltip and the toggle | `auth.common.newPasswordLabel`, `auth.common.newPasswordHelp` |
| 5 | Main button | `auth.signUp.submit`, busy `auth.signUp.submitBusy` |

- The page can't stop someone who works for an employer from signing up. It tells them twice, in the corner that brought them and in its own line, and from Release 1 the company page (CO-1) tells them once more. Nothing is asked about who they are: a question would be one more thing to answer, and the answer would be stored nowhere.
- No name field: CO-1 asks for it (question 5). R0-09 AC1 names only an email and a password.
- The rule ("At least 12 characters") is in the tooltip by the label. Once typing starts, the icon becomes a ring that fills with each character and ends in a tick, and a short password gets the error on Create account. The rule is no longer in view before that: the designer's choice on 23 December, so hints never push the form apart.
- Signing up again with an address that was never confirmed starts again: the new password replaces the old one and a new code goes out. The password that counts is the one typed in the same sign-up as the code (a rule for the build).

| State | Copy key |
|---|---|
| Under 12 characters, when leaving the field or on submit | `field.newPassword.tooShort` (gives the count typed, never the breach count) |
| Found in the breached-password list (test: `password1234`), on submit, from the server's `issues` entry (R0-09 AC2) | `field.newPassword.breached` |
| Missing fields | `field.email.missing`, `field.email.invalid`, `field.newPassword.missing` |
| Busy | "Creating account…" |
| Done, new address or one that already has an account | SU-2, the same for both (R0-09 AC3) |
| 429, failed, offline | 4.3 to 4.5 |

Desktop and 360 as 4.1. Meets: R0-12 AC1 to AC4; R0-09 AC1, AC2, AC3.

### PW-1 Reset your password

| Order | Part | Copy key |
|---|---|---|
| 1 | Title | `auth.forgot.title` |
| 2 | Line | `auth.forgot.line` |
| 3 | Banner, when it applies | Danger: 429, failure. Warning: the time to choose a password ran out, `auth.forgot.ranOut` |
| 4 | Email address, prefilled from SI-1 | `auth.common.emailLabel` |
| 5 | Main button | `auth.forgot.submit`, busy `auth.forgot.submitBusy` |
| 6 | Link | `auth.common.backToSignIn` |

States: field errors; busy; 429 with the wait (NFR-SEC-05 limits password resets); failed; offline. Done goes to PW-2 for every address. Desktop and 360 as 4.1. Meets: R0-12 AC1; R0-09 AC5.

### PW-3 Set a new password

| Order | Part | Copy key |
|---|---|---|
| 1 | Title | `auth.newPassword.title` |
| 2 | Email address, read-only, `autocomplete="username"` | `auth.common.emailLabel` |
| 3 | New password, help in a tooltip, toggle | `auth.common.newPasswordLabel`, `auth.common.newPasswordHelp` |
| 4 | Main button: Save and sign in, so both things it does are said before it is pressed | `auth.newPassword.submit`, busy `auth.newPassword.submitBusy` |

- States: too short, breached, missing (as SU-1); busy; failed; offline.
- Saved: every other session ends and every other device is forgotten (R0-09 AC5, PRD 21 A17). The person is signed in, and the page they land on carries the success Banner `auth.newPassword.saved`. Nobody types the new password twice.
- The right code gives 30 minutes to choose. After that, saving goes to PW-1 with the warning Banner `auth.forgot.ranOut` and the address filled in.
- Desktop and 360 as 4.1. Meets: R0-12 AC1, AC4; R0-09 AC2, AC5.

### NC-1 Your account is ready (Release 0 only)

From Release 1 nobody sees this page: an employee can only make an account from an invite, so anyone signed in with no company is an employer who hasn't finished, and goes to CO-1 (the designer, 23 December).

**Job.** Tell someone who is signed in but in no company that the account works, what happens next, and let them see when it has happened (R0-12 AC7, decision 70).

| Order | Part | Copy key |
|---|---|---|
| 1 | Title | `auth.noCompany.title` |
| 2 | Banner, when it applies | Success: `auth.newPassword.saved`, after a reset. Danger: `auth.common.failed`, when a check didn't go through |
| 3 | Text, naming the address the employer needs | `auth.noCompany.text` |
| 4 | Main button: Check again | `auth.noCompany.check`, busy `auth.noCompany.checkBusy` |
| 5 | Its status line, once pressed | `auth.noCompany.notYet` |
| 6 | Quiet line: a lead-in, then the inline button Sign out | `auth.noCompany.wrong`, `auth.noCompany.signOut`, busy `auth.signOut.busy` |

| When Check again is pressed | What happens |
|---|---|
| An employer has added them | The person's first page, as after signing in |
| Nobody has yet | "Not yet. Checked at 14:02." under the button. A polite `role="status"`; a second press gives the new time |
| It didn't go through | Danger Banner, `auth.common.failed` (4.3) |
| The session has ended | SI-1 with `auth.start.signedOutBySystem` |


- It uses the signed-out frame, because there is no company to show in the navigation. The person is signed in. The panel's day is empty (`emptyDay`): no employer, so no shifts yet (decision 65).
- The words avoid "company", a renameable term with no company to take a label from (rule 8). The designer kept "employer" on 18 December 2026; the founders confirm it with the other questions (question 6).
- No link to Your account in Release 0: someone in no company has nothing there yet.
- **From Release 1 an employer who left before naming a company goes to CO-1 instead** (ACC-01), so this page needs no second way on. It is a Release 0 page only.
- **Check again works because of one rule, in Release 0 only** (question 18, R0-12 AC7): adding an address that already has a confirmed account puts the person in the company at once. From Release 1 people join by opening their invite (PRD 5.7, A16), and nobody sees this page.
- It looks once per press. The page doesn't look by itself, and opening it again does the same as pressing.
- States: checking and signing out (busy); offline (both disabled: "You're offline" under Check again, `auth.common.offlineReason`, and Sign out points to the offline strip, because the server must end the session, R0-09 AC6); a sign-out that failed (danger Banner). Empty, loading, no permission: n/a.
- Desktop and 360 as 4.1. Meets: R0-12 AC1, AC7.

### NC-2 Your account has been deactivated (Release 1, SET-13)

**Job.** Tell someone whose company has deactivated them why they can't get in, and who to ask. Nothing else can be done here (the designer, 23 December 2026). The PRD has the action (SET-13, PRD 5.7) and what it ends (PRD 21, A19), and D37 has this page (question 24).

| Order | Part | Copy key |
|---|---|---|
| 1 | Title | `auth.deactivated.title` |
| 2 | Banner, only when the sign-out failed | `auth.signOut.failed` |
| 3 | Text: the company, the address it ended, and who to ask | `auth.deactivated.text` |
| 4 | Main button: Sign out | `auth.noCompany.signOut`, busy `auth.signOut.busy` |

- **Who sees it.** Someone signed in who has been in at least one company and is deactivated in all of them. Still active in another company: the app opens there, and this page never shows. Never in a company: CO-1.
- **When it happens.** Deactivating ends their sessions within a minute (PRD 21, A19), so they land on SI-1 with `auth.start.signedOutBySystem`. Their password and code still work, and lead here. The page shows only after that, so a stranger learns nothing (rule 3).
- **The one way back is a new invite.** It opens JN-1 as usual, and joining turns the old membership back on. The page doesn't promise it: PRD 5.7 has no "reactivate", so the text says only to contact the company.
- **It names the company, not a person.** No name or number of an owner or admin (components.md, No permission). With several companies it names the last to end the access.
- It uses the signed-out frame with an empty day, as NC-1. No corner, no second choice. The panel's line, "See where you’re needed next.", is hidden here: it would be unkind to someone who has just lost their access. It is hidden on the employers' own pages too: SU-1 and SU-2, and the company setup pages ([r1-onboarding.md](r1-onboarding.md)), because only employers sign up.
- States: signing out (busy); offline (`auth.common.offlineReason` under the button); a sign-out that failed (danger Banner). Empty and loading: n/a. It is itself the no-permission state.
- Desktop and 360 as 4.1. Meets: SET-13; PRD 21, A19.

### The invite's pages: JN-1 to JN-5 (Release 1, SET-10)

**Job.** Someone an employer invited becomes a worker in that company, with a login if they had none. These are the pages of the invite, worker flow 13 in the designer's page map. They use the signed-out frame and the parts in section 4. Here there is a company, so its name shows, taken from the invite. No card has a corner: nobody on them should be sent to the employers' page.

| Card | Who sees it | What it holds | Copy keys |
|---|---|---|---|
| JN-1 Join {company} | Anyone whose link still works | Title with the company's name. Line: the address the invite is for. Main button Continue, or Join {company} when already signed in with that address. Quiet line for a wrong address | `auth.join.title`, `auth.join.line`, `auth.join.submit`, `auth.join.submitNow`, busy `auth.join.submitBusy`, `auth.join.wrong` |
| JN-2 Create your account | The invited address has no login | Your name, filled in as the employer typed it, with a tooltip saying so. Email address, read-only. New password, as SU-1. Main button Create account | `auth.joinAccount.title`, `auth.joinAccount.line`, `auth.common.nameLabel`, `auth.joinAccount.nameHelp`, `field.name.missing`, `auth.signUp.submit` |
| JN-3 Check your email | After JN-2 | The code card (section 5), with its own line and button. Link by the address: Back to your invite | `auth.code.joinLine`, `auth.code.joinSubmit`, `auth.join.back` |
| JN-4 This invite is for another address | Signed in with a different address | Both addresses. Main button Sign out and continue. Link: Stay signed in | `auth.joinOther.title`, `auth.joinOther.text`, `auth.joinOther.submit`, `auth.joinOther.stay` |
| JN-5 This invite link has ended | The link was used, is over 7 days old, or was never sent | One text for all three, so the page tells a stranger nothing. Main button Sign in. Someone already signed in reads “carry on” instead of “sign in”, in the text and on the button | `auth.joinEnded.title`, `auth.joinEnded.text`, `auth.joinEnded.textIn`, `auth.joinEnded.signIn`, `auth.joinEnded.carryOn` |

- **The invited address has a login** (ACC-08, PRD 5.1): Continue on JN-1 opens SI-1 with that address filled in and the info Banner `auth.join.signInFirst`. Signing in joins them, with the code first on a new device. No second login is made.
- **Joined:** the person's first page, with the success Banner `auth.join.joined`.
- **Opening the link spends nothing.** The invite is used up when the person joins (PRD 21, A16: single use). Mail apps and virus scanners open links before people do.
- **JN-2 asks for a name** because the worker map says "check your name", and the employer may have typed it wrong. It is the one place a name is asked for (an owner gives theirs on CO-1, question 5).
- **JN-3 keeps the code** even when the invite came by email: the device is new, and a new device always gets a code (decision 62). Agreed (question 21).
- **JN-1 tells the link's holder whether the address has a login,** by where Continue goes. **OPEN, question 20.**
- **Focus:** JN-1, JN-4 and JN-5 have no field, so the title takes it. JN-2 opens in the password field on a computer, because the name is already filled in (decision 66).
- **States on every card:** busy on the main button, failed, offline and 429, as sections 4.3 to 4.5. Loading: the page is drawn by the server once the link is checked, so there is no skeleton. Empty and no permission: JN-5 and JN-4 are those.
- Desktop and 360 as 4.1. Meets: SET-10; PRD 5.7; PRD 21, A16; ACC-08.

### SO Sign out

- From the account menu (components.md section 36): "Sign out" with icon `logout`. It asks nothing, ends the session on the server (R0-09 AC6) and opens SI-1 with the info Banner "You're signed out."
- From NC-1: Sign out, in the quiet line. From NC-2: Sign out, the main button.
- Offline: the menu item is disabled with its reason "You're offline" as its second line (components.md section 31), because the session can only end on the server. This matters on shared computers.
- If the request fails, the menu stays and a danger Banner on the page says "You're still signed in. Check your connection, then try again." (`auth.signOut.failed`).
- No "Sign out of all other devices": Release 1, epic 1.11.

Meets: R0-12 AC1; R0-09 AC6.

## 6. Your account: the authenticator app

Not designed: the authenticator app is removed (PRD D35, 20 Dec 2026), and R0-12 no longer asks for its setup, its backup codes or a second end-to-end test. Your account has no sign-in settings in Release 0. The section number stays, so references to sections 7 to 14 still hold.

## 7. The emails

Specified in [components.md](../components.md) section 45, on the Email message layout:

| Email | Status |
|---|---|
| MSG-03, the sign-in code | NOTIFICATIONS.md MSG-03 |
| The sign-up code (R0-09 AC1) | NOTIFICATIONS.md MSG-61 |
| The password reset code (R0-09 AC5) | NOTIFICATIONS.md MSG-62 |
| You already have an account (R0-09 AC3) | NOTIFICATIONS.md MSG-63 |

Each code email starts its subject with the code and says what it is for: "482913 is your {product} sign-up code".

NOTIFICATIONS.md wins where the two differ.

## 8. Settled: an owner or admin who asks for a sign-in code

Asking for a code could show which addresses belong to owners and admins, because they had to give a password first and workers didn't. Three options were drawn. The new flow settles it: everyone gives a password first, and no code is sent before it is right.

## 9. Other open questions

Each one is drawn to the recommended answer where a screen needs it, and marked there.

| # | Question | Who | Recommended | What changes otherwise |
|---|---|---|---|---|
| 1 | The new flow (decision 62), in place of PRD D34 | Both founders | **Agreed, December 2026:** as drawn | PRD D34 as it stands |
| 2 | Should owners and admins always be asked for the code, even on a device they used in the last 30 days? PRD D34 asked them every time | Both founders | **Agreed, December 2026:** the same for everyone | SI-1 always opens SI-2 for them. No other screen changes |
| 5 | Does sign-up ask for a name? SCHEMA says `person` holds "a name for the sign-in screens"; R0-09 AC1 names only an email and a password | Both founders | **Agreed, December 2026:** no name in Release 0; an owner gives theirs on CO-1. The screens show the email address, never a name. Names arrive with invites in Release 1 | SU-1 gains a "Your name" field (`autocomplete="name"`) first |
| 6 | NC-1 says "employer", to avoid the renameable "company" when there is no company to take a label from | The designer, then both founders | **Answered 18 Dec 2026: kept.** The founders confirm it with the other questions | The label service's default for company, as `{L:company}`, in two strings |
| 8 | MSG-03's parts that NOTIFICATIONS.md doesn't word: the header name for an account message, the code shown large, the safety line (which links to PW-1 and so changes MSG-03's "Opens: Nothing"), and the footer | Both founders | **Agreed, 29 December 2026:** as proposed in components.md section 45 | MSG-03 is the subject and first line only, with no "this wasn't me" path in the email |
| 9 | "Copied" for 2 s had two users, the error state and the authenticator setup. The fixed-numbers rule (design-system.md section 6) makes a value used twice a token | The designer | **Answered 18 Dec 2026: no token.** With the app gone, the error state is its only user again, so it stays a fixed number | None |
| 12 | Five wrong codes on SI-2. R0-10 AC2 says the code stops working and a new one can be asked for. Better Auth's two-factor plugin locks the step for a time instead (429 `ACCOUNT_TEMPORARILY_LOCKED`) | Engineering, then both founders if the build can't follow the ticket | **Answered by the designer, 28 Dec 2026:** follow R0-10 AC2, however engineering builds the step. It comes back to both founders only if the build can't | SI-2's fifth wrong code shows the danger Banner `auth.common.tooManyTries` with the wait, and "Send a new code" waits too |
| 13 | The system changes this pass makes at levels 4 and 5: the emailed kind and `autoCheck` on the one-time code field, the Code variant of Email message, the signed-out card's phone exception, and the QR code as a page part. | The designer | **Answered 18 Dec 2026:** the emailed kind, `autoCheck`, the Code variant and the phone exception were accepted, and the QR code declined. Then the app went: the field has one kind left, so its `kind` prop is dropped, and the backup rename and the QR code no longer apply | Done |
| 15 | On a phone the band moves every card down, by 77 with its strip and 49 without. At rest, without the strip (`compact`), every field stays above the keyboard line at 340 (decision 44), and so does the main button on PAC (321) and PW-1 (319); SI-1 keeps its strip and its button sits at 323. Three cases miss the line, on a 360 by 640 phone unless a width is given. The main button on the two-field cards SI-3, SU-1 and PW-3: 359 to 381, where the old centred card had 310 to 332 (at 320: 391 to 397, old 342 to 348). The main button on the code steps SI-2 and SI-4: 381 at both widths (old 332), though the code checks itself on the sixth digit. After an error: SI-1's button at 345 to 361 (old 268 to 284), PW-1's at 357 (old 308) and PAC's at 343 (old 294); with SI-3's wrong-password banner the password field itself is at 413 (old 364, already under) | The designer | **Answered 20 Dec 2026: kept as drawn, and the strip stays off every card with a field except SI-1.** The field being typed in and its message stay in view, the browser scrolls a focused field clear of the keyboard, the keyboard's Go key submits every card (each is a form), and the band is what tells a phone user which product they're signing in to. Decision 44 then reads "the fields stay above the keyboard at rest; the main button may sit under it". **Changed 21 Dec 2026** (decision 61): the designer took the band off, so these figures are history. Section 4.1 has the current ones; the main button may still sit under the keyboard | SI-1 drops its strip too, so its button sits at 295 at rest and 317 to 333 after an error, and the strip shows only on the cards without a field. Or the band is left off the cards with a field on a phone, so they don't match the other signed-out pages |
| 16 | Should hints and messages be `type-body-sm-regular` (13 on a computer, 14 on a phone)? An independent review on 21 Dec 2026 put 11 px help and errors below what people meet elsewhere | The designer | **Answered 21 Dec 2026: yes,** on the signed-out cards (decisions 67 and 69), then in every form (decision 71). The other captions stay at 11 | Done |
| 17 | The panel's day runs from midnight to midnight, so at 23:30 nearly all of it is behind the now line, on a page that says "See where you're needed next". Should it start 8 to 11 hours ago instead? | The designer | **Answered 21 Dec 2026: yes** (decision 68) | |
| 18 | What does someone on NC-1 do once an employer has added them: open the page again, or follow something they're sent? R0-12 AC7 only says the page is there, and invites come in Release 1. In PRD 5.7 and A16 an invite is a link the person opens | Both founders | **Agreed, December 2026, for Release 0 only.** The designer chose "Check again" on 21 Dec 2026 (decision 70), which needs one rule: an address an employer adds is in the company at once when it already has a confirmed account. Otherwise the card should say "open the invite they send you" | NC-1 goes back to its two sentences and Sign out |
| 19 | Someone signed in presses Back, or opens the sign-in page again. Nothing in the PRD or the tickets says what they see. The prototype draws an empty SI-1 while the session is still live, which on a shared computer looks signed out when it isn't | Both founders | **Agreed, December 2026** (R0-12 AC9): any signed-out page sends a signed-in person to their first page | SI-1 has to say who is signed in, with "Sign out" |
| 20 | On JN-1, Continue goes to sign-in when the invited address has a login, and to JN-2 when it has none. So whoever holds the link learns which it is. Rule 3 hides that until the person "proves something". Does holding the link count? | Both founders, with engineering | **Decided by the designer, 28 Dec 2026.** Yes for a link sent by email: only that inbox has it. Not for a link sent by text alone, which is one more reason to always send by email | JN-1 asks for the password of everyone, and a wrong one says the same as on SI-1. People with no login would have to be told to make one some other way |
| 21 | Does someone who joins from an emailed invite still type a code? The link already came from that inbox (PRD 21, A16: "verified on acceptance") | Both founders | **Agreed, December 2026** (PRD D36): keep the code, one rule for a new device, and a link sent by text proves nothing about the address | JN-2's button joins at once and JN-3 goes for emailed invites |
| 22 | The name on JN-2: is it the login's, or the company's own record of the person? SCHEMA keeps one on each | Both founders, with engineering | **Decided by the designer, 28 Dec 2026.** Both start as what the employer typed. What the person corrects on JN-2 changes the login's, and the company keeps its own | JN-2 loses its name field, or the company's record follows it |
| 23 | Should SI-1 carry a line for people who were invited? It is the page everyone sees most, and decision 61 kept it bare | The designer, then both founders | **Answered 23 Dec 2026: yes, one quiet line.** Without it, someone with no login who lands on sign-in has only the employers' link to follow | The line goes, and only SU-1 and NC-1 say it |
| 24 | What does someone see once their company has deactivated them? The PRD ends their sessions but names no page. And after 12 months the company's profile of them is anonymised: does the login still know it was in a company? | The designer for the page, then both founders | **Agreed, December 2026** (PRD D37): NC-2, Sign out only. For the 12 months: keep one fact on the login, that it was once in a company, so the person still gets NC-2 and never "Set up your company" | Without that fact, a former worker who signs in a year later lands on CO-1 |

Two more, asked in the Figma notes and decided by the designer on 28 December 2026:

- **Does signing in with Google or Microsoft (Release 1) ask for the code on a new device?** Yes. NFR-SEC-03 asks for the check from everyone, and the designer's flow is the same for everyone.
- **What do MSG-01's first line and button say?** The first line uses the text message's words, and the button says "Join {company}".

Questions 7, 10, 11 and 14 went with the authenticator app. Questions 3 and 4, about the confirmation link and an unconfirmed address, went with the link: the sign-up code confirms the address and signs the person in. Their numbers aren't reused.

## 10. Requirement coverage

| Requirement | Where |
|---|---|
| R0-12 AC1, the end-to-end test | SU-1, SU-2, NC-1, SO; SI-1 on a new device, SI-2, app shell, SO; SI-1 on the same device, app shell, SO; PW-1, PW-2, PW-3, app shell, SO; SI-1 with the new password |
| R0-12 AC2, 360 px and desktop, axe | Every card: section 4.1 and each screen's "Desktop and 360" line |
| R0-12 AC3, keyboard, focus, labels, announced errors | 4.1 parts order and focus; 4.2 labels; 4.3 messages and announcements; each screen's states |
| R0-12 AC4, paste, one-time-code autofill, password managers | 4.2 attributes; components.md sections 5 and 39; section 11 |
| R0-12 AC5, the wait from Retry-After in words; one 401 message | 4.5; the rate-limited states; `auth.start.wrong` |
| R0-12 AC6, no typed-in strings | Section 12: every string has a key |
| R0-12 AC7, the no-company page | NC-1 |
| R0-12 AC8, no screen mentions an app, nothing to install | Rule 5 |
| R0-09 AC1 | SU-1, SU-2; SI-1 with a right password before the code |
| R0-09 AC2 | SU-1, PW-3: `field.newPassword.tooShort`, `field.newPassword.breached` |
| R0-09 AC3 | SU-2, the same card; "already registered" email (MSG-63) |
| R0-09 AC4 | SI-1: `auth.start.wrong`, 429 |
| R0-09 AC5 | PW-1 to PW-3; `auth.newPassword.saved` |
| R0-09 AC6 | SO, NC-1 |
| R0-09 AC9, R0-10 AC8, SEC-12 | Rule 9 |
| R0-10 AC1 | MSG-03 (components.md section 45); SI-2 |
| R0-10 AC2 | The code cards: dead code after 5 tries; "Only the newest code works" |
| R0-10 AC3 | The code cards: a code for another step is a wrong code |
| R0-10 AC4 | SI-1 and the code cards: 429 with the wait |
| R0-10 AC5 | Rule 3; SU-2 and PW-2 for every address |
| R0-10 AC9 | 4.2: no phone field |
| R0-11 AC1 to AC4 | SI-1, SI-2 |
| R0-11 AC5, a security event for every second-step success and failure | Engineering; no screen |

## 11. Autofill of codes sent by email

Checked on 18 December 2026 with web search, as the brief asked. Not tested on devices.

| Where | What happens with a code sent by email | Confidence | Source |
|---|---|---|---|
| Safari on iOS 17 or later and macOS Sonoma or later, with the email in Apple's Mail app | Safari can offer the code from Mail above the keyboard, in a field marked `autocomplete="one-time-code"`. Apple hasn't published what an email needs. Developers report it works for some sites and not others; one saw it fail when the site was on a subdomain of the sending domain | Medium: announced in iOS 17 and reported by the press; the conditions aren't documented | [Cult of Mac](https://www.cultofmac.com/819421/ios-17-autofill-verification-codes-safari-mail-app/), [Techlicious](https://www.techlicious.com/blog/effortless-logins-safaris-new-feature-auto-fills-verification-codes), [Apple developer forums, thread 738690](https://developer.apple.com/forums/thread/738690) |
| iPhone with Gmail, Outlook or another mail app | Not confirmed. The press coverage doubts it works with other mail apps | Low | As above |
| Chrome on a computer | Google Password Manager can offer codes from Gmail, as a prompt, once the person turns on "Autofill verification codes from Gmail" and Gmail's smart features. Gmail only, and off until turned on | Medium: Google's own help page, which shows no date | [Chrome Help, "Fill out forms automatically"](https://support.google.com/chrome/answer/142893?hl=en&co=GENIE.Platform%3DDesktop) |
| Chrome on Android | Reports of an experiment that reads codes from Gmail, not confirmed as released. Chrome's WebOTP reads SMS only, so it doesn't apply | Low | [Windows Report](https://windowsreport.com/chrome-is-testing-gmail-otp-autofill/), [Tom's Guide](https://www.tomsguide.com/phones/android-phones/chrome-for-android-could-be-getting-a-major-time-saving-upgrade-to-make-verification-even-easier) |
| Every browser | Pasting a copied code, and typing it | High | |

**What this means for the design.**
- Most people in the target market will read the code and type it, or copy and paste it. Autofill is a bonus, mostly for iPhone users of Apple Mail.
- The code is at the start of MSG-03's subject, so it can be read from the phone's notification without opening the email. The tooltip on every code card says so.
- Pasting takes the 6-digit group out of longer text, so copying the whole subject line works (design-system decision 46).
- No special format: the `@domain #code` line is an SMS convention and doesn't apply to email.

**For engineering.** Send from the product's own domain, test Apple Mail's offer with the real sending domain once it is set up (Release 0 checklist), and note the subdomain report above.

## 12. Strings

Every user-facing string, by key, for the resource files (R0-12 AC6, PRD 18.7). English (UK), sentence case, curly apostrophes and the ellipsis character as written. `{email}`, `{time}`, `{product}` and the counts are filled in by the app; plural forms use ICU message format. `{product}` is the product's name, Okwa, read from one setting. No string holds a renameable term.

### Shared

| Key | English | Where |
|---|---|---|
| `auth.frame.promise` | See where you’re needed next. | The day panel on every signed-out page but the error (decision 57), SU-1, SU-2, NC-2, CO-1 and CO-2. Hidden from screen readers with the panel |
| `auth.common.emailLabel` | Email address | Email fields |
| `auth.common.passwordLabel` | Password | SI-1 |
| `auth.common.newPasswordLabel` | New password | SU-1, PW-3 |
| `auth.common.newPasswordHelp` | At least 12 characters. A few words you’ll remember work well. | SU-1, PW-3 |
| `auth.common.showPassword` | Show password | Toggle name, both states (`aria-pressed` carries the state) |
| `auth.common.about` | About {field} | The spoken name of the info icon by a label, as in "About New password" |
| `auth.common.capsLock` | Caps Lock is on | Password fields, warning |
| `auth.common.tooManyTries` | Too many tries | Banner title, 429 on passwords and sign-up |
| `auth.common.tooManyCodes` | You’ve asked for several codes | Banner title, 429 on anything that sends a code |
| `auth.common.waitMinutes` | Try again in {minutes, plural, one {# minute} other {# minutes}}, at {time}. | Banner text |
| `auth.common.waitHours` | Try again in {hours, plural, one {# hour} other {# hours}}, at {time}. | Same |
| `auth.common.askCodeMinutes` | Ask again in {minutes, plural, one {# minute} other {# minutes}}, at {time}. | Banner text, code requests |
| `auth.common.askCodeHours` | Ask again in {hours, plural, one {# hour} other {# hours}}, at {time}. | Same |
| `auth.common.tryAgainNow` | You can try again now. | Announced when a wait ends |
| `auth.common.failed` | That didn’t go through. Check your connection, then try again. | Danger Banner |
| `auth.common.offlineReason` | You’re offline | Disabled button reason |
| `auth.common.backToSignIn` | Back to sign-in | PW-1 link |
| `auth.common.nameLabel` | Your name | JN-2 |

### Field messages

| Key | English | Where |
|---|---|---|
| `field.email.missing` | Enter your email address | Email fields |
| `field.email.invalid` | Enter an address like name@example.com | Email fields |
| `field.password.missing` | Enter your password | SI-1 |
| `field.name.missing` | Enter your name | JN-2 |
| `field.newPassword.missing` | Choose a password with at least 12 characters | SU-1, PW-3 |
| `field.newPassword.tooShort` | Use at least 12 characters. {count, plural, one {This one has # character.} other {This one has # characters.}} | SU-1, PW-3 |
| `field.newPassword.breached` | This password was found in a data breach elsewhere, so it isn’t safe. Choose another. | SU-1, PW-3 |
| `field.code.incomplete` | Enter all 6 digits of the code | Code cards, on press |
| `field.code.wrong` | That code didn’t work. Use the code in the newest email. | SI-2 |
| `field.code.wrongAny` | That code didn’t work. Use the newest code, or send a new one. | SU-2, PW-2: wrong, expired, replaced, other purpose, or an address that got no code. One message for all five |
| `field.code.expired` | That code has expired. Send a new code. | SI-2 |
| `field.code.dead` | That code stopped working after 5 wrong tries. | Code cards |
| `field.code.checkFailed` | We couldn’t check the code. Try again. | Code cards |
| `field.code.offline` | You’re offline. Once you’re back, enter the code again. | Code cards |
| `field.code.timedOut` | This sign-in timed out. | SI-2 |

### Sign in

| Key | English | Where |
|---|---|---|
| `auth.start.title` | Sign in | SI-1 title and document title |
| `auth.start.forgot` | Forgot your password? | SI-1 link, under the password field |
| `auth.start.submit` | Sign in | SI-1 main button |
| `auth.start.submitBusy` | Signing in… | Busy |
| `auth.start.signUp` | Create an account | SI-1 corner |
| `auth.start.signUpLead` | Are you an employer? | SI-1 corner, before `auth.start.signUp`. Until 23 Dec 2026: "Don’t have an account?" |
| `auth.start.invited` | Joining an employer? Open the link in your invite. | SI-1 quiet line, under the main button. Not shown when the page was opened from an invite |
| `auth.start.wrong` | That email and password don’t match. Check both. | SI-1 danger Banner, 401 |
| `auth.start.signedOut` | You’re signed out. | Info Banner after SO |
| `auth.start.signedOutBySystem` | You were signed out. Sign in again to carry on. | Info Banner (existing, section 36) |

### The code cards

| Key | English | Where |
|---|---|---|
| `auth.code.title` | Check your email | SI-2, SU-2, PW-2 |
| `auth.code.signInLine` | We’ve sent a code to {email} to check it’s you. | SI-2 |
| `auth.code.signUpLine` | We’ve sent an email to {email}. Enter the code in it to finish signing up. | SU-2. True for an address that already has an account too: it gets an email, without a code |
| `auth.code.resetLine` | If {email} has an account, we’ve sent it a code. | PW-2 |
| `auth.code.label` | Code from the email | All three |
| `auth.code.help` | It’s at the start of the email’s subject. We check it once all 6 are in. | All three |
| `auth.code.signInSubmit` | Sign in | SI-2 |
| `auth.code.signUpSubmit` | Finish signing up | SU-2 |
| `auth.code.joinLine` | We’ve sent a code to {email}. Enter it to join {company}. | JN-3 |
| `auth.code.joinSubmit` | Finish joining | JN-3 |
| `auth.code.resetSubmit` | Continue | PW-2 |
| `auth.code.submitBusy` | Checking code… | All three |
| `auth.code.notThere` | Didn’t get it? Check your spam folder. | Quiet line, before its button |
| `auth.code.resend` | Send a new code | The inline button in the quiet line, and the main button after 5 wrong tries |
| `auth.code.signInAgain` | Sign in again | SI-2's main button when the sign-in has timed out |
| `auth.code.resendBusy` | Sending… | Busy |
| `auth.code.resent` | New code sent at {time}. Only the newest code works. | Status line under the quiet line |
| `auth.code.changeEmail` | Use a different email address | SU-2, PW-2 link |
| `auth.code.someoneElse` | Sign in as someone else | SI-2 link |

### Sign up

| Key | English | Where |
|---|---|---|
| `auth.signUp.title` | Create your account | SU-1 |
| `auth.signUp.line` | For employers. If you work for one, join from the invite they send you. | SU-1, under the title |
| `auth.signUp.submit` | Create account | SU-1 |
| `auth.signUp.submitBusy` | Creating account… | Busy |
| `auth.signUp.haveAccount` | Already have an account? | SU-1 and SU-2 corner, before `auth.signUp.signIn` |
| `auth.signUp.signIn` | Sign in | SU-1 and SU-2 corner, link to SI-1 |

### Joining from an invite (Release 1)

| Key | English | Where |
|---|---|---|
| `auth.join.title` | Join {company} | JN-1 title and document title |
| `auth.join.line` | This invite is for {email}. | JN-1 |
| `auth.join.submit` | Continue | JN-1 main button, signed out |
| `auth.join.submitNow` | Join {company} | JN-1 main button, signed in with the invited address |
| `auth.join.submitBusy` | Checking invite… | Busy |
| `auth.join.wrong` | Not your address? Ask your employer to invite the right one. | JN-1 quiet line |
| `auth.join.signInFirst` | You already have an account. Sign in to join {company}. | SI-1 info Banner, from JN-1 |
| `auth.join.joined` | You’ve joined {company}. | Success Banner on the person's first page |
| `auth.join.back` | Back to your invite | JN-3 link |
| `auth.joinAccount.title` | Create your account | JN-2 |
| `auth.joinAccount.line` | You’ll use it to sign in to {company}. | JN-2 |
| `auth.joinAccount.nameHelp` | As {company} entered it. Change it if it’s wrong. | JN-2, help under Your name |
| `auth.joinOther.title` | This invite is for another address | JN-4 |
| `auth.joinOther.text` | It was sent to {email}. You’re signed in as {user}. | JN-4 |
| `auth.joinOther.submit` | Sign out and continue | JN-4 main button |
| `auth.joinOther.stay` | Stay signed in | JN-4 link |
| `auth.joinEnded.title` | This invite link has ended | JN-5 |
| `auth.joinEnded.text` | A link works once, and for 7 days. If you’ve already joined, sign in. If not, ask your employer for a new invite. | JN-5, signed out |
| `auth.joinEnded.textIn` | A link works once, and for 7 days. If you’ve already joined, carry on. If not, ask your employer for a new invite. | JN-5, already signed in |
| `auth.joinEnded.signIn` | Sign in | JN-5 main button |
| `auth.joinEnded.carryOn` | Carry on | JN-5 main button, when signed in |

### Reset a password

| Key | English | Where |
|---|---|---|
| `auth.forgot.title` | Reset your password | PW-1 |
| `auth.forgot.line` | Enter your email address. We’ll send you a code to choose a new password. | PW-1 |
| `auth.forgot.submit` | Send code | PW-1 |
| `auth.forgot.submitBusy` | Sending code… | Busy |
| `auth.forgot.ranOut` | That took too long, so nothing was saved. Send a new code. | PW-1 warning Banner, when the 30 minutes on PW-3 have passed |
| `auth.newPassword.title` | Set a new password | PW-3 |
| `auth.newPassword.submit` | Save and sign in | PW-3 |
| `auth.newPassword.submitBusy` | Saving… | Busy |
| `auth.newPassword.saved` | Password changed. Every other device is signed out. | Success Banner on the page the person lands on |

### No company, and signing out

| Key | English | Where |
|---|---|---|
| `auth.noCompany.title` | Your account is ready | NC-1 |
| `auth.noCompany.text` | You haven’t joined an employer yet. Ask yours to invite {email}, then check again. | NC-1 (questions 6 and 18). Until 23 Dec 2026: "No employer has added you yet. Ask your employer to add {email}, then check again." |
| `auth.noCompany.check` | Check again | NC-1 main button (decision 70) |
| `auth.noCompany.checkBusy` | Checking… | Busy |
| `auth.noCompany.notYet` | Not yet. Checked at {time}. | NC-1, the line under the main button |
| `auth.noCompany.wrong` | Wrong account? | NC-1 quiet line, before `auth.noCompany.signOut` |
| `auth.noCompany.signOut` | Sign out | NC-1, the inline button in the quiet line; NC-2, the main button |
| `auth.deactivated.title` | Your account has been deactivated | NC-2 |
| `auth.deactivated.text` | {company} has ended your access for {email}. If you think that’s a mistake, contact them. | NC-2. `{company}` is the company's own name |
| `auth.signOut.busy` | Signing out… | NC-1, NC-2, account menu |
| `auth.signOut.failed` | You’re still signed in. Check your connection, then try again. | Danger Banner |

### Your account

None. The authenticator app's strings went with it (section 6).

### Emails

The email strings are in components.md section 45, with keys `email.common.*`, `email.msg03.*`, `email.signUpCode.*`, `email.resetCode.*` and `email.registered.*`. Their words are agreed and are in NOTIFICATIONS.md, as MSG-03 and MSG-61 to MSG-63.

## 13. Testing with five people, before the build

PRD 22 and the design track ask for each core flow to be tried by five people from the target market before it is built. This is a plan, not a result: nobody has tried these screens yet.

**Who.** Five people, through the go-to-market interviews or the design partner once named:
- two security officers, one of whom rarely uses email;
- two care staff, one with low confidence using technology and one who works nights;
- one owner or manager who runs a rota on a computer.
Mix Android and iPhone; at least one person uses Gmail on Android, and one uses Apple Mail on an iPhone.

**Set-up.** In person, 30 minutes each, paid for their time, with written consent and no real accounts. A clickable prototype of these cards at phone size (desktop for the owner), and a test phone with its mail app signed in to a test inbox that receives real MSG-03 emails from a test sender. Nothing is recorded but the screen and the moderator's notes.

**Tasks.**
1. "You've just been given a job here. Make yourself an account." SU-1 and SU-2, with the code arriving on the test phone. Watch: what password do they choose, does the 12-character rule stop them, where do they look for the code (notification, inbox, subject, body), do they type or paste.
2. "It's next week. Sign in." SI-1 on a new device, then SI-2. **The one to watch most:** do they remember the password they chose, and does the code after it make sense or feel like a mistake.
3. "The code didn't work." A wrong code, then an expired one. Watch: do they find "Send a new code", and do they use the newest one.
4. "You've forgotten your password." PW-1 to PW-3. Watch: do they find "Forgot your password?" under the field, and do they notice they are signed in at the end.
5. Sign in again on the same device. Watch: do they wait for a code that isn't coming.

**What we measure.** Finished without help (yes or no), time to sign in, wrong turns, codes typed wrongly, passwords forgotten between tasks 1 and 2, and a one-question confidence rating after each task.

**Pass mark, proposed.** At least 4 of the 5 sign in on a new device without help, in under 2 minutes from SI-1, a reset included if they need one. Anything that stops 2 or more people is fixed before R0-12 starts. If 2 or more can't get past the password, that goes to both founders: it is the reason PRD D34 gave for letting workers use a code alone.

**After.** A short findings note beside this file, and the changes made to this spec before the build.

## 14. Why the screens work this way

**Psychology.**
- **Hick's Law, One clear next step.** One way to sign in, so nobody has to choose one. One main button per card, and at most one other route beside it.
- **Familiarity Bias, Mental Model.** Email address and password on one page is what people meet everywhere, and password managers fill it in one go.
- **Recognition over recall.** The tooltip says where the code is ("at the start of the email's subject"); SU-1 and PW-1 start with the address already typed; NC-1 names the address to give the employer.
- **One Clear Next Step, Feedback Loop (21 Dec 2026).** Someone waiting to be added gets the one thing they can do, "Check again", and an answer with a time on it, instead of a page whose only way on is out (decision 70).
- **Law of Similarity.** Three jobs need a code, and they share one page, so it is learned once. Only the line and the button change.
- **Chunking.** The code shows in six boxes, two groups of three (design-system decision 56), and stands alone, large, in the email, so it is easy to read across and check.
- **Feedforward, WCAG 3.2.2.** The code field's help says it checks itself before it does.
- **Cognitive Load, Law of Proximity (20 Dec 2026).** The code cards' help is one quiet line, "Didn't get it? Check your spam folder. Send a new code", in the same cluster as the card's other ways out, instead of a titled group with a full-width button. The address in each line stands out in the primary text colour, so the one thing to check is the first thing seen. After 5 wrong tries the main button itself becomes "Send a new code", so the only way on is the obvious one.
- **Hick's Law, Law of Proximity (21 Dec 2026).** The form's own actions stay with the form, the link about the password sits by the password, and the one other way in goes to the corner, where many sites keep it. SI-1 has only one quiet line under its button, for people who were invited (question 23).
- **Goal Gradient Effect, Feedback Loop (21 Dec 2026).** A new password's ring fills with each character, so the person sees how close they are while they can still act on it, instead of after leaving the field. It counts the one rule there is and passes no judgement on the password (decision 65).
- **Fitts's Law (21 Dec 2026).** A button never moves while it is being pressed, and nothing moves while someone types (decision 65). On a computer the cursor is already in the first empty field, so signing in needs no click (decision 66).
- **Negativity Bias.** Errors say what happened and the next step, with no blame, and nothing typed is lost.
- **Peak-End Rule.** A reset ends signed in, not back at the start with the password to type again. Sign-in ends on the person's first page, or on a plain "Your account is ready" with what to do next and a way to see when it's done; sign-out ends on "You're signed out."
- **Ethics check.** Nothing is pre-ticked, no screen hurries anyone with a countdown, and nobody is asked to install anything. The cost is said plainly in PRD D34: people who find passwords hard lose the way in that needed none.

**The frame (design-system decision 57, 20 Dec 2026).** The designer picked the frame from five directions built on SI-1 and SI-2. The day panel shows what the product is before anyone signs in, in the schedule's own position colours, without data. Its title asked "What’s your email?" while the page held one field; with two it is "Sign in" (decision 62). The decision, its measurements and the rejected directions are in design-system.md, decision 57.
