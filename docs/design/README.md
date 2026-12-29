# Design system

The web app's design language, version 0.2: written 14 December 2026, updated 18 December 2026, reworked 19 December 2026 towards a crisper look after a study of Vercel's Geist (decisions 47 to 55 in design-system.md), and updated 20 December 2026 with the sign-in pages: the six-box code field, the signed-out frame with its day panel, the links on the sign-in cards, avatar initials drawn by CSS and an inline button (decisions 56 to 59). On 21 December 2026 the code field and the signed-out pages were reworked (decisions 60 and 61), and the sign-in cards were redrawn to one way to sign in, a password and then an emailed code on a new device (decision 62), which changed PRD D34. The code field then stopped moving: checking, right and wrong change its colour only (decision 63), and a code that could not be sent says so under its own button (decision 64). Five smaller moves followed on the signed-out cards: the day panel runs to the present time once, messages open without anything jumping, a ring counts a new password's length, a computer starts in the first empty field, and hints are 14 px on a phone (decisions 65 to 67). Then the panel's day came to start a few hours ago instead of at midnight, hints on a computer went from 11 to 13 px, and "Your account is ready" got a "Check again" button (decisions 68 to 70). The same 13 px for help and messages then went to every form (decision 71). Drawing the first Release 1 screen, the schedule grid, softened the grid's lines, corrected how a shift is read out and settled the month (decisions 72 to 76). Mapping every page settled the menus and where the clock sits (decisions 77 to 79). On 23 December 2026 sign-up was redrawn so that employers create accounts and everyone else joins from an invite, an employer's first pages were drawn, and forms got plainer rules: no line down one side of a box, no underlined links, help in a tip, one alert box (decisions 80 to 87). The same day the menu moved onto an off-white frame, icons that can be selected each got two drawings, and the schedule's header became one row (decisions 88 to 90), and Recharts was chosen for charts on the web (decision 91). On 28 December 2026 the text in form fields went from regular to medium (decision 92), the off-white became #FAFAFA (decision 93), and the schedule was calmed: lines across only, open places as one count a day, a fixed foot, and panels over a dimmed page (decisions 94 to 98). On 29 December 2026 its last lines were settled, long tables got pages, choosing several became a field with a list, the menu's current item turned blue, and each person got a colour (decisions 99 to 107). The same day the outline of fields, checkboxes and radios became soft on purpose, under the 3:1 of PRD NFR-A11Y-01 (decision 108), and secondary buttons got a lighter one (decision 109). It is the designer's work for the Release 0 design track (epic 0.5 in [SCOPE.md](../SCOPE.md)), and R0-17 builds `packages/ui` from it.

| File | What it holds |
|---|---|
| [overview.md](overview.md) | The idea, the principles, voice and copy |
| [design-system.md](design-system.md) | Foundations: colour, type, spacing, corners, shadows, sizes, motion, layout, states, icons, numbers and time, and the decisions with their reasons (section 26) |
| [components.md](components.md) | 45 core components for Releases 0 and 1, plus the coverage strip |
| [flows/r0-sign-in.md](flows/r0-sign-in.md) | The sign-in, sign-up, password reset and invite pages (R0-12; the invite pages are Release 1, SET-10): every state, string and open question, with a picture |
| [flows/r1-onboarding.md](flows/r1-onboarding.md) | An employer's first pages after sign-up (ACC-01 in Release 1; ACC-02, ACC-03 and ACC-10 in Release 6), with a picture |
| [flows/r1-schedule-grid.md](flows/r1-schedule-grid.md) | The Release 1 schedule grid (SCH-01, SCH-02, SCH-14): layout, states, keyboard, strings and open questions, with two pictures |
| [flows/r1-sites-and-people.md](flows/r1-sites-and-people.md) | Sites, positions, people, access, invites and clients, and the frame an owner, admin or manager has on a phone (SET-01 to SET-03, SET-06, SET-10, SET-12, SET-13; tickets R1-03 to R1-07 and R1-09): layout, rules, strings and the answers to its questions, with two pictures |
| [flows/r4-dashboard.md](flows/r4-dashboard.md) | The Release 4 dashboard and leadership view (COV-04, COV-05): layout, states, strings and open questions, with a picture. Drawn early, so nothing here is for Release 1 |
| [tokens/primitives.json](tokens/primitives.json), [tokens/alias.json](tokens/alias.json), [tokens/semantic.json](tokens/semantic.json) | Every value, in the W3C Design Tokens format (2025.10). Where a table in the docs disagrees with a token file, the token file wins |

## For R0-17

- Components use semantic tokens only. The three tiers and the naming rules are in design-system.md, "How tokens work".
- Compact density, touch and reduced motion are modes inside each token (`$extensions.mode`), not separate files.
- The build writes CSS custom properties with `oklch()` for the web and hex for React Native. Type and control sizes are in rem. See "What the build does" in design-system.md.
- The components build on Base UI (`@base-ui/react`), Sonner, input-otp, React Virtuoso, dnd kit and React Aria's TimeField. The type is Manrope, self-hosted, and the icons are Material Symbols Rounded. Each library still needs both founders' approval as a dependency (R0-17, Decisions needed).
- The design system has light values only. R0-17 also asks for dark mode, which is open for the founders.

## Not settled yet

- **The dashboard, Release 4.** Nine open questions in [its spec](flows/r4-dashboard.md). None of them holds up Release 1.
- **A proposed scope change, of 14 December 2026.** Its first part is agreed: below 768 px managers, admins and owners get the week as a list (PRD D41). The frame around it is drawn in [the sites and people spec](flows/r1-sites-and-people.md); the list is still to be designed. Changing an email address and the approximate place on a session row wait for both founders.
- **Email wording.** MSG-03 and MSG-61 to MSG-63 are agreed. Every other account email is a proposal until NOTIFICATIONS.md words it.

## Changing it

These files are copied from the designer's working files, and the token files are generated. Raise a change with the designer, for example as a comment on a pull request, instead of editing here, so the next update doesn't overwrite it.
