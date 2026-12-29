# Workforce scheduling design system

The product is called Okwa, chosen on 29 December 2026. It has no logo yet, so none appears here.

## Cover

**The idea in one sentence.** The week is the interface: thin lines mark the days, blue means workers can rely on it, and white means it is still yours to change.

**What the cover shows.** One motif from our own subject: a week of shifts, drawn flat, seen as blocks of colour between thin day lines. No people, no icons, no logo, no product name.

| Part | Spec |
|---|---|
| Band | Full width, 320 high (200 on a phone), clipped by `radius-card` |
| Background | `color-surface-page` |
| Day lines | Seven equal columns, with a line of `border-width-hairline` in `color-schedule-header-line` between them, from top to bottom |
| Rows | Three, with `space-gap-section` above, between and below |
| Published blocks | Solid `color-shift-published-background-default`, `radius-card`. Row 1: days 1 to 2 and 4. Row 2: days 2, 3 and 6. Row 3: day 1 and days 5 to 6 |
| One strong block | Row 2, day 4 and half of day 5, in `color-button-primary-background-default`. It crosses a day line, as a night shift does |
| Draft blocks | `color-shift-draft-background-default` with a dashed line, `border-style-unconfirmed`, in `color-shift-draft-border`. Row 1: day 6. Row 3: day 3 |
| Position dots | One 12 px dot at the start of four blocks: `color-position-teal-dot`, `color-position-violet-dot`, `color-position-brown-dot`, `color-position-magenta-dot`. Not on the strong block |
| Text in the band | None. The picture is decorative, with an empty alt text |
| Under the band | "Workforce scheduling design system" in `type-display-lg-semibold` (`type-display-md-semibold` on a phone), then the idea sentence in `type-body-lg-regular`, `color-text-secondary`, up to `size-layout-text-max` wide |
| Motion | None |

## What this is for

Security contractors and residential care providers use this product to decide who works when, and to prove that every site was covered. Managers work in a dense week grid on a desktop. Workers check their own shifts on a phone. The interface stays quiet so that three things stand out: what is published, what is wrong, and what to do next. Changes happen at once, can be undone, and reach workers only when a manager publishes them.

## Principles

1. **Show what's live and what isn't.** A published shift is solid pale blue, `color-shift-published-background-default`. Anything unpublished is white with a dashed outline, `color-shift-draft-border`. Never use either look for anything else.
2. **One signal, one meaning.** The fill says published or draft, the dot says position, and an icon with a word says there's a problem. A position colour such as `color-position-teal-dot` never marks a status, and `color-status-danger-icon` never marks a position.
3. **Say it without colour.** Every state also has a word, an icon or a shape. Selected means `color-border-selected` plus a check. Short cover means `color-coverage-short-bar` plus a part-filled bar and the word Short. Print it in black and white to check.
4. **Fit the week, keep it crisp.** Small corners and a hairline edge belong to the frame (`radius-card`, `shadow-raised`). Inside it, space is for shifts: rows are `size-schedule-row-min` high and lines are one pixel of `color-schedule-day-line`. Fourteen workers fit in a 1440 by 900 window.
5. **Refuse with a reason.** When something can't be done, say why in the same place, and offer the fix if there is one. Use `color-status-danger-text` for what blocks and `color-status-warning-text` for what warns. An option that isn't possible stays visible in `color-text-secondary` with its reason under it.

## Voice and copy

Write like a good shift supervisor: calm, exact, and quick to say what to do next.

- **Start buttons with a verb and say the result.** "Publish 12 Duties", "Copy last week".
- **Errors say what happened, then what to do.** "Nothing was published. The connection dropped, so your 12 changes are still drafts. Try again."
- **Use numbers people can check.** "Ben already works 18:00 to 02:00 at Quay Street."
- **Never guess at blame or cause.** Say "That didn't save", not "You entered something wrong".
- **Use the company's own words.** Fifteen terms can be renamed, so strings hold a label such as [shift], in lower case inside a sentence and with a capital at its start. State names such as Draft and Published never change (PRD 4).
- **Keep private things private.** Colleagues see "Unavailable", never the reason (PRD 8).
- **Sentence case, British spelling, no exclamation marks.** Times are 22:00–06:00 in the interface and "22:00 to 06:00" in a sentence.

| Instead of | Write |
|---|---|
| Submit | Publish 12 Duties |
| Are you sure? | Delete 3 Duties? |
| Error: validation failed | Enter a start time |
| Cannot assign user | Can't assign. Ana's licence expired on 10 May. |
| Shift conflict detected | Overlaps Ben's Duty at Quay Street, 18:00 to 02:00 |
| No data available | No Duties this week |
| Success! | 12 Duties published. 5 Officers told. |
| 7.5 hrs | 7 h 30 min |
| On sick leave (shown to a colleague) | Unavailable |
| Click here for more | See all 14 skipped Duties |

## Visual foundations

- **Colour.** Cobalt is the only bright colour. It marks what is published, what is selected, what to do next and, in the schedule header, today's date. Slate does everything quiet: text, lines, secondary buttons. Green, amber and red belong to status and coverage. Ten position hues stay in their own family. The one exception is the pair of sign-in buttons, where the Google and Microsoft marks keep their owners' colours.
- **Type.** Manrope throughout, except the labels of the Google and Microsoft sign-in buttons, which use the fonts those companies require. Manrope is 14 px for controls, 13 for dense text and for a form's help and messages, 12 on shifts and 11 for captions, the smallest. Times, hours and counts use tabular numbers so they line up.
- **Surfaces.** White cards on a near-white page, edged by a hairline, with four depths: page, raised, overlay and dragged. No cards inside cards.
- **Shape.** Corners nest: 12 for the frame, 8 for a shift inside it. Controls are 6 at every density, and menus, cards and dialogs 12.
- **Lines.** One pixel between days and rows. Dashes mean not confirmed. Hatching means it can't be scheduled or can't be measured. Nothing else uses either.
- **Focus.** A dark ring with a white gap, so it shows on white, on pale blue and on cobalt, and is never mistaken for selection.
- **Motion.** Fast and small, always ease-out when it answers a click, all under 300 ms. Nothing animates from the keyboard.
- **Density.** Compact for the schedule and tables, comfortable elsewhere, and touch sizes whenever the pointer is a finger.

## Iconography

Material Symbols Rounded: outline by default, filled when selected. Icons are 20 px in controls and 24 for touch. At 16 px, in shifts and badges, they use weight 500 and only a short list of simple shapes. Each icon has one meaning, and a word goes with it wherever there is room. No emoji and no illustrations. The Google and Microsoft marks are brand marks, not icons, and appear only on their sign-in buttons. The full list of icons and meanings is in [design-system.md](design-system.md), section 18.
