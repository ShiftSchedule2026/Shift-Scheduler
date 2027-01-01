# Design system: core components

Version 0.2, 19 December 2026: the crisp look and a "When to use it" paragraph in every section, after a study of Vercel's Geist (design-system.md decisions 47 to 55). Version 0.1 was 14 December 2026, with sections 44 and 45 and the sign-in additions of 17 December 2026, and the sign-in pass of 18 December 2026 for PRD D34 (sections 1, 5, 36, 39, 44 and 45; the screens are in [the sign-in flow spec](flows/r0-sign-in.md)). 45 components for Release 0 and Release 1, plus the coverage strip, which ships in Release 4. Foundations and the reasons behind them are in [design-system.md](design-system.md).

**Who they serve.** Managers build rotas on a desktop, often against the clock, for sites with up to 200 workers (evidence: PRD 3, 18.3 and 22). Admins set up people, sites and licences on a desktop. Workers check and confirm shifts on their own phone, in a browser until Release 5 (evidence: release plan, epic 1.10). That managers scan for problems first, and that workers look at the phone for a few seconds on the move, are **assumptions** to test with five people from the target market before each flow is built (PRD 22).

## How to read this page

**Labels.** Shift, worker, position and the other renameable terms are written [Shift], [worker] and so on in strings. The app puts in the company's own label (PRD 4, ACC-09): in lower case inside a sentence, and with a capital at its start (design-system.md section 20). Examples use the Security preset, where Shift is Duty and Worker is Officer. All people and sites are invented.

**Shared rules.** These hold for every component, so the sections don't repeat them.

| Topic | Rule |
|---|---|
| Focus | The two-line ring: `color-focus-gap` then `color-focus-ring`, each `border-width-focus` wide, starting at `border-offset-focus`. On `:focus-visible` only, never animated |
| Hover | Colour change over `duration-hover` with `ease-feedback`, on pointer devices only |
| Pressed | Buttons and shifts also scale to `motion-scale-press` over `duration-press` |
| Targets | At least `size-control-target-min`: 24 by 24 with a mouse, 44 by 44 with a finger. Smaller marks get an invisible area |
| Disabled | Set colours, never opacity. Where people would ask why, keep it focusable with `aria-disabled="true"` and give the reason. Button says where the reason shows |
| Opacity | Never used to show the state of text, icons or a control: every state takes colour tokens, because with opacity the surface behind changes the contrast (decision 36). The one opacity token is `opacity-skeleton-dim`, for the skeleton's pulse. Entrances and exits pass through opacity for a moment, which is fine |
| Keyboard | Anything started from the keyboard happens at once, with no animation. Our wrappers set `data-keyboard` on an overlay (Popover, Menu, the select list, Dialog and its scrim, Side panel, Action sheet) and on the segmented control when the change came from the keyboard: a key event, or a click with `detail` 0. The CSS turns transitions off on `[data-keyboard]`. Tooltip uses Base UI's own `data-instant`. On Popover and Menu, Base UI's `data-instant` is not used for this, because its documented reasons include `click` and `dismiss`, so it doesn't mean the keyboard alone |
| Text | If a section doesn't name a text colour, it is `color-text-primary` |
| Sizes | Written comfortable, compact, touch. One number means it never changes |
| Tabular | Tabular numbers on: `font-variant-numeric: tabular-nums`. Declare it after any `font` shorthand in the same rule, and again on any child that sets `font`, because the shorthand resets it |
| Busy | One state with one name in code, `busy`, shown as `aria-busy="true"`. The words people see stay each section's own, such as Saving, Checking or Trying again. State rows call it Busy. Loading means content arriving, which is Skeleton's job |
| Can't be chosen | An option or item that can't be chosen right now is disabled with a reason, shown as its second line or its tooltip and linked with `aria-describedby`. State rows call it "Can't be chosen". "Unavailable" stays the product's word for a person's time off (PRD 8) |
| Base UI | From `@base-ui/react`. It brings roles, keyboard and focus movement, and no looks |

**When to use it.** Every section says when to use the component and which neighbour to use instead, so the choice is made from the spec and not from memory. Added on 19 December 2026.

**Two kinds of state.** Tables list what changes from the default. A state marked n/a doesn't apply, with the reason.

**API.** Each section ends with an **API.** line: the props and parts the builder writes, named as Base UI names them. Variants are looks only. Behaviour comes from composition. These hold for all of them:

- Every component that draws a DOM element takes `ref`, passes the remaining props through, and takes `className`.
- Composition uses Base UI's `render` prop, never `asChild`.
- Every stateful component takes the controlled prop, the `default` prop and the `on...Change` callback, as Base UI names them: `open`, `defaultOpen`, `onOpenChange`; `value`, `defaultValue`, `onValueChange`; `checked`, `defaultChecked`, `onCheckedChange`; `pressed`, `defaultPressed`, `onPressedChange`. Callbacks are written `name(arguments)`.
- `disabled`, `readOnly`, `invalid` and `busy` mean the same thing everywhere. The prose says read-only, and the prop is `readOnly`.
- `disabledReason` is the text of a disabled reason, on Button, IconButton, Menu.Item, Select.Item and SegmentedControl.Item. The component links it with `aria-describedby` and fills the tooltip where the section says the reason shows there. Where several buttons share one line, the layout around them draws it once.
- Buttons default to `type="button"`. A form's main button is `type="submit"` (Form field).
- A "Selected" row maps to one prop: `checked` on Checkbox, Radio and Switch; `pressed` on IconToggle and a segmented item; `value` on SegmentedControl, Tabs and Select; `active` on Nav.Item; `selected` on Shift chip, List row and Table row. The spec's Mixed is `indeterminate`.
- The danger family: `variant="danger"` on status surfaces such as Badge and Banner, `invalid` on fields, `level="blocks | warns | guides"` on rule findings, and Sonner's `toast.error` in code. Token names don't change.
- Sizes are `size="small | default | large"` where a component has them. The side panel keeps `wide`, because it changes only the width and its token says so. Density comes from `data-density`, never a prop.
- One meaning for each enum prop: `variant` is the look, `level` how serious a rule finding is, `tone` the colour of a count or an empty state, `kind` the shape of the data, `layout` the arrangement, and `state` a record's lifecycle.
- `open` is only ever the open state of an overlay or a collapsible. The [Open shifts] chip and row variant is `openShift` in code, because Open shift is a renameable term (PRD 4) and its label comes from the company. The shell uses `navOpen`.
- A component that needs a name asks for it. Where the name is a prop, the types require it, so the code doesn't compile without it: IconButton's `label`, a toast's message, a StatusBadge's text. Where it is a part of a compound component, a lint rule and an axe test check it, because types can't: a Button's text children, a field's `Field.Label` inside `Field.Root` (a search field may use `aria-label` instead, because icon `search` shows what it is), and a Dialog's `Dialog.Title`.
- Libraries with other names are wrapped: React Aria's `isDisabled`, `isReadOnly`, `isInvalid` and `onChange`, and input-otp's `onChange` and `maxLength`, become the names above.

## 1. Button

**Purpose and release.** Starts one clear action. Release 0, PRD 22. The Google and Microsoft variants sign a person in with that company's account: Release 1, on the sign-in and sign-up pages, epic 1.1 (ACC-01 in the feature list, PRD 18.1 NFR-SEC-03). PRD D34 moved them out of Release 0, so they aren't on the Release 0 sign-in screens (R0-12, Out of scope). Their spec below is kept as it was for Release 1, apart from the lines PRD D34 changed.

**When to use it.** For an action on this page: saving, publishing, adding, opening a dialog. To go to another page, use Link, except where the way on is the page's one main action, as in Empty state, No permission and Not found: then it looks like a button and renders as a link (`render`). Where an icon alone says it and space is short, use Icon button. For several related actions behind one trigger, use a menu button (Menu). To turn a setting on or off, use Switch, and to switch between two to four views, use Segmented control.

**Anatomy.** Container, optional leading icon, label, optional `keyboard_arrow_down` for a menu button. While busy, icon `progress_activity` takes the place of the leading icon. The Google and Microsoft variants have the company's own mark at the start, the label, and while busy icon `progress_activity` at the end, so the mark never leaves.

**Variants.**

| Variant | Use | Fill, text, outline |
|---|---|---|
| Primary | The main action. One per screen | `color-button-primary-background-default`, `color-button-primary-text`, none |
| Secondary | Other actions beside it | `color-button-secondary-background-default`, `color-button-secondary-text`, `border-width-control` in `color-button-secondary-border`. The outline is a light hairline: the label is what shows it is a button (decisions 48 and 109) |
| Quiet | Low emphasis, such as Cancel or Discard | `color-button-quiet-background-default`, `color-button-quiet-text`, none |
| Danger | Confirms something that can't be undone. Only inside a dialog | `color-button-danger-background-default`, `color-button-danger-text`, none |
| Inline | An action inside a sentence, such as "Send a new code" in a code card's quiet line (section 36). Never on its own line | No fill and no outline. Text as Link in a sentence: `color-link-default`, medium weight, never underlined (decisions 59 and 83) |

**Inline.** It does something, so it is a `<button>`, but it reads as part of the sentence, in the sentence's own type. Hover, focus and pressed are Link's: `color-link-hover`, the ring with `radius-inline-focus` corners, `color-link-pressed`, and no press scale. Disabled: `color-text-disabled`, no underline, its reason where the card already says it (the Banner, the field's message or the offline strip). Busy: the label changes to what is happening ("Sending…") with no spinner, and keeps its width. Its status line, if it has one, sits `space-gap-field` under the sentence, looking as the reason line. When what it did failed, a danger Banner under the card's title says so, not this line (decision 87). It wraps as one piece: when the sentence runs out of room, the whole label moves to the next line. Inside a sentence it is exempt from target size, as a link is.

**Menu buttons and provider buttons.** Not variants. A menu button is a Menu trigger drawn as a secondary or quiet button, and the two provider buttons are their own component, `ProviderButton` (see API). Their looks:

| Button | Use | Fill, text, outline |
|---|---|---|
| Menu button | Secondary or quiet, opens a menu | As its base, with the arrow at the end |
| Sign in with Google | Signs in with a Google account. Sign-in and sign-up pages, from Release 1. Always with Sign in with Microsoft | `color-button-secondary-background-default`, `color-button-google-text`, `border-width-control` in `color-button-google-border` |
| Sign in with Microsoft | Signs in with a Microsoft account. Sign-in and sign-up pages, from Release 1. Always with Sign in with Google | `color-button-secondary-background-default`, `color-button-microsoft-text`, `border-width-control` in `color-button-microsoft-border` |

**Google and Microsoft.** Both companies publish rules for these buttons. The sources are [Google's branding guidelines](https://developers.google.com/identity/branding-guidelines) and [Microsoft's](https://learn.microsoft.com/en-us/entra/identity-platform/howto-add-branding-in-apps), both read on 17 December 2026. The official marks come from the files those pages link to. Where a rule exists it wins over our tokens, and the last column says where they differ. Where the rules say nothing (corners, hover, pressed, focus, disabled, busy and width), our Button rules apply.

| Part | Sign in with Google | Sign in with Microsoft | Against our system |
|---|---|---|---|
| Mark | Google's standard-colour "G", 20 by 20, from Google's official file | Microsoft's four-square logo, 19 by 19, from Microsoft's official file | Never redrawn, recoloured, greyed or swapped for an icon. A brand mark, so it isn't in the icon table |
| Label | "Sign in with Google" in `type-provider-google-medium`, Google Sans Medium 14/20 | "Sign in with Microsoft" in `type-provider-microsoft-semibold`, Segoe UI Semibold 15, or the system font where the device has no Segoe UI | Not Geist: each company names its font. Microsoft's own Fluent 2 uses the system font where Segoe UI is missing. Confirmed 18 December 2026 ([Fluent 2 typography](https://fluent2.microsoft.design/typography)) |
| Colours at rest | White fill, Google's stroke and label colours | White fill, Microsoft's border and label colours | Google's stroke measures 4.53 on white, firmer than our hairline at 1.21. Google's rule wins. Microsoft's border measures 3.36, also firmer than ours, and Microsoft's rule wins too |
| Height | 40 | 41 | Each as its company draws it, at every pointer, not `size-control-default`. On touch an invisible area makes the target 44 high |
| Insets | 12 from the start edge to the G, 10 from the G to the label, at least 12 after the label | 12 inside the border to the logo, 12 from the logo to the label, at least 12 after the label | Fixed numbers from each company. They don't change with density |
| Corners | `radius-control` | `radius-control` | Neither company fixes the corners of a custom button. Google's ready-made files come with 4 px corners or as a pill, and Microsoft's are drawn square. 6 keeps the pair in line with the fields and buttons beside them. Our reading, confirmed 18 December 2026 |
| Width | Full width of the form column | The same | Google asks that its button is no less prominent than any other company's, so both get the same width and weight |
| Label place | Centred in the button, as Google's own wide button places it, and never closer to the G than 10 | Centred, and never closer to the logo than 12 | When centring would break that gap, as with 200% text, the label follows the mark at the gap and wraps |

**Sizes.** Height `size-control-default` (40, 32, 44) or `size-control-small` (32, 28, 44). Sides `space-inset-control`, and `space-inset-control-icon-side` where there is an icon. Corners `radius-control` or `radius-control-small`. Icon `size-icon-default`, gap `space-gap-icon`. Text `type-body-md-medium`. Smallest width 64 px. Full width on phones when it is the only action. Google and Microsoft take their sizes from the table above.

**States.**

| State | Primary | Secondary | Quiet | Danger | Google, Microsoft |
|---|---|---|---|---|---|
| Hover | `color-button-primary-background-hover` | `color-button-secondary-background-hover`, border `color-button-secondary-border-hover` | `color-button-quiet-background-hover` | `color-button-danger-background-hover` | The secondary hover fill. The border stays `color-button-google-border` or `color-button-microsoft-border`, and the mark and label don't change |
| Focus | Ring | Ring | Ring | Ring | Ring |
| Pressed | `color-button-primary-background-pressed` | `color-button-secondary-background-pressed`, border `color-button-secondary-border-hover` | `color-button-quiet-background-pressed` | `color-button-danger-background-pressed` | The secondary pressed fill. The border stays the company's own |
| Selected or open | n/a, it acts once | Menu open: pressed fill | Menu open: pressed fill | n/a | n/a, it acts once |
| Disabled | `color-button-disabled-background`, `color-button-disabled-text` | As primary: `color-button-disabled-background`, `color-button-disabled-text`, no outline (decision 54) | `color-button-disabled-text`, no fill | As primary | As secondary, but the mark keeps its colours, because neither company allows a grey mark |
| Busy | Keeps its width and fill. Spinner, label says what is happening | Same | Same | Same | The mark and label stay. The spinner sits at the end, in the label colour |
| Error | n/a. The error shows beside the form or in a toast | Same | Same | Same | n/a. The sign-in page says what went wrong, under Behaviour |

Every disabled button gives its reason. Where it shows is under Behaviour.

**Behaviour.** A busy button ignores more presses. The spinner turns once per `duration-spinner-turn` with `ease-constant`, and appears only after 300 ms. Two buttons side by side are `space-gap-close` apart, with the primary last, on desktop and when stacked on a phone, where last means nearest the thumb and the bottom bar. The reading order and the tab order follow what is seen.

**Under a full-width main button** a second choice is centred on it, and information starts at the start edge (decision 85). A second choice, such as "Skip for now", is a standalone link, not an outlined button. Information is a quiet line, a status line or a reason. An error never goes there: it is a Banner under the title (decision 87). A quiet line with an inline button in it, such as "Didn't get it? Check your spam folder. Send a new code", is a sentence, so it starts at the edge too. One action at most sits there. Another goes by the thing it changes, or in the signed-out corner. A link about a field, above the button, stays at the field's start edge.

**Where a disabled button's reason shows.** A button is disabled only when something outside the form stops it, such as being offline, the person's role or a lock, and then it always says why. A form that isn't finished keeps its button working: pressing it shows the errors, as Form field says. The reason is a short phrase with no full stop, such as "You're offline", or one or two sentences when there is a next step.

| Where the button sits | Where its reason shows |
|---|---|
| A form, card, dialog, popover, list or the signed-out card | On a line under the button, `space-gap-field` below it, in `type-body-sm-regular` (decision 71) and `color-text-secondary`, from the button's start edge. Buttons side by side share one line under the row, and buttons in the rows of a list share one line under the list |
| A bar at the foot of a phone screen, sheet or full-screen dialog | On a line above the button, inside the bar, so it stays in view |
| A page header, toolbar, bulk bar, banner or table cell, where a line would make the bar taller | No line. With a mouse, the button's Tooltip gives the reason on hover and focus. On touch, a tap on the button opens a plain Popover with the reason |
| Beside words that already say it, such as a field's message just above | Nothing more. The button points to those words |

Several buttons disabled for one reason, such as being offline, say it once: one line for the group, or the same tooltip on each. Icon buttons use their tooltip and menu items their second line, as their own sections say. The reason appears and goes with the disabled state, with no animation.

**Google and Microsoft, together.**

- They always appear as a pair, Google first, one under the other, `space-gap-related` apart. Never one without the other. Where the pair sits on the page belongs to the sign-in and sign-up page specs.
- A press opens Google's or Microsoft's own page. Nothing changes on our side until the person comes back.
- Back and signed in: the person carries on as after the password step. Whether the emailed second step of PRD D34 follows a Google or Microsoft sign-in is open for both founders (Release 1), so this spec doesn't say.
- Back and not signed in: if the person cancelled, the page shows nothing new. If Google or Microsoft didn't answer, a danger Banner in the card says so. If no account uses that email address, an info Banner says so. If the address already signs in with a password, an info Banner asks for the password once, to connect the account, and the second step follows where PRD D34 asks for it after a password. After that, Google or Microsoft alone signs the person in, matched on that company's own user ID. Accounts are never joined on the email address alone, because Microsoft's guidance is that the email claim isn't proof of who owns the address.
- To check in Release 1: the "No account uses" Banner says whether an address has an account. The email routes keep that hidden (R0-09 AC3, R0-10 AC5), so this wording is checked against them when the pair comes back. Its "your company" is also a renameable term on a page with no company to take a label from, so it changes then too. The Release 0 no-company page says "employer" for the same reason, kept by the designer on 18 December 2026; the founders confirm it with the other sign-in questions.
- The wording is "Sign in with" on the sign-up page too, because Microsoft offers no sign-up wording and the pair should match. Google allows "Sign in with Google" there.
- Copy near the Microsoft button that names the kind of account says "work or school account", never "business", "enterprise" or "corporate account", as Microsoft asks. None does by default.
- Light versions only. Dark versions wait for dark mode (design-system.md, Later list).

**Keyboard and screen reader.** Enter or Space. While busy, set `aria-busy="true"` and keep focus on the button. Announce the result in a live region. A disabled button with a reason uses `focusableWhenDisabled`, and points to its reason with `aria-describedby` wherever the reason shows. A reason given in a tooltip is also in visually hidden text, so the button's description holds it without the tooltip. Google and Microsoft: the name is the label, and the mark is hidden from screen readers with an empty text alternative.

**Content limits.** Starts with a verb, 1 to 4 words. The toast that confirms it repeats the verb in the past tense: "Publish 12 [Shifts]", then "12 [Shifts] published". A renamed label of 30 letters may push it to two lines. The height grows and the text stays centred. Never shorten it. The Google and Microsoft labels never change. Microsoft allows "Sign in" alone where space is short, but we don't use it, because it would read the same as our own Sign in button.

**Phone.** 44 high. A form's main button sits in a bar at the bottom, above the safe area, except on a signed-out card, where it stays in the card under its fields (App shell, decision 44). Google and Microsoft: full width, stacked, at their own heights with a 44 high target.

**Example copy.** "Publish 12 Duties" (busy: "Publishing 12 Duties"), "Add [shift]", "Save as draft", "Discard changes", "Cancel". Not "Submit", "OK" or "Yes". Disabled reason: "You're offline".

| Google and Microsoft | Copy |
|---|---|
| Labels | Sign in with Google. Sign in with Microsoft |
| Back, the company didn't answer | Danger Banner: "Google sign-in didn't finish. Try again, or sign in with your email and password." The same with "Microsoft" |
| Back, no account uses the address | Info Banner: "No account uses ana@harbourgate.example. Sign in with the email address your company has for you." To check in Release 1, under Behaviour |
| Back, the address already signs in with a password | Info Banner: "ana@harbourgate.example already signs in with a password. Enter it once to connect your Google account." The same with "Microsoft" |
| Disabled reason, under the pair | You're offline |

**Builds on.** Base UI Button. We add variants, the busy state, the width lock and all looks. Google and Microsoft: the same Base UI Button with our own markup, each mark from the company's official file, and each label font. No Google or Microsoft script on the page, and the sign-in is a redirect from our server.

**API.** `<Button variant="primary | secondary | quiet | danger | inline" size="default | small" busy disabled disabledReason focusableWhenDisabled render>`. Children: an optional leading `<Icon>`, the label, an optional trailing `<Icon>`. The component sets `data-icon-start` or `data-icon-end` for the shorter inset, so there are no `leftIcon` or `rightIcon` props. A menu button is `<Menu.Trigger render={<Button variant="secondary" />}>`, not a variant. Sign in with Google and Microsoft are `<ProviderButton provider="google | microsoft" busy disabled disabledReason focusableWhenDisabled>`, with their fixed label, mark, font and height.

## 2. Icon button

**Purpose and release.** An action whose icon people already know, where a label won't fit. Release 0, PRD 22.

**When to use it.** When the icon alone is widely known (close, more, next week) and space is short, as in a toolbar, a row or a header. Where the icon isn't obvious, use Button with a label. This matters most on a phone, which has no tooltips. To switch something on and off, use the IconToggle below. To go somewhere, use Link.

**Anatomy.** Square container, one icon, optional count, tooltip with its name.

**Variants.** Quiet (default), bordered (in a toolbar, styled as the secondary button: its fills for rest, hover and pressed, and `color-button-secondary-border`, which turns `color-button-secondary-border-hover` on hover and press; disabled, it takes `color-button-disabled-background` and no outline, as Button's secondary does), with count. A button that switches on and off isn't a variant: it is `IconToggle` (see API), with the same looks and the Selected row below.

**Sizes.** Width and height `size-control-default` or `size-control-small`. Icon `size-icon-default`. Corners `radius-control`.

**States.**

| State | What changes |
|---|---|
| Default | Icon `color-button-quiet-text`, fill `color-button-quiet-background-default` |
| Hover | `color-button-quiet-background-hover`, and the tooltip opens |
| Focus | Ring, and the tooltip opens |
| Pressed | `color-button-quiet-background-pressed` |
| Selected | `color-button-quiet-background-selected`, icon filled, in `color-button-quiet-text-selected` |
| Disabled | Icon `color-icon-disabled`. Tooltip gives the reason. On touch, a tap opens a plain Popover with the reason (Button) |
| Busy | Icon becomes `progress_activity`, turning |
| Read-only, error | n/a, it holds no value |

**Behaviour.** A toggle keeps the same name in both states and changes only its pressed state. A count uses `color-count-background-default` with `color-count-text-default`, or the attention pair when someone must act: `color-count-background-attention` with `color-count-text-attention`. Zero shows no count. Above 99 it shows 99+.

**Keyboard and screen reader.** Enter or Space. The name is required and matches the tooltip. Toggles use `aria-pressed`. Add a count to the name: "Inbox, 3 unread".

**Content limits.** Name of 1 to 4 words.

**Phone.** 44 by 44. No tooltips on touch, so use a button with a label when the icon isn't obvious. A disabled icon button opens a plain Popover with its reason when tapped (Button).

**Example copy.** Names: "Previous week" with icon `chevron_left`, "Next week" with icon `chevron_right`, "Back" with icon `arrow_back`, "More actions for Ana Kowalska" with icon `more_vert`, "Close".

**Builds on.** Base UI Button and Toggle, with our Tooltip. We add the name requirement as a type check, the filled icon and the count.

**API.** `<IconButton label="Next week" icon="chevron_right" variant="quiet | bordered" size="default | small" count={3} countTone="default | attention" busy disabled disabledReason focusableWhenDisabled render>`. `label` is required: it names the button and fills its Tooltip. The toggle is `<IconToggle>`, on Base UI Toggle, with the same props plus `pressed`, `defaultPressed` and `onPressedChange(pressed, eventDetails)`.

## 3. Link

**Purpose and release.** Goes somewhere. A button does something. Release 0, PRD 22.

**When to use it.** To go to another page, record or site. To do something on this page, use Button. Where the way on is a page's one main action, it looks like a button and renders as a link (Button, When to use it). The way up from a page is Breadcrumb and back link.

**Anatomy.** Text, and for another site, icon `open_in_new` after it.

**Variants.** In a sentence (medium weight), standalone (the weight of the text around it), quiet (a record name in a table, in `color-text-primary`, `color-link-default` on hover). None is ever underlined (decision 83). A new tab isn't a variant: a link to another site that opens in a new tab adds icon `open_in_new` by itself (see API).

**Sizes.** Follows the text around it. A standalone link has a target of `size-control-target-min` high. Icon `size-icon-small`.

**States.**

| State | What changes |
|---|---|
| Default | `color-link-default`. In a sentence, medium weight, so colour isn't the only mark (WCAG 1.4.1) |
| Hover | `color-link-hover`, two steps darker, over `duration-hover` |
| Focus | Ring with `radius-inline-focus` corners |
| Pressed | `color-link-pressed` |
| Visited | Looks the same. See decision 23 in design-system.md |
| Disabled | n/a. If it can't be followed, show plain text and say why |
| Selected, loading, error, read-only | n/a, it holds no state |

**Behaviour.** Same tab unless leaving would lose work or it opens a file.

**Keyboard and screen reader.** Enter. The text makes sense alone. New tab adds "opens in a new tab" to the name.

**Content limits.** 1 to 6 words. Wraps with the sentence, never shortened except as a record name in a table cell.

**Phone.** Standalone links are 44 high. Links in a sentence are exempt from target size, so don't put two close together.

**Example copy.** "View licence", "See all 14 skipped [shifts]", "How publishing works". Not "Click here".

**Builds on.** Plain `<a>` with the router's link. No library part needed.

**API.** `<Link href variant="inline | standalone | quiet" render={<RouterLink />}>`. `target="_blank"` adds the `open_in_new` icon and ", opens in a new tab" to the name by itself, so a new tab isn't a variant.

## 4. Form field

**Purpose and release.** The frame round every input: label, help, error. A core component in PRD 22. Release 0.

**When to use it.** Round every input in a form: a text field, select, checkbox or radio group, shift time field or one-time code. A value's own message belongs here. What a scheduling rule found about it goes in Field check, and a message about the whole form or page in a Banner.

**Anatomy.** Label, optional mark, help tip (icon `info`, right after the label), control, then one line below for a message when there is one. Errors show icon `error`, warnings icon `warning`. Help is never a line under the field (decision 84).

**Variants.** Label above (default). Label at the side, for setting rows. Group, with a `<legend>` over several controls.

**Sizes.** Label to control `space-gap-field`. Control to message the same. Between fields `space-gap-form`. Label `type-body-md-medium`, help and message `type-body-sm-regular` (decision 71). Icon `size-icon-small`, centred on the message's first line. Form column up to `size-layout-form-max`.

**States.**

| State | What changes |
|---|---|
| Default | Help icon in `color-text-secondary`. On hover `color-text-primary` |
| Help open | The tip (Tooltip) over the icon, never past the field's edges and no wider than its words. Nothing in the form moves |
| Hover, focus, pressed | On the control, not the frame |
| Filled | Nothing moves. Labels never float |
| Disabled | Label `color-text-disabled`. The help tip says why |
| Read-only | Label and help stay normal |
| Busy | "Checking…" shows under the field while a check runs |
| Error | The message opens under the field, in `color-text-error` with the icon. The help tip stays. The control gets its error outline |
| Warning | The message is in `color-text-warning` with the icon. The form can still be saved |
| Selected | n/a |

**Behaviour.** Mark the optional fields "(optional)", not the required ones. Check a field when the person leaves it, not while typing. Once it has an error, check on every change so the error goes as soon as it is fixed. Typing only ever takes a message away: a different error waits until the person leaves the field or submits, and "This one has 9 characters" goes at the first key, because its count would be wrong. So nobody is told off letter by letter, and a screen reader isn't interrupted at every key (decision 65). On a signed-out card, a message that opens slides what's under it down and is uncovered at the same rate, and one that goes leaves its room until the card changes, so typing moves nothing (App shell). On save, move focus to the first field with an error. With three or more errors, also show a danger banner at the top that lists them as links. Fields sit in a `<form>`. Its main button is `type="submit"` and every other button is `type="button"`, so Enter in a one-line field submits through the main button, on the same path as a press. While the main button is disabled with a reason, Enter does nothing. In a text area Enter adds a line, and Command or Control with Enter submits.

**Keyboard and screen reader.** The label is a real `<label>`. The help icon is a button named "About {field}", after the label and before the control in the focus order. It opens on focus, and Escape closes it. Help and message are linked with `aria-describedby`, and errors also set `aria-invalid="true"`. Messages that arrive later sit in a polite live region.

**Content limits.** Label 1 to 4 words, wraps at 30 letters. Help up to two short sentences, 80 characters. Errors say what happened and what to do, in up to two lines. Two sentences that don't share a line break between them, not inside one. Never shortened.

**Phone.** One column. Nothing sits beside anything else except start and end times. A tap on the help icon opens the tip, and a tap anywhere closes it. Its target is 44 by 44.

**Example copy.** Label "Site name", help "Officers see this on their Duties". Error "Enter a site name". Error "That email is already on your Officers list. Search for it instead."

**Builds on.** Base UI Field and Fieldset. We add the help tip, the warning level and the summary banner.

**API.** Compound, on Base UI Field: `<Field.Root name invalid disabled orientation="vertical | horizontal" validationMode="onBlur">`, `<Field.Label optional>`, `<Field.Control>` or any control, `<Field.Help>` (the icon and its tip, wired to the control as its description), `<Field.Error>`, `<Field.Warning>`. A group is `<Fieldset.Root>` with `<Fieldset.Legend>`.

## 5. Text field

**Purpose and release.** One line of text. Release 0, PRD 5.1.

**When to use it.** For free text: a name, an email address, a note. Choose from a fixed list with Select, or Combobox when there are more than 10 options. A [shift]'s start, end and length are a Shift time field, a code from an email is a One-time code field, and several lines are the text area variant below.

**Anatomy.** Box, optional leading icon or prefix, text, optional trailing part (clear, show password, unit).

**Variants.** Plain, email, password with a show password toggle (icon `visibility`, outline while the password is hidden and filled while it shows, as every switched-on icon), search (icon `search`, with icon `close` to clear), with prefix or unit, text area (same look, at least three lines, with a count when there is a limit).

**Sizes.** Height `size-control-default` (40, 32, 44). Sides `space-inset-field`. Corners `radius-control`. Text `type-body-md-medium` (decision 92), for what is typed, the placeholder and a prefix or unit; it is 16 px on touch so iOS doesn't zoom. Icon `size-icon-default`.

**States.**

| State | Fill | Outline | Other |
|---|---|---|---|
| Default | `color-field-background-default` | `border-width-control`, `color-field-border-default`, soft on purpose (decision 108) | Placeholder `color-text-secondary` |
| Hover | Same | `color-field-border-hover` | |
| Focus | Same | `color-field-border-active`, plus the ring | |
| Pressed | n/a, it takes focus | | |
| Filled | Same | Same as default | Text `color-text-primary` |
| Disabled | `color-field-background-disabled` | `color-field-border-disabled` | Text `color-text-disabled` |
| Read-only | `color-field-background-read-only` | `color-field-border-default` | Normal text, can be copied. Icon `lock` at the end. The border stays, so it never looks disabled (decision 29) |
| Busy | Same | Same | Small spinner at the end |
| Error | Same | `border-width-error`, `color-field-border-error` | Message below |
| Warning | Same | `color-field-border-warning` | Message below |
| Selected | n/a | | Selected text uses the browser's own colour |

**Behaviour.** A placeholder shows a format, never the label or an instruction people need later. Passwords can be pasted. A new password needs 12 characters or more and is refused when it appears in the breached-password list (R0-09 AC2, PRD D34). The length is checked as the person leaves the field and again on submit. The breach check comes back from the server on submit, as a `validation_failed` issue on the password, and the message never says how many breaches. No rules about capitals, digits or symbols, and no strength meter: the help tip asks for length and suggests a few words. From the first character its icon gives way to a ring the size of `size-icon-small`, in the same box, that shows how far along the length is. It fills by a twelfth with each character, at once, and at 12 becomes a tick in `color-status-success-icon` over `duration-hover`. It still opens the tip, and it is hidden from screen readers, because the description says the rule (decisions 65 and 84). While a password field has focus and Caps Lock is on, its message line shows a warning, which goes when Caps Lock goes off. A line that opened would push the button down at a key press, so on SI-1 the warning sits at the end of the row that holds "Forgot your password?" (decision 65). What a browser or a password manager fills in looks like any other text: `:autofill` takes the field's own fill and text colours, not the browser's tint. A search runs 200 ms after the last key. A press on the box whose target isn't the input or one of the box's buttons focuses the input, so the icon, the unit and the padding all count. Handle `mousedown` on those targets and prevent its default, so nothing else takes focus. Presses on the text itself are left alone, so the caret lands where the person clicks. Clear empties the field and puts focus back in it.

**Keyboard and screen reader.** Escape clears a search field. The show password button is a toggle named "Show password" in both states, with `aria-pressed` carrying whether the password shows. It comes straight after its input in the focus order. A press on it leaves the cursor where it was in the password, and the icon opens like an eye over `duration-reveal` for a pointer; from the keyboard it changes at once. Set `type`, `autocomplete` and `inputmode` from this table, so phones show the right keyboard and browsers only fill in what belongs to the person:

| Field | Attributes |
|---|---|
| Email on sign-in, sign-up, asking for an emailed code, invite acceptance and password reset | `type="email" autocomplete="username" spellcheck="false" autocapitalize="none"` |
| Password on sign-in, and where Your account asks for it again | `type="password" autocomplete="current-password"` |
| New password | `type="password" autocomplete="new-password" minlength="12" passwordrules="minlength: 12;"`. The form has `noValidate`, so our messages show instead of the browser's |
| The account's email beside a password, where the person doesn't type it | A read-only field, or a hidden input, with `type="email" autocomplete="username"` and the address as its value, so a password manager saves or fills the right account |
| The person's own name, email and phone, on Your account | `autocomplete="name"`; `type="email" autocomplete="email" spellcheck="false"`; `type="tel" autocomplete="tel"` |
| Someone else's details: a [worker]'s name, email or phone, a [site]'s name or address | The same `type`, with `autocomplete="off"`, so the browser never offers the manager's own details. Names and codes add `spellcheck="false"` |
| Codes and references, such as a company code | `autocomplete="off" autocapitalize="characters" spellcheck="false"` |
| Search | `type="search" autocomplete="off" spellcheck="false" enterkeyhint="search"`. The browser's own clear button is hidden, so it doesn't sit beside ours |
| Whole numbers with a unit, such as minutes and hours | `type="text" inputmode="numeric"`. Lengths are never typed as decimals (decision 13) |
| One-time code | As One-time code field |

**Content limits.** Set the width by the expected answer, not the column. Labels stop at 30 characters and show a count from 20: "24 of 30".

**Phone.** Full width, 44 high.

**Example copy.** Placeholder "name@company.com". Search "Search [workers]". Error "Enter an address like ana@harbourgate.example". New password help "At least 12 characters. A few words you'll remember work well." Too short "Use at least 12 characters. This one has 9 characters." Breached "This password was found in a data breach elsewhere, so it isn't safe. Choose another." Caps Lock "Caps Lock is on". The sign-in pages' strings, with keys, are in [the sign-in flow spec](flows/r0-sign-in.md), section 12.

**Builds on.** Base UI Input inside Field. We add the parts at each end, the count and the read-only look.

**API.** Compound: `<TextField.Root value defaultValue onValueChange(value, eventDetails) disabled readOnly invalid busy>`, `<TextField.Start>`, `<TextField.Input type inputMode autoComplete>`, `<TextField.End>`, `<TextField.Count max={30}>`. `<PasswordField>`, `<SearchField debounce={200}>` and `<TextArea>` are ready-made compositions of it.

## 6. Select and combobox

**Purpose and release.** Choose from a list. Options that can't be chosen stay visible and say why. Release 0, PRD 5, 5.6 and 6 (SCH-04).

**When to use it.** For a value from a list. Up to 10 options, Select. More than 10, or when people know what they're looking for, Combobox. Two to five options that should all show at once, Radio. To switch between views of the same page, Segmented control, unless the labels are renamed or long, which come back here (Segmented control, Content limits). For actions rather than values, Menu.

**Anatomy.** Field with the value and icon `keyboard_arrow_down`. List with optional search, optional group headings, options. Each option has an optional leading part (position dot or avatar), label, optional second line, and icon `check` when chosen.

**Variants.** Select (up to 10 options), combobox (more than 10, searchable), multiple, options with a description, options with a reason.

**Multiple (decision 101).** The field holds what's chosen as names on `color-surface-hover`, 28 high, `radius-control-small`, `type-body-sm-medium`, with a position dot where there is one. The field grows to hold them, up to eight, and then says "+6". Each name has a cross (icon `close`) to take it out. The cross is a short cut for a pointer: it isn't a tab stop, and on touch it isn't there, because the list does the same. In the list each option has a tick box in front instead of the check after it, and no selected fill. "Select all 14" comes first, half ticked when some are chosen. The list stays open while you choose, and doesn't move when the field grows. A form uses this for any number of options, not a column of checkboxes.

**Sizes.** Field as Text field. List: width of the field, between `size-menu-min` and `size-menu-max`, `radius-menu`, inset `space-inset-menu`. Option at least `size-row-menu-item` high (36, 32, 48), sides `space-inset-menu-item`, `radius-menu-item`. With a second line it grows, and the check is centred in it (decision 102). The list shows up to 8 options, then scrolls. A search field at the top of the list takes `radius-menu-item`, the list's corner less its inset, so the corners nest. The phone sheet is a different container, and its search field keeps `radius-control`.

**States.**

| State | What changes |
|---|---|
| Field default, hover, focus, disabled, read-only, error | As Text field |
| Open | Field outline `color-field-border-active`. List on `color-surface-overlay` with `shadow-overlay`, at `z-menu` |
| Option hover | `color-surface-hover` |
| Option highlighted from the keyboard | `color-surface-hover` and the ring inside, at `border-offset-focus-inset`, as Menu. In the combobox, focus stays in the search field, so the ring follows the highlighted option as the arrow keys move it. While the pointer is over the highlighted option, the fill alone marks it |
| Option pressed | `color-surface-pressed` |
| Option selected | `color-surface-selected`, `color-text-selected` and a check |
| Option can't be chosen | Label `color-text-secondary`, no hover fill. Second line gives the reason with icon `error` in `color-status-danger-icon` |
| Option allowed with a warning | Second line with icon `warning` in `color-status-warning-icon`. Can be chosen |
| Loading | Three skeleton options, or a spinner with "Looking for more" at the end |
| No match | "No [workers] match “Tom”" and, where allowed, an action to add one |
| Failed | "The list didn't load." and "Try again" |

**Behaviour.** Opens from the field over `duration-menu-open`, scaling from `motion-scale-open` and moving `motion-offset-open`, and closes over `duration-menu-close`. Options that can be chosen come first, then ones with a warning, then ones that can't be chosen under "Can't take this [shift]". An option that can't be chosen can be highlighted so its reason is read, but not chosen. Base UI's `disabled` on Select.Item makes an item ignore interaction, and its docs don't say whether such an item can still be highlighted: confirm against the installed version at build. If it can't, the item stays enabled and our wrapper refuses the choice. Reasons for time off and sick leave say only "Unavailable" (PRD 8, AVL-06).

**Keyboard and screen reader.** Up and Down move, Home and End jump, typing finds a match, Enter chooses, Escape closes and keeps the old value. Options that can't be chosen use `aria-disabled="true"` and the reason is part of the option's description. The trigger is a `<button>`, as Base UI renders it. The field's label names the trigger with `aria-labelledby`. A click on the label focuses the trigger and doesn't open the list. Announce the number of results after a search.

**Content limits.** Option labels wrap to two lines. Reason up to one line of 45 characters. Show the 30-letter position in full in the list and shortened in the field.

**Phone.** Opens as a full-height sheet with the search at the top. Same content, same order.

**Example copy.** Placeholder "Choose [position]". Reasons: "Licence expired 10 May", "Works 18:00–02:00 at Quay Street", "Doesn't hold Door supervisor", "Unavailable". Warning: "40 h this week, over by 4 h".

**Builds on.** Base UI Select and Combobox. We add the reason line, grouping by availability, the phone sheet (Base UI Drawer) and all looks.

**API.** Base UI anatomy: `<Select.Root value defaultValue onValueChange open defaultOpen onOpenChange multiple disabled readOnly name items>` with Trigger, Value, Popup, Group, GroupLabel and Item. We add `<Select.ItemReason level="blocks | warns">`. An option that can't be chosen is `<Select.Item value disabled disabledReason>` with its reason, and stays highlightable (see Behaviour). Combobox is the same, plus `inputValue` and `onInputValueChange`. The phone sheet is internal, not a prop.

## 7. Shift time field

**Purpose and release.** Sets start, end and shows the length in one place. Release 1, PRD 6 (SCH-03) and 18.5.

**When to use it.** To set when a [shift] starts and ends and see its length, and from Release 2 a part day of [time off]. A date is chosen in the date picker, which opens in a Popover and is specified in a Release 1 batch (Later). Free text is a Text field.

**Anatomy.** Start field, the word "to", end field, then the length and, when it applies, "next day". One label and one message line for the group.

**Variants.** Start and end. With unpaid break in minutes. From a template, which fills both. Part day, for time off in Release 2.

**Sizes.** Each time box as Text field, at least 96 px wide in 24-hour format and 112 px in 12-hour, and wider when the text grows, so the digits keep their insets. Text `type-body-md-medium`, tabular. Length `type-body-md-regular`, tabular, `space-gap-related` after the end box.

**States.**

| State | What changes |
|---|---|
| Default, hover, disabled, read-only | As Text field, for both boxes |
| Focus | Ring round the box. The active part (hours, minutes, am or pm) has a `color-surface-selected` fill, `color-text-selected` and `radius-inline-focus` corners |
| Partly filled | Empty parts show "--". No error until the person leaves the group |
| Overnight | "next day" appears after the end box. Nothing to switch on |
| Pressed, selected | n/a |
| Busy | Length shows "Checking…" while the server works out a clock-change night |
| Error, same time | "Start and end can't be the same" |
| Error, time doesn't exist | "Clocks go forward at 01:00, so 01:30 doesn't exist on 28 March. Choose another time." |
| Question, time happens twice | Two radios under the field: "01:30 BST, before the clocks go back" and "01:30 GMT, after" (PRD 18.5 NFR-TIME-03) |
| Warning | A long shift: "That's 14 h. Check the end time." |

**Behaviour.** An end earlier than the start means the next day. The length comes from the server in UTC, so a clock-change night shows 7 h or 9 h. If start moves, end moves with it and the length stays, until the person sets the end. Format follows the user's setting. The site's zone follows the length when the form isn't already under a site heading.

**Keyboard and screen reader.** Type digits to fill each part and move on. Up and Down change the part, Left and Right move between parts. Group named "Time". Parts are named "Start, hours" and so on. The length is a polite live region: "8 hours, ends next day". The group takes React Aria's own label, styled as the Form field label. It names the group, and a click on it focuses the start box's hours.

**Content limits.** Digits never wrap or shorten. On a narrow panel the length moves under the boxes.

**Phone.** Two boxes side by side, 44 high, with a number keypad. The length is below.

**Example copy.** "22:00 to 06:00, next day, 8 h". "18:00 to 02:30, next day, 8 h 30 min, less 30 min break".

**Builds on.** React Aria TimeField, twice, inside our Form field. We add the pair, the length, overnight, the clock-change question and the looks. Base UI has no time field.

**API.** `<ShiftTimeField value defaultValue onValueChange(value) hourCycle={24} breakMinutes timeZone disabled readOnly invalid>`, where `value` holds `start` and `end`. It wraps React Aria TimeField twice and maps React Aria's `isDisabled`, `isReadOnly`, `isInvalid` and `onChange` to these names.

## 8. Checkbox

**Purpose and release.** Pick any number, or agree to one thing. Release 0, PRD 5.

**When to use it.** To pick any number of options, or to agree to one thing. To pick exactly one of two to five, use Radio. A setting that takes effect at once, with no Save, is a Switch. From a long list, use Select's multiple variant.

**Anatomy.** Box, mark, label, optional description.

**Variants.** Plain, with description, group, "select all" with a mixed state, box alone in a table row.

**Sizes.** Box `size-checkbox-box` (20, 16, 24), `radius-checkbox`. Label `type-body-md-regular`, description `type-body-sm-regular` (decision 71), `space-gap-close` after the box. The box is centred on the first line. The label is part of the target.

**States.**

| State | What changes |
|---|---|
| Default | `color-field-background-default`, `color-field-border-default` |
| Hover | `color-field-border-hover`. When ticked, `color-control-checked-hover` |
| Focus | Ring round the box |
| Pressed | Box scales to `motion-scale-press` |
| Selected | `color-control-checked-default` with icon `check` in `color-control-mark` |
| Mixed | Same fill with icon `check_indeterminate_small` |
| Disabled | `color-field-background-disabled`, `color-field-border-disabled`. Ticked: `color-control-checked-disabled`. Label `color-text-disabled` |
| Read-only | Show the words "Yes" or "No" |
| Busy | n/a. It changes at once and goes back with a toast if the save fails |
| Error | The box outline is `border-width-error` in `color-field-border-error`, as Text field. Message under the group |

**Behaviour.** The mark appears at once. Takes effect when the form is saved. For something that takes effect straight away, use a switch. Shift and click selects a range in a table.

**Keyboard and screen reader.** Space. Groups have a legend. Mixed is `aria-checked="mixed"`. A box alone in a row is named "Select Ana Kowalska". The description is linked with `aria-describedby`, so it isn't part of the name.

**Content limits.** Labels wrap. Write them so that ticked means yes.

**Phone.** The row is at least 44 high and the whole of it can be tapped.

**Example copy.** "Email [workers] about their [shifts]". "Include 12 changes that aren't published".

**Builds on.** Base UI Checkbox and Checkbox Group. We add the icons, description and range selection.

**API.** `<Checkbox checked defaultChecked onCheckedChange(checked, eventDetails) indeterminate disabled readOnly invalid name value>{label}<Checkbox.Description /></Checkbox>`. A group is `<CheckboxGroup value defaultValue onValueChange allValues>`. The spec's Mixed is `indeterminate`.

## 9. Radio

**Purpose and release.** Pick exactly one of two to five. Release 0, PRD 5.

**When to use it.** To pick exactly one of two to five options that should all show at once. More than five, use Select. To switch between views of the same thing, use Segmented control. For any number of options, use Checkbox.

**Anatomy.** Circle, dot, label, optional description. A group has a legend.

**Variants.** Plain, with description, as a card (the outline holds the whole option).

**Sizes.** Circle `size-checkbox-box`, `radius-pill`, with a dot 40% as wide. Description `type-body-sm-regular` (decision 71). Card inset `space-inset-card`, `radius-control`. Options `space-gap-close` apart, cards `space-gap-related`.

**States.**

| State | What changes |
|---|---|
| Default | `color-field-background-default`, `color-field-border-default` |
| Hover | `color-field-border-hover`. Card fill `color-control-card-background-hover`, its outline as it was (decision 86) |
| Focus | Ring round the circle, or round the card |
| Pressed | Circle scales to `motion-scale-press` |
| Selected | `color-control-checked-default`, dot `color-control-mark`. Card adds `border-width-selected` in `color-border-selected` |
| Disabled | As Checkbox. Help says why |
| Read-only | Show the chosen label as text |
| Busy | n/a, as Checkbox |
| Error | `color-field-border-error` on every circle, message under the group |

**Behaviour.** Set a default when one answer is safe and common, and say which is recommended. Set none when the choice has legal weight, such as a working-time rule.

**Keyboard and screen reader.** Tab enters the group at the chosen option. Arrow keys move and choose. The description is linked with `aria-describedby`.

**Content limits.** Label up to one line, description up to two. More than five options means a select.

**Phone.** Cards fill the width. Rows are at least 44 high.

**Example copy.** Legend "If someone doesn't hold the [position]". "Block" with "They can't be assigned". "Allow with a reason" with "The [manager] must say why, and it's logged". (PRD 5.6, SET-08)

**Builds on.** Base UI Radio Group. We add the card and the looks.

**API.** `<RadioGroup value defaultValue onValueChange disabled readOnly invalid name>` holding `<Radio value variant="plain | card" disabled>{label}<Radio.Description /></Radio>`.

## 10. Switch

**Purpose and release.** Turns one setting on or off at once, with no Save button. Release 1, PRD 5.

**When to use it.** To turn one setting on or off at once, with no Save button. In a form that is saved with a button, use Checkbox. To choose between views, use Segmented control.

**Anatomy.** Label, optional description, track, thumb.

**Variants.** Plain, with description. A switch set by the company or by the person's role is read-only, a state, not a variant.

**Sizes.** Track `size-switch-width` by `size-switch-height` (40 by 24, 32 by 20, 52 by 32). Thumb is the track height less 4, `radius-pill`, `shadow-thumb`. Label on the left, switch on the right, centred on the first line. Description `type-body-sm-regular` (decision 71).

**States.**

| State | What changes |
|---|---|
| Off | Track `color-control-track-off`, thumb `color-control-mark` at the start |
| On | Track `color-control-checked-default`, thumb at the end |
| Hover | On: `color-control-checked-hover`. Off: no change, cursor only |
| Focus | Ring round the track |
| Pressed | The thumb stretches to 1.1 times its width, toward where it will go. Not with reduced motion |
| Disabled | For something that stops it for now, such as being offline. Track `color-control-checked-disabled` when on, `color-button-disabled-background` with `color-field-border-disabled` when off. The description gives the reason |
| Read-only | Set by the company or by the person's role. Keeps its on or off colours, with icon `lock` before the description, which says who can change it. No hover change, no stretch, and the default cursor. Never looks disabled |
| Busy | Moves at once. If the save takes over 1 second, a small spinner shows beside it |
| Error | Moves back, and a toast says why |
| Selected | Same as on |

**Behaviour.** The thumb moves over `duration-toggle` with `ease-feedback`. The position of the thumb is the cue that doesn't need colour. Where the result can't be undone or reaches many people, ask first with a dialog.

**Keyboard and screen reader.** Space or Enter. `role="switch"`. The name never changes with the state. Read-only stays focusable, with `aria-readonly="true"`, never `aria-disabled`, and Space does nothing.

**Content limits.** The label names the thing that is on, up to 5 words.

**Phone.** The whole row can be tapped.

**Example copy.** "Show who else is on a [shift]" with "[Workers] see the names of colleagues on the same [shift]" (ACC-11, Release 2). Read-only: "Set for the whole company. Ask an admin to change it."

**Builds on.** Base UI Switch. We add the read-only look, saving and the looks.

**API.** `<Switch checked defaultChecked onCheckedChange(checked, eventDetails) disabled readOnly busy name>{label}<Switch.Description /></Switch>`. Set by the company is `readOnly`, not a variant.

## 11. Segmented control

**Purpose and release.** Switches between two to four views of the same thing. Release 1, PRD 6 (Week and Month, SCH-01).

**When to use it.** To switch between two to four views of the same thing, such as Week and Month. Each label is one word that is never renamed, otherwise use Select (Content limits). To pick a value in a form, use Radio. Parts of one record are Tabs.

**Anatomy.** Track, segments, thumb behind the chosen one. A segment has a label and an optional icon.

**Variants.** Text, icon and text.

**Sizes.** Height `size-control-default`, with the thumb `space-gap-tiny` inside the track on every side. Track `radius-control`. Thumb the track's corner less its inset (`radius-control` less `space-gap-tiny`: 4 at every density), so the corners nest, and any hover or pressed fill on a segment takes the same corner. Label `type-body-md-medium`, sides `space-inset-field`. Segments share one width.

**States.**

| State | What changes |
|---|---|
| Default | Track `color-segment-track`, label `color-segment-text-default` |
| Hover | Label `color-text-primary` |
| Focus | Ring round the segment |
| Pressed | Label `color-text-primary`, thumb doesn't move yet |
| Selected | The thumb sits behind it: `color-segment-thumb`, `shadow-thumb`, with no outline. Label `color-text-primary` in `type-body-md-medium`, icon filled (decision 115) |
| Disabled | Label `color-text-disabled`. Tooltip says why |
| Loading | The thumb moves at once and the content shows its own skeleton |
| Read-only, error | n/a, it only changes the view |

**Behaviour.** One thumb sits behind the segments and slides to the chosen one over `duration-toggle` with `ease-feedback`, moved by `transform` only. Segments share one width, so no width animates. Labels change colour over `duration-hover`, so the change still shows with reduced motion, where the thumb jumps. From the keyboard the thumb jumps too: the wrapper sets `data-keyboard` on the control. The choice is remembered for the person. Not for filters that can be combined, and not for moving between pages.

**Keyboard and screen reader.** One tab stop. Arrow keys move and choose. A group named "Schedule view", each segment with `aria-pressed`.

**Content limits.** One word each. A renamed label never goes inside one. If labels don't fit, use a select.

**Phone.** Full width, 44 high, up to three segments.

**Example copy.** "Week", "Month". Grouping: "By [worker]" and "By [position]" hold renamed labels, so that choice is a select.

**Builds on.** Base UI Toggle Group with one choice. We add the thumb and stop the last segment from being switched off.

**API.** `<SegmentedControl label="Schedule view" value defaultValue onValueChange(value)>` holding `<SegmentedControl.Item value icon disabled disabledReason>`. Base UI ToggleGroup's value is an array, so the wrapper passes `[value]` and ignores a change to an empty array, which keeps one segment on.

## 12. Status badge

**Purpose and release.** A state in an icon and a word. Release 0, PRD 18.6 NFR-A11Y-03.

**When to use it.** For the state of one record, in a list, table or header. A count belongs to Icon button or Navigation item, a position is a Position tag, and a message that asks for action is a Banner or a Field check. It is never pressed: if it must be, it is a button. The icon always stays, so colour never carries the state alone (PRD 18.6 NFR-A11Y-03).

**Anatomy.** Container, icon, word.

**Variants.**

| Variant | Fill, text, icon colour | Icon | Example |
|---|---|---|---|
| Neutral | `color-status-neutral-background`, `color-status-neutral-text`, `color-status-neutral-icon` | None, or a specific one | Draft, Deactivated |
| Info | `color-status-info-background`, `color-status-info-text`, `color-status-info-icon` | icon `info` | Invited, Imported |
| Success | `color-status-success-background`, `color-status-success-text`, `color-status-success-icon` | icon `check_circle` | Valid, Covered |
| Warning | `color-status-warning-background`, `color-status-warning-text`, `color-status-warning-icon` | icon `warning` | Expires in 6 days, Needs review |
| Danger | `color-status-danger-background`, `color-status-danger-text`, `color-status-danger-icon` | icon `error` | Expired, Failed |

**Sizes.** 24 high, 20 inside an area marked `data-density="compact"`, such as a compact table. Sides `space-inset-badge`, `radius-badge`, icon `size-icon-small`, gap `space-gap-tight`, text `type-caption-md-medium`.

**States.** One look only: it isn't interactive. If a badge must be clicked, use a button. Loading shows a skeleton of the same size.

**Behaviour.** One badge per record in a list. If several apply, show the most serious and put the rest in the record.

**Keyboard and screen reader.** Plain text, no role. The icon is hidden from screen readers. A status that changes while the page is open is announced politely.

**Content limits.** 1 to 3 words, sentence case. Wraps outside tables. State names aren't renameable (PRD 4).

**Phone.** Same size. In a list row it sits under the title, not beside it.

**Example copy.** "Expires in 6 days", "Expired 10 May", "Renewal waiting for check", "Needs review".

**Builds on.** Nothing. Our own markup.

**API.** `<StatusBadge variant="neutral | info | success | warning | danger" icon>{text}</StatusBadge>`. The icon defaults from the variant. Compact comes from `data-density`, not a prop.

## 13. Position tag

**Purpose and release.** Shows a position by colour and name. Release 1, PRD 5.6 and 6 (SET-06, SCH-02).

**When to use it.** Wherever a [position] stands alone as a label, outside a sentence or a line of details: the dot and name, together. A state is a Status badge, and a person is Person.

**Anatomy.** Dot, name.

**Variants.** Plain (dot and name, used in the schedule, tables and lists), tinted (with a pill fill, for a set of positions on a profile), archived (hollow dot and the word "Archived").

**Sizes.** Dot `size-dot-position`, gap `space-gap-tight` in the schedule and `space-gap-close` elsewhere. Plain takes the text style around it. Tinted is 24 high, `radius-pill`, sides `space-inset-badge`, `type-caption-md-medium`.

**States.**

| State | What changes |
|---|---|
| Default, plain | Dot `color-position-teal-dot`, or the matching token for violet, brown, magenta, petrol, sky, graphite, orchid, plum or grape. Name in the colour of the text around it |
| Default, tinted | Fill `color-position-teal-background`, name `color-position-teal-text`, and the matching tokens for the other nine |
| Hover, focus | Only when the name is cut short: tooltip with the full name. Focusable only then |
| Archived | 2 px ring in the dot colour, hollow |
| Pressed, selected, disabled, read-only, loading, error | n/a, it is a label |

**Behaviour.** Store the hue's name, not its value. The dot never appears without the name in the same component.

**Keyboard and screen reader.** Read as the name only. Never read out the colour.

**Content limits.** 3 to 30 letters. "Spa" keeps its natural width, with no minimum. "Senior residential care worker" wraps where there is room and shortens with an ellipsis in the schedule and tables.

**Phone.** Same.

**Example copy.** "Door supervisor", "Spa", "Senior residential care worker", "Night porter, Archived".

**Builds on.** Nothing. Our own markup, with our Tooltip.

**API.** `<PositionTag hue="teal | violet | brown | magenta | petrol | sky | graphite | orchid | plum | grape" variant="plain | tinted" archived>{name}</PositionTag>`. It becomes focusable, with its Tooltip, only when the name is actually cut short. The component detects that, so it isn't a prop.

## 14. Person

**Purpose and release.** A person's avatar and name, always together. Release 1, PRD 5.7.

**When to use it.** Wherever a person stands alone as a label, outside a sentence or a line of details: the avatar and name, together. Several people in a small space take the stack variant. A position is a Position tag.

**Anatomy.** Avatar (photo or initials), name, optional second line.

**Variants.** Name only, with second line, stack of several ("Ana, Ben and 3 more"), unknown.

**Sizes.** Avatar `size-avatar-small` (24), `size-avatar-default` (32, 28, 40) or `size-avatar-large` (56), `radius-pill`. Gap `space-gap-close`. Name `type-body-md-medium`, or `type-body-sm-medium` in compact. Second line `type-caption-md-regular`, `color-text-secondary`. Initials take a type style by avatar size: `type-caption-md-medium` on `size-avatar-small`, `type-body-sm-medium` on `size-avatar-default`, `type-heading-md-medium` on `size-avatar-large`, each with a line height of 1. In a stack, avatars overlap by `space-gap-tight`, so each one's initials stay whole.

**States.**

| State | What changes |
|---|---|
| Default | Initials on one of seven pale colours (decision 106): blue, orange, green, yellow, cyan, pink or purple, as `color-avatar-[hue]-text` on `color-avatar-[hue]-background`. A person gets the next one in turn when they are added and keeps it everywhere, also after a change of name. The colour means nothing by itself, so it is never the only way to tell two people apart. No red |
| Photo | A `border-width-hairline` line in `color-border-image`, inside the edge, so a pale photo keeps its edge on any surface |
| Hover, focus | Only if it is a link: the name turns `color-link-default` |
| Deactivated | Initials in `color-count-text-default` on the grey `color-count-background-default`, name `color-text-secondary`, neutral badge "Deactivated" |
| Invited | Info badge "Invited" |
| Unknown | icon `person` in the avatar, on the grey `color-count-background-default`, and "Former [worker]" |
| Loading | A circle and two lines of skeleton |
| Photo fails | Initials, with no flash |
| Pressed, selected, disabled, read-only, error | n/a. The row around it holds these |

**Behaviour.** Initials are the first letters of the first and last name, always capitals. Jr, Sr, II, III, IV, PhD, MD and an emoji are skipped (decision 135). One name gives one letter. Non-Latin names use their first character.

**Keyboard and screen reader.** The avatar is hidden, because the name is beside it. Its initials are drawn by CSS from a `data-initials` attribute, not written as text, so they act like the photo they stand in for: they never become part of a control's visible label, which keeps a name such as the account button's "Niamh Kelly, account" matching what's on screen (WCAG 2.5.3), and they aren't selected or copied with the name.

**Content limits.** Names wrap to two lines, and shorten in tables and the schedule with the full name in a tooltip.

**Phone.** 40 px avatar in lists.

**Example copy.** "Oluwaseun Adebayo-Whitfield", second line "Security officer, Door supervisor".

**Builds on.** Base UI Avatar. We add initials, the second line and the stack.

**API.** `<Person name initials src secondary size="small | default | large" status="active | deactivated | invited | unknown">`. The avatar is on Base UI Avatar (Root, Image, and Fallback with `delay`, so a failed photo shows initials with no flash). The Fallback carries the initials as `data-initials` and has no text of its own. A stack is `<PersonStack people max={2}>`. One `status` enum replaces separate booleans.

## 15. Shift time

**Purpose and release.** Shows when a shift is, always the same way. Every screen, email and PDF uses it. Release 0, PRD 18.5 (NFR-TIME-01, NFR-TIME-02).

**When to use it.** Every time a [shift]'s time is shown, on screen, in an email or in a PDF, so it always reads the same way. To change a time, use Shift time field.

**Anatomy.** Day, start, en dash, end, next-day mark, time zone, length. Parts switch off by variant.

**Variants.**

| Variant | 24-hour | 12-hour | Where |
|---|---|---|---|
| Full | Mon 14 Dec, 22:00–06:00, next day, GMT, 8 h | Mon 14 Dec, 10 pm–6 am, next day, GMT, 8 h | Panels, emails |
| Short | Mon 14, 22:00–06:00 | Mon 14, 10 pm–6 am | Lists, toasts |
| Time only | 22:00–06:00 +1 | 10p–6a +1 | Shift chip |
| Stacked | Time on the first line, length on the second | Same | List row on a phone |
| Relative | Starts in 45 min. Ends in 6 h | Same | Beside the time, within 12 hours of it, never alone |

**Sizes.** Takes the text style around it, always tabular. Stacked: time `type-body-md-medium`, length `type-caption-md-regular` in `color-text-secondary`. On a chip: `type-schedule-time` for 24-hour and `type-schedule-time-compact` for 12-hour, with the mark in `type-schedule-detail`.

**States.**

| State | What changes |
|---|---|
| Default | As above |
| Ends on a later date | "+1" on a chip, "next day" elsewhere. In the lists on a person's, [site]'s and [client]'s page it shows only when the end is no earlier than the start, such as 18:00–18:00. Tooltip on a chip: "Ends Tue 15 Dec" |
| Viewer in another zone | Second line: "Your time: 23:00–07:00" |
| Clock-change night | Note after the length: "Clocks go back, so this is 9 h" |
| Changed | Old time struck through, then the new one, with "was" for screen readers |
| Loading | Skeleton 80 px wide |
| Hover, focus, pressed, selected, disabled, read-only, error | n/a, it is text |

**Behaviour.** One function formats every time from the user's settings and the site's zone. Nobody formats a time by hand. Relative time updates each minute. The function joins a number and its unit, and a day and its date, with a no-break space (design-system.md section 19).

**Keyboard and screen reader.** Use `<time datetime>`. Read as "Monday 14 December, 22:00 to 06:00 next day, 8 hours". Never "minus" or "plus one".

**Content limits.** Never shortened, never broken across lines inside the range. If it doesn't fit, parts drop in this order: zone, length, day. A note after the time wraps like a sentence. The Full variant may wrap after a comma, and its range never breaks. Every other variant stays on one line, and drops parts in the order above.

**Phone.** Same.

**Example copy.** See the variants.

**Builds on.** Nothing. Our own function and markup, using the platform's date formatting.

**API.** `<ShiftTime start end timeZone variant="full | short | timeOnly | stacked | relative" previous>`, where `previous` holds the old `start` and `end`. It renders `<time datetime>`. Every string comes from one `formatShiftTime()` function.

## 16. Shift chip

**Purpose and release.** One shift, readable at a glance. The most important component here. Release 1, PRD 6 and 22 (SCH-01, 02, 05, 08, 11, 16).

**When to use it.** One [shift] inside the schedule grid, and in the day list from "4 more". Outside the grid, a [shift] in a list is a List row, which is also the chip's phone version, and in a table a Table row.

**One signal per message.** Nothing borrows another's signal.

| Message | Signal |
|---|---|
| Is it published? | The fill and outline |
| Which position? | The dot and the name |
| Is something wrong? | An icon and a word, on their own line |
| Is it selected? | A cobalt line inside the edge, and a check |

**Anatomy.**

```
+--------------------------+
| 22:00–06:00 +1           |   line 1: time, next-day mark
| (dot) Door supervisor  i |   line 2: position, one end slot
| ! Licence                |   line 3: only when there's a problem
+--------------------------+
```

- **Line 1.** Shift time, the "time only" variant, `type-schedule-time` (or `type-schedule-time-compact` in 12-hour), tabular. "+1" in `type-schedule-support`.
- **Line 2.** Position tag, plain, `type-schedule-support`. Dot to name `space-gap-tight`. The name shortens to make room for the end slot.
- **End slot.** One thing only, `size-icon-small`, the first that applies: icon `check` (selected), icon `lock` (locked), icon `cancel` (removed), icon `change_circle` (changed), the number to fill on an open shift ("×3"), icon `sticky_note_2` (has notes). From 148 px of width there is room for two.
- **Line 3.** Problem icon and word, `type-schedule-detail`.

**Variants.** Assigned, open shift (in the [Open shifts] row, with a quantity), month (one line: dot, start time, position), lifted (follows the pointer). In code the open shift variant is `openShift`, because Open shift is a renameable term (PRD 4) and its label comes from the company.

**Sizes.**

| | Compact | Touch |
|---|---|---|
| Height, two lines | `size-schedule-shift`, 44 | 48 |
| Height with a problem | `size-schedule-shift-problem`, 60 | 64 |
| Month | `size-schedule-shift-month`, 24 | 44 |
| Inset | `space-inset-shift-x` 8, `space-inset-shift-y` 4, both including the outline. In a day under about 124 px the sides drop to 6, so "22:00–06:00 +1" still shows whole | 8 and 8 |
| Corners | `radius-shift` | Same |

Every chip has a `border-width-shift` border, clear when there is no outline, so a chip never changes size with its state.

**States.**

| State | Fill | Outline | Time, second line | Extra cue |
|---|---|---|---|---|
| Published (default) | `color-shift-published-background-default` | None | `color-shift-published-text`, `color-shift-published-text-secondary` | None |
| Draft | `color-shift-draft-background-default` | `border-style-confirmed`, `color-shift-draft-border` | `color-shift-draft-text`, `color-shift-draft-text-secondary` | None |
| Changed | As draft | As draft | As draft | icon `change_circle` |
| Removed | As draft | As draft | `color-shift-removed-text`, struck through | icon `cancel` |
| Locked after start | `color-shift-locked-background` | None: `color-shift-locked-border` is the fill's own colour | `color-shift-locked-text` | icon `lock` |
| Hover | `color-shift-published-background-hover` or `color-shift-draft-background-hover` | Same | Same | Tooltip after `duration-tooltip-delay`. Sits at `z-grid-shift-active`. Locked keeps `color-shift-locked-background`, because a step darker is the published fill: the tooltip and the pointer cursor are its feedback |
| Focus | Same | Same | Same | Ring outside, in the 4 px cell inset |
| Pressed | As hover | Same | Same | `motion-scale-press` |
| Selected | Same | `border-width-selected` in `color-shift-selected-border`, inside the edge | Same | icon `check` in `color-shift-selected-icon` |
| Problem that blocks | Same | Same | Same | icon `error` in `color-shift-problem-icon-blocks`, word in `color-shift-problem-text-blocks` |
| Problem that warns | Same | Same | Same | icon `warning` in `color-shift-problem-icon-warns`, word in `color-shift-problem-text-warns` |
| Lifted | Same | Same | Same | `shadow-dragged`, `motion-scale-dragged`, `z-dragged` |
| Left behind | `color-shift-draft-background-default` | Dashed `color-drag-origin-border`, at full strength | `color-text-disabled`, with icons in `color-icon-disabled` and the dot in its own colour | None. It can't be used until the drop, so its text is held to 3:1, as disabled text is. When copying, the original stays as it was |
| Busy, saving | Same | Same | Same | Nothing for 1 second, then a small spinner in the end slot |
| Save failed | Goes back to how it was | | | Toast with the reason |
| Disabled | n/a. A shift that can't be changed is locked | | | |
| Read-only, such as offline | Same as published | | | Opens, but has no drag and no actions |

Later states, so the end slot has room for them: Cover requested (icon `person_search`, Release 2), In progress (icon `timelapse`), Completed (icon `task_alt`) and Approved (icon `verified`), all Release 3.

**Problem words.** Icon, gap and word must fit 100 px, so each has a short form. The full form shows from 148 px, in the tooltip and to screen readers.

| Problem | Level | Short | Full |
|---|---|---|---|
| Required licence expired or missing (SET-09) | Blocks | Licence | Licence expired |
| Overlaps another shift (SET-07) | Blocks | Overlap | Overlaps another [shift] |
| On approved time off (AVL-05, Release 2) | Blocks | Away | Unavailable |
| Nobody on it at the start (CHG-05, Release 2) | Blocks | Unfilled | Unfilled at start |
| Imported and not eligible (MIG-05) | Warns | Needs review | Needs review |
| Allowed without the position (SET-08) | Warns | Override | Outside [position] |
| More than one | The most serious | 2 problems | All of them, listed |

**Behaviour.**

- Click opens the shift in the side panel. Right click, or the menu key, opens the shift menu.
- Drag starts after the pointer moves 4 px. Alt or Option copies. With a finger in a tablet browser, hold for 300 ms, then move to drag, or let go to select.
- Command or Control and click adds to the selection. Shift and click selects a range.
- A chip dropped with the pointer never changes place without moving there: it settles over `duration-drag-settle` with `ease-enter` (decision 110). It lands at the size and in the state it has there, and is scrolled into view first. Anything new, such as another drag or Undo, finishes the settling at once. By key, and when Escape stops a drag, it's simply there.
- While one is dragged, only the days that can take it are tinted, and the row under the pointer isn't shaded. The hatch and the reason show only under the pointer (decision 110).
- Near an edge the grid scrolls, at the same speed on every screen. One picked up near an edge doesn't scroll the grid until it's pulled 12 px further that way.
- After a drop, its tooltip waits until the pointer moves.
- A failed save puts it back and says why. Two managers on one shift: see Dialog (SCH-15).
- Chips, cells and row headers can't be text-selected, so Shift and click and dragging never paint a selection. Names and times can be copied from the side panel.

**Keyboard and screen reader.** One tab stop for the whole grid, then arrow keys. Enter opens, Space selects, Shift and F10 opens the menu, where "Move to…" and "Assign to…" replace dragging. The name starts with the words on the chip, in their order, then adds what they leave out: next day, how many to fill, publication state, the problem in full, notes. For example: "22:00–06:00 +1 Door supervisor, next day, draft, licence expired 10 May", and for an open shift "18:00–02:00 +1 Door supervisor ×2, next day, 2 to fill, published". People who work by voice say what they see, so the visible words have to be in the name, unbroken (WCAG 2.5.3 Label in Name, level A, decision 73). In code the name comes from the chip's content, with the additions in a visually hidden element at its end, never from an `aria-label` that repeats it in other words. State words are always spoken, even when the chip shows only an icon.

**Content limits.** Works at the 120 px column with "22:00–06:00", "+1", "Senior residential care worker" and a problem. Time, "+1", quantity and problem never shorten. Only the position does. With colour removed: the outline shows a draft, the name shows the position, and the icon and word show the problem. The draft's outline is under 3 to 1, so the key under the week and the spoken state say it too (decision 94).

**Phone.** Not used. A phone shows a List row with the same words.

**Example copy.** Tooltip: "Senior residential care worker. Mon 14 Dec, 22:00–06:00, next day, 8 h. Draft. Licence expired 10 May."

**Builds on.** Our own component. dnd kit for dragging (the choice between its two packages is still open: `@dnd-kit/core` has had no release since December 2024, and the active `@dnd-kit/react` is not yet 1.0), Base UI Context Menu and our Tooltip.

**API.** `<ShiftChip shift state="published | draft | changed | removed | locked" variant="assigned | openShift | month" problems selected busy dragState="none | lifted | origin">`. The grid owns selection and drag and passes them in. `openShift` is the code name for the [Open shifts] row, so it never clashes with the `open` prop.

## 17. Worker row header

**Purpose and release.** Names the person and sums up their week. Release 1, PRD 6 (SCH-14).

**When to use it.** At the start of each row of the schedule grid: a [worker], the [Open shifts] row or a group. Elsewhere a person is Person, and in a list a List row.

**Anatomy.** Small avatar, name, support line, optional problem icon.

**Variants.** Worker. [Open shifts] (no avatar, "4 to fill"), `openShift` in code. Group (position dot and name, a count, icon `keyboard_arrow_down` when open or icon `chevron_right` when closed).

**Sizes.** Width `size-schedule-name-column`. Height follows the row, at least `size-schedule-row-min` (60, touch 64). Group row `size-schedule-group-header` (32, touch 44). Inset 12 at the start and 8 at the end (`space-inset-field`, `space-gap-close`). Avatar `size-avatar-small`, in the person's colour (Person). Name `type-body-sm-medium`, hours `type-caption-md-regular` in `color-text-secondary`, tabular. This leaves 148 px for the name, about 20 letters.

**States.**

| State | What changes |
|---|---|
| Default | `color-surface-raised`, one line under it in `color-schedule-row-line`. The [Open shifts] row is `color-schedule-group-background`, with its line in `color-schedule-day-line` |
| Hover | `color-surface-hover`, along the whole row, to follow a person across the week. The name turns `color-link-default`, because it opens the profile |
| Focus | Ring drawn inside, at `border-offset-focus-inset` |
| Pressed | `color-surface-pressed` |
| Over their hours (contract or maximum) | Hours in `color-text-warning` with icon `warning` |
| Licence problem | icon `error` after the hours, in `color-status-danger-icon` |
| No shifts | "No [shifts]" in place of the hours |
| Deactivated | "Deactivated" in place of the hours, name in `color-text-secondary` |
| Loading | Person skeleton |
| Group | `color-schedule-group-background`, name `type-caption-md-medium` |
| Selected, disabled, read-only, error | n/a. Shifts are selected, not rows |

**Behaviour.** Sticks to the left at `z-grid-name-column`. Group rows stick under whatever sticks above them: the day header, the coverage strip when there is one, and the [Open shifts] row while that sticks (Schedule grid frame). `size-schedule-sticky-group` and `size-schedule-sticky-group-coverage` are the offsets without that row; add its measured height. Every sticky row across the grid sits above the name column, or names show through it. A group's name stays at the left edge when the grid scrolls sideways. In a row taller than one [shift], the name stays level with the first [shift]. A group opens and closes at once, because the grid draws only visible rows and height never animates. Rows that appear fade in over `duration-reveal` with `ease-enter`. From the keyboard nothing fades. A person with two positions appears in both groups, with only that position's shifts in each. Someone who works a [position] they don't hold, by an override (SET-08), goes in that group too (PRD 6). Put them there for the weeks they work it, and keep them when the grid is filtered by it. Otherwise their [shift] counts in the day's hours and shows nowhere.

**Keyboard and screen reader.** `role="rowheader"`. Part of the grid's arrow keys. Reads "Ana Kowalska, 37 hours 30 minutes of 40". Groups use `aria-expanded`.

**Content limits.** The name shortens, with the full name in a tooltip on hover and focus. Hours never shorten.

**Phone.** Not used. The person is the heading of their own list.

**Example copy.** "Ana Kowalska" with "37 h 30 min of 40 h". "Uncovered duties" with "4 to fill". Until contracts exist in Release 4: "37 h 30 min", alone (decision 76). With hours at another [site]: "24 h + 8 h elsewhere" (decision 75).

**Builds on.** Our own. Person, Position tag, Base UI Collapsible for the group button.

**API.** `<ScheduleGrid.RowHeader variant="worker | openShift | group" person hours contractHours problems>`. The group variant is a Base UI Collapsible trigger, with `open`, `defaultOpen` and `onOpenChange(open)`.

## 18. Day header

**Purpose and release.** Names the day and sums it up. Release 1, PRD 6 (SCH-14).

**When to use it.** At the top of each day of the schedule grid, at the top of a month cell, and as the date heading of a day's list on a phone. People needed against people scheduled sit under it in the Coverage strip, from Release 4.

**Anatomy.** Day and date. In the week that's all: the hours stand at the foot, and the Publish button counts the changes (decision 96). From Release 4, the coverage strip under it.

**Variants.** Week column, month cell (date only, at the top), list heading on a phone (full date).

**Sizes.** Height `size-schedule-day-header`, 40. The date starts level with the time inside a [shift], 13 px from the day's edge. Day `type-body-sm-medium`, tabular. On a phone, hours `type-caption-md-regular` in `color-text-secondary`.

**States.**

| State | What changes |
|---|---|
| Default | `color-surface-raised`, lower line `color-schedule-header-line` |
| Today | The date sits on a `color-schedule-today-marker` pill, `radius-pill`, text `color-schedule-today-text`. The pill reaches 6 px to the left, so dates stay in line. Today's date is one of cobalt's named jobs (decision 37) |
| Past | Day in `color-text-secondary` |
| Public holiday (Release 2) | Its name after the date, shortened to fit |
| Hover, focus, pressed | Only where the day opens a day view. Then as Worker row header |
| Loading | The date shows |
| Selected, disabled, read-only, error | n/a |

**Behaviour.** Sticks to the top at `z-grid-day-header`. The corner with the name column is at `z-grid-corner`. A shift belongs to the day it starts on, so all its hours count there (PRD 6).

**Keyboard and screen reader.** `role="columnheader"`. Reads "Monday 14 December, today".

**Content limits.** Fixed words, so it fits at 120 px. Long holiday names shorten, with a tooltip.

**Phone.** "Monday 14 December" as a heading, `type-body-md-medium`, sticky, with the hours at the end.

**Example copy.** "Mon 14". Holiday: "Fri 25 Christmas Day".

**Builds on.** Our own.

**API.** `<ScheduleGrid.DayHeader date holiday hours variant="week | month | phone">`, with `hours` on a phone only. Today and past are worked out from `date`, not passed in.

## 19. Schedule grid cell

**Purpose and release.** One person on one day. Holds shifts and takes drops. Release 1, PRD 6 (SCH-01, 03, 08, 09).

**When to use it.** One [worker], or the [Open shifts] row, on one day of the grid. It holds Shift chips and takes drops, and is used only inside the Schedule grid frame.

**Anatomy.** Cell, stack of chips, add button, texture for time that can't be used.

**Variants.** Week, month (date, up to three chips, "4 more"), [Open shifts] row (one count for the day, decision 95).

**Sizes.** Width at least `size-schedule-day-column-min`, 120. Height at least `size-schedule-row-min`, or `size-schedule-row-min-problem` with a problem. Inset `space-gap-close` above and below, `space-inset-cell` at the sides. Between chips `space-gap-tight`. Month cell at least `size-schedule-month-cell-min`. Hatching is a `border-width-hairline` line every `size-schedule-hatch-period`, at 135 degrees.

**States.**

| State | What changes |
|---|---|
| Default | Clear. One line under it, `border-width-hairline` in `color-schedule-row-line`, drawn inside. No line between days in the week; the month keeps both, in `color-schedule-day-line` |
| Places to fill (decision 95) | One button for the day, in the [Open shifts] row: "2 to fill" and a dot for each [position], up to three. As tall as a [shift], `radius-shift`, `color-surface-raised`, a thin line in `color-schedule-day-line`, text `type-body-sm-medium`. Hover `color-surface-selected`. Open: `color-surface-selected` with `border-width-selected` in `color-border-selected`. It opens that day's places in a Popover. A past day has no box, in `color-text-secondary`. A day with none to fill is empty |
| Hover, empty | `color-surface-hover` with icon `add` in the middle, in `color-icon-default` |
| Focus, empty | One `color-focus-ring` line inside, at `border-offset-focus-inset`, and the add icon |
| Pressed | `color-surface-pressed` |
| Can take the shift | `color-drag-target-background` |
| Will take the shift | Adds `border-width-selected` in `color-drag-target-border`, solid, inside |
| Can't take the shift | `color-drag-invalid-background`, hatched in `color-drag-invalid-hatch`. Under the pointer: icon `error` in `color-status-danger-icon` and the reason in `color-status-danger-text`, on a white label |
| Unavailable (Release 2) | `color-schedule-unavailable-background`, hatched in `color-schedule-unavailable-hatch`, with the word "Unavailable" |
| "4 more", month view | A button the full width of the cell, at least `size-control-target-min` high, `radius-shift`, text `type-caption-md-medium` in `color-link-default`. Hover `color-surface-hover`, pressed `color-surface-pressed`, focus ring inside at `border-offset-focus-inset`. Opens the day's full list in a Popover (decision 34) |
| Working elsewhere (decision 75) | No add button. The times, `type-caption-md-medium`, over "Another [site]" or the other [position], `type-caption-md-regular`, both in `color-text-secondary`. No fill and no outline, so it never looks like a chip. A tooltip gives the whole sentence: "Ana Kowalska works at another [site], 08:00–16:00" |
| Read-only, offline or past | No add button. Chips still open |
| Loading | One skeleton chip in about half the cells |
| Selected, disabled, error | n/a. Chips hold these |

**Behaviour.** Click an empty cell to add a shift with the person and day filled in. The server checks eligibility. While dragging, cells show the last known answer and the drop is confirmed by the server (PRD 22: the rule exists once, on the server). In month view, "4 more" opens a Popover from the cell, on Popover's rules (decision 34). Its title is the date, such as "Tue 15 Dec", and it lists every [shift] of that cell as month chips, in the cell's order. A chip there opens the side panel, as in the grid. Escape or a click outside closes it, and focus goes back to "4 more". On a phone the month view isn't shown, so this never becomes a sheet.

**Keyboard and screen reader.** `role="gridcell"`. With one chip, focus lands on the chip. With several, focus lands on the cell: Enter goes in, Up and Down move between chips, Escape comes out. Its name says whose, when and how many, then the chips' own names: "Ana Kowalska, Tuesday 15 December, 2 [shifts]: 06:00–10:00 Static guard, draft…". A month cell is the same: "Tuesday 15 December, 9 [shifts]: …". Both come from the content, as for the chip, not from an `aria-label`. An empty cell reads "Ana Kowalska, Tuesday 15 December, no [shifts]". During a move: "Can't move here. Licence expired 10 May". In month view "4 more" is the last stop inside the cell, named "4 more [shifts], Tuesday 15 December", with `aria-haspopup="dialog"`.

**Content limits.** All chips show in week view and the row grows. In month view, three, then "4 more" as a button at least `size-control-target-min` high, the full width of the cell. The order in a day: places nobody holds, then problems, then by start time (decision 74). Names show in the full list only.

**Phone.** Not used.

**Example copy.** "Unavailable". Reason under the pointer: "Doesn't hold Door supervisor". Month view: "4 more", and the Popover title "Tue 15 Dec".

**Builds on.** Our own, with dnd kit, and our Popover for "4 more".

**API.** `<ScheduleGrid.Cell personId date dropState="none | can | will | cant" unavailable readOnly>{chips}</ScheduleGrid.Cell>`. `unavailable` is the person's time off (PRD 8).

## 20. Schedule grid frame

**Purpose and release.** Holds the week or month for one site: sticky names, sticky days, scrolling, states. Release 1, PRD 6 (SCH-01, 02) and 18.3 NFR-PERF-01.

**When to use it.** The week or month of one [site], from `breakpoint-grid` up. Below it the grid isn't shown. A [worker]'s phone shows [shifts] as List rows, and managers get the week as a list there (PRD D41, App shell). Records to compare are Table row and header.

**Anatomy.** Corner, day headers, [Open shifts] row (sticky, always first), group rows, worker rows, scroll area. Under it, in the week and never scrolling: two rows of totals, then the key (decision 96).

**Variants.** Week, month. Rows by worker (default) or grouped by position. Full, or read-only.

**Sizes.** Fills what the window leaves. Name column `size-schedule-name-column`. Days share the rest, never under `size-schedule-day-column-min`. `radius-card`, `shadow-raised`. At 1440 by 900 it shows 10 workers (design-system.md section 13). Totals: `size-schedule-foot-row`, 36, for each row, figures `type-body-sm-medium`, tabular, level with the dates. Key: `type-body-sm-regular` in `color-text-secondary`, a 20 by 14 swatch for each state, 12 under the totals.

**States.**

| State | What changes |
|---|---|
| Default | `color-surface-raised` on `color-surface-page` |
| Loading | Real header and names if known, skeleton chips. The toolbar works |
| Refreshing | Content stays as it is, at full colour, and can't be changed until the refresh ends. The thin progress line (Skeleton) runs over the day header's lower line, and the frame has `aria-busy="true"` |
| Empty week | Headers and names stay. One Empty state over the rows |
| Filter with no match | The same, naming the filter |
| Refresh failed | The old copy stays, and a Banner, warning, above the grid gives its time: "The [schedule] didn't update. This is how it was at 14:20.", with "Try again" |
| Error | Headers stay, with no hours and no skeletons. One Empty state with icon `error` and "Try again" |
| Offline | Read-only. The offline strip (section 43) gives the time of the copy (decision 30) |
| No access to the site | Not found page, so it never confirms the site exists (PRD 3) |
| Dragging | Scrolls by itself within 48 px of an edge |
| Scrolled sideways | The name column, the corner and the totals' names gain `shadow-sticky-edge` on their right edge. The totals scroll sideways with the days |
| Fewer people than needed | The day's total in `color-status-danger-text`, such as "2/3" |
| Nothing on a day | Its totals in `color-text-secondary` |
| Hover, focus, pressed, selected, disabled | n/a. Cells and chips hold these |

**Behaviour.** Scrolls inside its own frame, both ways, so the headers stay. The frame is as tall as its rows, up to what the window leaves, and a row is always as tall as its content, even when the frame is shorter. The [Open shifts] row sticks under the day header. It is one row high however many places there are, so it never pushes people down the page. A message about the [schedule] sits on the key's line, so it never covers the totals or the last days (Toast, decision 98). The progress line belongs to the frame, not to what scrolls. Only visible rows are drawn. A fast jump shows names before chips. After publishing, chips turn from white to blue over `duration-hover`, all at once.

**Keyboard and screen reader.** The WAI-ARIA grid pattern: `role="grid"`, one tab stop, remembers the last cell.

| Key | Does |
|---|---|
| Arrow keys | Move one cell |
| Home, End | First or last day of the row |
| Control or Command, with Home or End | First or last cell of the grid |
| Page Up, Page Down | Move by the number of rows in view |
| Enter | Open the shift, or add one |
| Space | Select the shift |
| Shift and F10 | Shift menu |
| Escape | Cancel a move, then clear the selection |

Set `aria-rowcount` and `aria-rowindex`, because only visible rows exist. The focused cell is never covered: `scroll-margin` equals the sticky header and name column.

**Content limits.** Built for 200 workers, seven days, and a person with 4 shifts in a day.

**Phone.** Not shown below `breakpoint-grid`. From there to `breakpoint-week` it scrolls sideways.

**Example copy.** Empty: "No [shifts] this week" with "Add [shift]" and "Copy last week". Filtered: "No [shifts] match Door supervisor" with "Clear filter".

**Builds on.** Our own, with React Virtuoso for rows and Base UI Scroll Area for the scrollbars. Sticky headers and columns with Virtuoso need a trial first: its table with sticky columns is at 0.6.

**API.** Compound: `<ScheduleGrid.Root view="week | month" groupBy="worker | position" readOnly busy selectedIds defaultSelectedIds onSelectedIdsChange(ids)>`, with Corner, DayHeader, Row, RowHeader, Cell and OpenShiftRow parts. Rows are virtualised inside it.

## 21. Coverage strip

**Purpose and release.** Shows people needed against people scheduled, under each day. **Release 4** (SCH-13, COV-01, COV-02), designed now because PRD 22 names it a core component. Build nothing for it before Release 4. The day header and the sticky offsets already allow for its height.

**When to use it.** Under each day header, to compare people needed with people scheduled, from Release 4 only. Build nothing for it before then. Until then, the Day header shows only the day's hours and unpublished changes.

**Anatomy.** Bar split into the day's time windows, then icon and word. Opens to a list by position.

```
Mon 14                96 h
[======][===   ][======]     one part per time window, filled to the share scheduled
(i) Short                    the worst state of the day
```

**Variants.** Day strip (in the grid header), expanded list (one line per position and window), phone Day view (Release 5, same parts, full width).

**Sizes.** `size-schedule-coverage-strip`, 28, touch 44. Bar `size-schedule-coverage-bar`, 8, `radius-coverage-bar`, with `space-gap-tiny` between windows. Word `type-caption-md-medium`, icon `size-icon-small`. Window widths are in proportion to their length, and never under 6 px. The strip sits `space-inset-cell` in from its column's sides, as a chip sits in its cell, with `space-inset-cell` inside it on each side, so the words keep 104 px at the narrowest column and the focus ring has room.

**States.**

| State | Bar | Track | Icon and word |
|---|---|---|---|
| Covered | Full, `color-coverage-covered-bar` | `color-coverage-covered-background` | icon `check_circle` in `color-coverage-covered-icon`, "Covered" in `color-coverage-covered-text` |
| Short, 1 person short | Part-filled, `color-coverage-short-bar` | `color-coverage-short-background` | icon `warning` in `color-coverage-short-icon`, "Short" in `color-coverage-short-text` |
| Critical, 2 or more short | Part-filled or empty, `color-coverage-critical-bar` | `color-coverage-critical-background` | icon `error` in `color-coverage-critical-icon`, "Critical" in `color-coverage-critical-text` |
| Not measured | Hatch lines, a `border-width-hairline` line every `size-schedule-hatch-period` at 135 degrees, as Schedule grid cell, in `color-coverage-not-measured-bar` | `color-coverage-not-measured-background` | icon `remove` in `color-coverage-not-measured-icon`, "Not measured" in `color-coverage-not-measured-text` |
| Not scheduled yet | Empty, dashed outline `color-coverage-not-scheduled-bar` | `color-coverage-not-scheduled-background` | "Not scheduled yet" in `color-coverage-not-scheduled-text`. No icon, because the words fill the width |

| Interaction | What changes |
|---|---|
| Hover | `color-surface-hover`, tooltip with the worst window |
| Focus | Ring outside the strip, as Shift chip, so it never crosses the bar. The side gaps hold it. Above and below, it is drawn over the day header and the first row's cell inset, at `z-grid-day-header` |
| Pressed or open | `color-surface-pressed`. The list opens in a popover on `color-surface-overlay` |
| Loading | Bar is a skeleton, no word |
| Error | "[Coverage] didn't load." with "Try again" in the popover. The schedule still works |
| Out of date | The word stays and the popover gives the time: "Updated 09:12" |
| Selected, disabled, read-only | n/a |

**Behaviour.** All windows in a bar take the colour of their own state. The word is the worst of them. Drafts and open shifts never count, so after an edit the strip says "Counts published [shifts] only" in its popover. Without colour, the length of the fill, the icon and the word still tell the states apart.

**Keyboard and screen reader.** A button in the day header: "Coverage, Tuesday 15 December: short. Door supervisor, 18:00 to 02:00, 1 of 2". The list is a real table.

**Content limits.** State words are fixed and fit 104 px. "Coverage" is a renameable label, used only in the popover and the name. Positions in the list wrap.

**Phone.** Release 5: full width on top of the Day view, 44 high. In the week agenda, only the icon and word.

**Example copy.** Popover title "[Coverage], Tue 15 Dec". Row: "Door supervisor, 18:00–02:00, 1 of 2, short by 1". Not measured: "No staffing requirement set for this day".

**Builds on.** Our own. Base UI Popover for the list. This has the most design risk: no product studied shows it, so test it with schedulers before Release 4.

**API.** `<CoverageStrip date windows state="covered | short | critical | notMeasured | notScheduled" open defaultOpen onOpenChange(open)>`, opening a Base UI Popover.

## 22. List row

**Purpose and release.** One record on a phone or in a panel. A core component in PRD 22. Release 0.

**When to use it.** One record in a list on a phone or in a panel, and the phone version of a table row and a shift chip. To compare many records from `breakpoint-form` up, use Table row and header. A device the person is signed in on is a Session row.

**Anatomy.** Optional leading part (avatar or dot), title, second line, optional third line for a badge or problem, trailing part (text, count, or icon `chevron_right`).

**Variants.** Shift, person, site, message, selectable (checkbox first).

**Sizes.** Height at least `size-row-list` (56, 44, 64). Sides `space-inset-list-row`, 10 px above and below. Title `type-body-md-medium`, lines below `type-caption-md-regular` in `color-text-secondary`. On touch the second line is `type-body-sm-regular` and the problem line `type-body-sm-medium`, both 14. Lines between rows: `border-width-hairline` in `color-border-divider`, starting at the title.

**States.**

| State | What changes |
|---|---|
| Default | `color-surface-raised` |
| Hover | `color-surface-hover` |
| Focus | Ring drawn inside |
| Pressed | `color-surface-pressed` |
| Selected | `color-surface-row-selected`, ticked checkbox |
| Unread | 8 px dot in `color-count-unread-dot`, title in `color-text-primary` like the rest, "Unread" for screen readers. The dot is the mark (decision 113) |
| Not published | Badge "Draft", "Changed" or "Removed". Removed also strikes through the time |
| Problem | Third line with the icon and the full problem words |
| Can't be chosen | Title `color-text-secondary`, reason on the second line, no arrow |
| Loading | Skeleton of the same shape |
| Error | The list shows it, not the row |
| Disabled, read-only | As Can't be chosen. Read-only has no arrow |

**Behaviour.** The whole row is one target. A second action goes in the trailing place with its own 44 by 44 target. Swipe is never the only way to do something.

**Keyboard and screen reader.** A list of links or buttons. The name reads title, second line, state. The trailing text is centred on the row, not on the title.

**Content limits.** Title wraps to two lines, second line too. Times never wrap.

**Phone.** This is the phone version of a table row and a shift chip.

**Example copy.** Shift: "22:00–06:00, next day", "Door supervisor, Harbour Gate", trailing "8 h". Person: "Ana Kowalska", "Security officer, 37 h 30 min this week".

**Builds on.** Our own markup. React Virtuoso for long lists.

**API.** Compound: `<ListRow.Root render={<a href />} selected status="default | unread | cantBeChosen">`, with `<ListRow.Lead>`, `<ListRow.Title>`, `<ListRow.Description>`, `<ListRow.Meta>` (the third line) and `<ListRow.Trail>`.

## 23. Table row and header

**Purpose and release.** Dense records to compare and act on. Release 1, PRD 5.7 and 22.

**When to use it.** Dense records to compare and act on, from `breakpoint-form` up. Below it, each row becomes a List row. A week of [shifts] is the Schedule grid frame.

**Anatomy.** Header cells (label, sort icon), rows, cells, optional checkbox column, optional actions cell at the end with icon `more_vert`.

**Variants.** Plain, selectable, grouped, with totals, with a fixed first column. Cell types: text, number, person, position, badge, date and time, action.

**Sizes.** Row and header `size-row-table` (48, 36, 56). Sides `space-inset-table-cell`. Text `type-body-sm-regular`, the first column `type-body-sm-medium`. Header `type-caption-md-medium` in `color-text-secondary`. Numbers, dates and times tabular. Table on `color-surface-raised`, `radius-card`, `shadow-raised`. Sort buttons are at least `size-control-target-min` high. The record link in the first column is at least `size-control-target-min` high.

**States.**

| State | What changes |
|---|---|
| Default | Line between rows `border-width-hairline` in `color-border-divider`. No stripes, no lines between columns |
| Hover | `color-surface-hover` |
| Focus | Ring round the link, button or checkbox in focus |
| Pressed | `color-surface-pressed`, only where the row opens |
| Selected | `color-surface-row-selected` and a ticked checkbox |
| Sorted | icon `arrow_upward` or icon `arrow_downward` after the label, label in `color-text-primary` |
| Can be sorted | The arrow shows on hover and focus of the header |
| Cell with an error | `color-status-danger-background-subtle`, icon `error`, reason in a tooltip and in the row's detail |
| Changed cell | Old value struck through, then the new one |
| Empty value | "Not set" in `color-text-secondary`. Never a lone dash |
| Loading | Real header, eight skeleton rows |
| No match, empty, failed | Header stays, Empty state below |
| Disabled, read-only | n/a. A row with no actions has no menu |

**Pages (decision 100).** Over 25 rows, a table has a foot, `size-row-table` high and a line above it. "1–25 of 27" on the left, `type-body-sm-regular` in `color-text-secondary`. On the right, icon `chevron_left`, the page numbers and icon `chevron_right`, each 32 high, tabular. The current page sits on `color-surface-pressed` with `aria-current="page"`. Up to seven places: with more pages, the first and last always show, with "…" between, so the arrows hardly move. An arrow with nowhere to go has `aria-disabled`. The rows scroll in the table's frame, and the header and the foot stay in sight. Changing page isn't animated: the rows start from the top, the focus stays on the button pressed, and the new range is announced. Search and filters start again at page 1. Going back from a record returns to the page it was opened from. Selecting everyone takes in every page, and the bulk bar says how many. A Toast sits above the foot. On a phone there are no pages: "Show 25 more" under the list.

**Bulk bar (decision 107).** Comes when the first row is ticked and goes with the last one. It changes in place while it's there, and fades where it stands when it leaves. On the [schedule] it takes the key's line, 38 high, and the key comes back once it has gone. It floats at the bottom in the middle of the page, in the empty middle of the table's foot, or just above the foot where the page numbers need that room; the last row can always be scrolled clear of it. `color-bulk-bar-background`, 10 px corners, 4 px inside, `shadow-overlay`, `type-body-md-medium` in `color-bulk-bar-text`. First the count, "3 selected", then a line in `color-bulk-bar-divider`, then the actions, 36 high: icon in `color-bulk-bar-icon` and a word. Under the pointer `color-bulk-bar-item-hover`. "Clear" with icon `close` is always last. An action that can't be used now has `aria-disabled` and its reason in a tooltip. It is a group named "Selected people", after the table in the tab order, and the count is read out at each tick. For a pointer it fades in and rises 8 px in 180 ms, and fades out in 120. From the keyboard it is just there, and with reduced motion it only fades. On a phone it is as wide as the page, `space-gap-close` over the tab bar, its actions 44 high. The header stays as it is while rows are ticked. In Release 1 its only action is inviting several people (SET-10).

**Behaviour.** The header sticks. Clicking the first column opens the record, and it is a link. Numbers align right, with their header.

**Keyboard and screen reader.** A real `<table>` with a caption. Sort buttons sit inside `<th>` with `aria-sort`. Tab moves between controls. This is not a grid.

**Content limits.** Text shortens at the end on one line, with the full text in a tooltip. Shortened text sits in `ws-truncate`, with a column maximum width set by the table. Codes such as K7QX3M-SH-000482 never shorten. Positions show two, then "and 2 more".

**Phone.** Below `breakpoint-form` each row becomes a List row: first column as title, the two most useful columns as the second line.

**Example copy.** Headers "Name", "[Position]", "Hours this week", "Licence". Caption "[Workers] at Harbour Gate".

**Builds on.** Our own markup. Table logic would need a library outside the design system's chosen set, so the builder raises it (the designer's research suggests TanStack Table for the logic, with our own markup).

**API.** Compound: `<Table.Root caption>`, `<Table.Header>`, `<Table.HeaderCell sort="ascending | descending | none" onSortChange(direction)>`, `<Table.Row selected>`, `<Table.Cell type="text | number | person | position | badge | dateTime | action" invalid>`. `type="number"` sets right alignment and tabular figures.

## 24. Banner

**Purpose and release.** A message about the whole page or panel that stays until it is fixed or closed. A core component in PRD 22. Release 0.

**When to use it.** For a message about the whole page or panel that stays. About one field, use the field's own message or a Field check. For something that just happened, use Toast, unless it leaves something to look at or fix, as a finished import does (Success). For a decision that must come first, use Dialog. For being offline, the Offline strip says it, and the Offline variant here is only for inside a dialog or phone sheet (decision 30).

**Anatomy.** Icon, title, optional text, optional action, optional close button.

**Variants.**

| Variant | Fill, line | Icon and title | Use |
|---|---|---|---|
| Info | `color-status-info-background-subtle`, `color-status-info-border` | icon `info` in `color-status-info-icon`, `color-status-info-text` | Something to know |
| Success | `color-status-success-background-subtle`, `color-status-success-border` | icon `check_circle` in `color-status-success-icon`, `color-status-success-text` | A big job finished, such as an import |
| Warning | `color-status-warning-background-subtle`, `color-status-warning-border` | icon `warning` in `color-status-warning-icon`, `color-status-warning-text` | Needs a look |
| Danger | `color-status-danger-background-subtle`, `color-status-danger-border` | icon `error` in `color-status-danger-icon`, `color-status-danger-text` | Failed or blocked |
| Offline | `color-status-neutral-background-subtle`, `color-status-neutral-border` | icon `wifi_off` in `color-status-neutral-icon`, `color-status-neutral-text` | No connection, only inside a dialog or phone sheet, where a scrim hides the offline strip (decision 30) |

**Sizes.** Full width of the page or panel. Inset `space-inset-banner` at the sides, 12 above and below. `radius-banner`, line `border-width-hairline`. Icon `size-icon-default`, or `size-icon-large` with a title and text. Title `type-body-md-medium`, text `type-body-md-regular` in `color-text-primary`. On a signed-out card the text takes the title's type and colour, with no gap between them, so an alert with a wait looks the same as one without (decision 87). Text stops at `size-layout-text-max`. Action: a small secondary button, or a link. "Try again" has icon `refresh`.

**States.**

| State | What changes |
|---|---|
| Default | As above |
| Action hover, focus, pressed, disabled, busy | As Button |
| Closed | Gone, and content moves up at once |
| Trying again | The action shows the busy state |
| Selected, read-only, error | n/a |

**Behaviour.** Sits under the page header, and on a signed-out card under the title and its line, and pushes content down. Every alert about the whole page or card is this box in this place, whichever button caused it: never loose red text by a button (decision 87). It never covers anything. If it opens above what is in view, the page scrolls just enough to show it. One at a time: the most serious first, then "2 more". Only info and success can be closed. A warning goes when its cause goes. It doesn't animate when the page loads, and fades in over `duration-hover` if it appears later. The component sets `data-appear` when it mounts after the page's first render, so a banner that is there at load doesn't fade.

**Keyboard and screen reader.** `role="status"`, or `role="alert"` for danger that appears while working. Focus doesn't move to it. The close button is named "Close: " and the title.

**Content limits.** Title up to 60 characters. Text up to two lines. One action, two at most. On a signed-out card the whole message, title and text together, takes two lines at most from 360 wide (decision 61).

**Phone.** Full width, with the action under the text.

**Example copy.**

- Offline: "You're offline. This schedule was saved at 09:12." with "Try again".
- Warning: "3 [Workers] have licences that expire before their next [shift]." with "See licences".
- Danger: "Nothing was published. The connection dropped, so your 12 changes are still drafts." with "Try again".

**Builds on.** Our own markup.

**API.** Compound: `<Banner.Root variant="info | success | warning | danger | offline" onClose>`, with `<Banner.Title>`, `<Banner.Description>` and `<Banner.Action>`. The close button shows only when `onClose` is given and the variant is info or success.

## 25. Toast

**Purpose and release.** Confirms something that has just happened, with Undo where it can be undone. Release 1, PRD 6 (SCH-12).

**When to use it.** To confirm something that just happened, which people can also see elsewhere. Never for a field error, which stays on the field (Form field), and never for a failure that must stay on screen until it is fixed, which is a Banner. A decision that must come first is a Dialog.

**Anatomy.** Icon, one sentence, optional Undo or action, close button.

**Variants.** Done (icon `check_circle`), with Undo, working (icon `progress_activity`), failed (icon `error`).

**Sizes.** `size-toast-width`, 360. Inset 12 and 16. `radius-banner`. Text `type-body-md-medium`. Bottom right, 16 from the edges. On the [schedule] it sits on the key's line instead: `size-schedule-foot-row` high, as wide as its words, so it never covers the last days (decision 98). On a phone, the width less `space-inset-page`, above the tab bar.

**States.**

| State | What changes |
|---|---|
| Default | `color-surface-overlay`, `shadow-overlay`, `z-toast`. Icon in `color-status-success-icon` |
| Working | Spinner. Stays until done, then turns into Done or Failed in place |
| Failed | Icon in `color-status-danger-icon`. Stays until closed |
| Hover, focus | The timer stops |
| Undo pressed | The toast changes to "Undone" for 2 seconds |
| Stacked | Up to three. Older ones sit behind the newest |
| Selected, disabled, read-only | n/a |

**Behaviour.** Arrives from below over `duration-toast-enter` with `ease-enter` and leaves over `duration-toast-exit` with `ease-exit`. Sonner animates the height of a stack, and turns off all toast motion with reduced motion: both are accepted exceptions (design-system.md section 7). Stays for `duration-toast-visible`. Never the only place for an error that needs fixing. Undo stays available from the schedule for the last 20 draft actions, so a missed toast loses nothing.

**Keyboard and screen reader.** A polite live region, and focus never moves. F6 moves to the toasts and back. Swiping away always has the close button as a twin.

**Content limits.** One sentence of up to 80 characters. A renamed label can wrap it to two lines. When a button caused it, it repeats the button's verb in the past tense: "Publish 12 [Shifts]", then "12 [Shifts] published".

**Phone.** Never covers the tab bar or the main button.

**Example copy.** "[Shift] moved to Tue 15 Dec." with "Undo". "12 [Shifts] published. 5 [Workers] told." "That didn't save. The [shift] is back where it was."

**Builds on.** Sonner. We set the icons, looks, duration and the F6 shortcut. Its default 400 ms entrance becomes `duration-toast-enter`, and its exit `duration-toast-exit`.

**API.** Imperative, with Sonner's names: `toast.success(message, { action: { label, onClick }, id })`, `toast.error(message)`, `toast.loading(message)`, then `toast.success(message, { id })` to turn it into Done in place. One `<Toaster position="bottom-right" duration={6000} visibleToasts={3} hotkey={['F6']} />`. The spec's Done, Working and Failed map to success, loading and error.

## 26. Field check

**Purpose and release.** Says what a rule found, beside the field that caused it. Three levels: blocks, warns and guides. Release 1, PRD 5.6 and 6 (SCH-04, SET-07, SET-08).

**When to use it.** For what a scheduling rule found about a value, beside the field that caused it, at three levels: blocks, warns and guides. A value in the wrong format, such as an email with no @, is the field's own message (Form field). A message about the whole page is a Banner.

**Anatomy.** Tinted box, icon, level word, what was found, optional fix.

**Variants.**

| Variant | Icon and first word | Look | Save |
|---|---|---|---|
| Blocks | icon `error`, "Can't assign" | `color-status-danger-background-subtle` | Not possible |
| Warns | icon `warning`, "Check" | `color-status-warning-background-subtle` | Possible. Asks for a reason if the company requires one |
| Guides | icon `info`, "Partly available" | `color-status-neutral-background-subtle` | Possible |

Without colour the two main levels still differ by icon shape and by the first word. No level has a bar at its start: the designer chose this on 14 December 2026.

**Sizes.** Full width of the field, `space-gap-field` under it. Inset 12, `radius-banner`. First word `type-body-md-medium`, text `type-body-md-regular`.

**States.**

| State | What changes |
|---|---|
| Nothing found | Not shown. No "All good" message |
| Busy, checking | "Checking…" with a spinner, after 300 ms |
| Found one | As above |
| Found several | One box, blocks first, as a list |
| Reason needed | A text area inside the box: "Why is this OK?" |
| Fixed | Goes at once, and the content below moves up at once, as Banner's Closed does |
| Check failed | "We couldn't check this. Try again." Save waits |
| Hover, focus, pressed, disabled | On the action inside it, as Link or Button |
| Selected, read-only | n/a |

**Behaviour.** Runs when the [worker], position, date or time changes, and again on save. The server decides. A fix that is one step away is a button in the box and is logged.

**Keyboard and screen reader.** A polite live region, linked to the field with `aria-describedby`. On a refused save, focus goes to the field that blocks.

**Content limits.** One sentence for each finding, up to three lines. Private reasons read "Unavailable" for people without the absence-reasons grant (ACC-07).

**Phone.** Same, full width.

**Example copy.**

- Blocks: "Can't assign. Ana's licence expired on 10 May." with "View licence".
- Blocks: "Can't assign. Ben already works 18:00 to 02:00 at Quay Street."
- Blocks: "Can't assign. Li doesn't hold Door supervisor." with "Add this [position] to Li" (PRD 5.6).
- Warns: "Check. This takes Ana to 44 h, 4 h over her contract."

**Builds on.** Our own, placed in the message slot of Form field.

**API.** Compound: `<FieldCheck.Root level="blocks | warns | guides" busy>`, with `<FieldCheck.Item>`, `<FieldCheck.Action>` and `<FieldCheck.Reason>` (the text area). Checking is `busy`, not a level.

## 27. Empty state

**Purpose and release.** Says why nothing is here and what to do. A core component in PRD 22. Release 0.

**When to use it.** When a list, table, schedule or panel has nothing to show. When the person may not open the page at all, use No permission. When a record doesn't exist, Not found. When the whole page failed to load, Error state. One main action, and an optional second as a link or secondary button.

**Anatomy.** Optional icon, title, one sentence, one action, optional second action.

**Variants.** First use, no match (names the filter), all done, can't add (no permission), failed.

**Sizes.** Centred in the space it fills, up to 400 px wide. Icon `size-icon-display` in `color-icon-default`. Title `type-heading-sm-medium`, text `type-body-md-regular` in `color-text-secondary`. `space-gap-related` from icon to title, `space-gap-close` from title to text, `space-gap-section` before the action. Inside a small panel: no icon, aligned left.

**States.** Each variant is a state. The action follows Button. Failed uses icon `error` in `color-status-danger-icon`, turns busy while trying again, and follows the copy rules of Error state (section 40). Hover, focus, pressed, selected, disabled and read-only are n/a for the rest, because it isn't interactive.

**Behaviour.** Replaces only the content. Headers, filters and navigation stay. No illustrations (PRD 22). Appears with no animation.

**Keyboard and screen reader.** The title is a heading at the right level. After a filter, announce "No results" politely and keep focus on the filter.

**Content limits.** Title up to 6 words. One sentence. A typed search is quoted in curly quotes, "No [workers] match “Tom”". A chosen filter is named without quotes.

**Phone.** Same. The action is full width.

**Example copy.**

| Variant | Title | Text | Action |
|---|---|---|---|
| First use | No [workers] yet | Add people one by one, or import them from a file. | Import [workers] |
| No match | No [shifts] match Door supervisor | Try another [position], or clear the filter. | Clear filter |
| All done | Nothing to review | Every imported [shift] is ready to publish. | Go to [schedule] |
| Can't add | No [sites] yet | An admin adds [sites]. You'll see yours here once you're assigned. | None |
| Failed | The list didn't load | Check your connection, then try again. | Try again |

**Builds on.** Our own markup.

**API.** Compound: `<EmptyState.Root layout="page | panel" tone="default | failed">`, with `<EmptyState.Icon>`, `<EmptyState.Title level={2}>`, `<EmptyState.Description>` and `<EmptyState.Actions>`. The five variants are content, not props.

## 28. Skeleton

**Purpose and release.** Holds the shape of content while it loads. Release 0, PRD 22.

**When to use it.** While content arrives for the first time, in the shape it will take. Content already on screen that is refreshing stays, with the thin progress line. A button's own wait is its busy state (Button). A list, table or panel that fails becomes Empty state's failed variant, and a whole page Error state.

**Anatomy.** Blocks in the place of text, avatars and chips.

**Variants.** Text line, circle, block, and ready-made sets for table, list row, schedule, panel. The thin progress line, for content that is already on screen and refreshing, is set out under Behaviour.

**Sizes.** The same height and corners as the real thing: text lines are as tall as the letters, chips use `size-schedule-shift` and `radius-shift`, avatars `radius-pill`. Lines are 40 to 80% wide, in a fixed pattern.

**States.**

| State | What changes |
|---|---|
| Loading | `color-skeleton-base`, pulsing to `opacity-skeleton-dim` over `duration-skeleton-pulse` with `ease-move` |
| Reduced motion | Still |
| Taking long, over 10 seconds | Text under it: "Still loading" |
| Refreshing an old copy | The old copy stays at full colour, with the thin progress line along its top |
| Failed | Replaced by Empty state, failed |
| Every other state | n/a, it isn't interactive |

**Behaviour.** Shows after 300 ms, and then for at least 300 ms, so it never flashes. If an old copy exists, show that instead, at full colour, with `aria-busy="true"` and the thin progress line along its top, until the new copy replaces it.

**Thin progress line.** For content that is already on screen and refreshing: the schedule grid (Schedule grid frame, Refreshing), an old copy shown in place of a skeleton, and a page refreshing once the offline strip says Back online (section 43). It is drawn over the top edge of the refreshing area and takes no space. In the grid it sits over the day header's lower line. It is 2 px high, across the full width of the area, with no track. A part a third as wide, in `color-icon-default`, crosses the area once per `duration-spinner-turn` with `ease-constant`, then starts again. It appears after 300 ms, as the spinner does, and goes when the refresh ends. With reduced motion it keeps moving at the slower reduced-motion turn, as the spinner does, because a still line would read as a border. It is hidden from screen readers, and the area has `aria-busy="true"`.

**Keyboard and screen reader.** Hidden from screen readers. The area has `aria-busy="true"`, and "Loading [schedule]" is announced once.

**Content limits.** Never more than what fits on the screen.

**Phone.** Same.

**Example copy.** "Loading [schedule]", "Still loading".

**Builds on.** Our own CSS. The pulse and the thin progress line are keyframes (design-system.md section 7).

**API.** `<Skeleton shape="line | circle | block | shift" width>`, with presets `<Skeleton.Table rows={8}>`, `<Skeleton.ListRow>`, `<Skeleton.Schedule>` and `<Skeleton.Panel>`, and `<ProgressLine />` for the thin progress line. The 300 ms delay and 300 ms minimum live in one `useDelayedLoading(isLoading)` hook, not in each skeleton.

## 29. Dialog

**Purpose and release.** A short decision that must be made before going on. Release 0, PRD 22.

**When to use it.** For a short decision that blocks the way on. To edit one record while the week stays in view, use Side panel. On a phone, to choose between a few actions, use Action sheet. For a message that stays, use Banner. To confirm something already done, use Toast.

**Anatomy.** Scrim, box, title, text or form, actions, close button.

**Variants.** Plain, confirm, danger (can't be undone), with a required reason, changed by someone else (SCH-15).

**Sizes.** `size-dialog-small` (400), `size-dialog-default` (560), `size-dialog-large` (800). Inset `space-inset-dialog`. `radius-dialog`. Title `type-heading-md-medium`, text `type-body-md-regular`. Highest 85% of the window, then the middle scrolls while the title and actions stay. Actions at the end, the main one last.

**States.**

| State | What changes |
|---|---|
| Open | `color-surface-overlay`, `shadow-dialog`, `z-dialog`, over `color-overlay-scrim` |
| Hover, focus, pressed, disabled | On its controls |
| Loading | Skeleton in the middle, actions disabled |
| Busy | The main button is busy. Can't be closed until it finishes |
| Failed | Danger banner above the actions. Nothing typed is lost |
| Unsaved typing | Closing asks "Discard what you've typed?" in place of the actions |
| Selected, read-only | n/a |

**Behaviour.** Opens from the centre over `duration-dialog-open`, from `motion-scale-open`, with `ease-enter`. Closes over `duration-dialog-close` with `ease-exit`. Never opens a second dialog on top. A click on the scrim closes a plain one, not a confirm or a form, which set `disablePointerDismissal`.

**Keyboard and screen reader.** Focus moves to the first field with a fine pointer, and to the dialog's title with a coarse pointer, so the keyboard doesn't cover the dialog before it is read. In a danger dialog it moves to the safe choice. It returns to where it came from. Escape closes. Tab stays inside. The title names it.

**Content limits.** Title is a question or an action, up to 60 characters, wraps to two lines. Text says what will happen, with numbers. The button repeats the verb.

**Phone.** Small ones stay a box with 16 px at the sides. Others fill the screen: title and close at the top, action in a bar at the bottom.

**Example copy.**

| | Title | Text | Actions |
|---|---|---|---|
| Danger | Delete 3 [Shifts]? | They're drafts, so no one has been told. You can undo this. | Keep them, Delete 3 [Shifts] |
| Confirm | Discard 12 changes? | The [schedule] goes back to the last published version, from Mon 7 Dec. | Keep editing, Discard 12 changes |
| Changed by someone else | This [shift] changed since you opened it | Declan moved it to Tue 15 Dec at 09:12. Refresh to see it. Your changes won't be saved. | Copy my changes, Refresh |

**Builds on.** Base UI Dialog, and Alert Dialog for confirm and danger. We add the sizes, the phone version, failed and unsaved states.

**API.** Base UI Dialog anatomy: `<Dialog.Root open defaultOpen onOpenChange(open, eventDetails) disablePointerDismissal>`, with Trigger, Portal, Backdrop, `Popup size="small | default | large"`, Title, Description and Close. Confirm and danger use Base UI AlertDialog with the same parts, so danger is a choice of root plus a danger Button, not a variant.

## 30. Side panel

**Purpose and release.** Reads or edits one record over the page, which is dimmed. Release 1, PRD 6 (SCH-03).

**When to use it.** To read or edit one record without leaving the page, such as a [shift] on the week. A short decision that must come first is a Dialog. Below `breakpoint-grid` it becomes a full-height sheet (Phone).

**Anatomy.** Header (title, close, optional menu), scrolling content, footer with actions.

**Variants.** Read, edit, wide.

**Sizes.** `size-panel-default` (480) or `size-panel-wide` (560), full height below the offline strip when it shows (section 43). Inset `space-inset-panel`. `radius-panel` on the two inner corners. Title `type-heading-md-medium`. Lines `color-border-divider` under the header and above the footer once content scrolls.

**States.**

| State | What changes |
|---|---|
| Open | `color-surface-overlay`, `shadow-dialog`, `z-panel`. The page behind is dimmed with `color-overlay-scrim` (decision 97). The offline strip stays clear of it. The shift it shows is selected in the grid |
| Loading | Title at once, skeleton below |
| Unsaved changes | Footer shows "Unsaved changes" in `color-text-secondary` beside the buttons |
| Busy, failed, changed by someone else | As Dialog |
| Locked after start | Fields read-only, banner: "This [shift] has started, so it can't be changed here." (SCH-16) |
| Offline | Fields read-only. On a desktop the offline strip says why. As a phone sheet, the Banner's Offline variant sits at the top of the sheet (decision 30) |
| Not found | Not found, inside a panel (section 42) |
| Hover, focus, pressed, disabled, selected | On its controls |

**Behaviour.** Slides in from the right over `duration-panel-open` with `ease-slide`, and out over `duration-panel-close`. The dimming fades in with it. The page behind keeps its size and its place, and can't be scrolled, pressed or reached by key. Pressing it closes the panel, after asking if something was typed. With reduced motion the panel fades in without sliding.

**Keyboard and screen reader.** Focus moves to the title and stays in the panel: Tab goes round inside it. Escape closes, after asking if something is unsaved, and focus returns to the shift. A region named by its title.

**Content limits.** Title wraps to two lines. One column of fields at 480.

**Phone.** A full-height sheet from the bottom with `radius-dialog` top corners, a scrim, icon `arrow_back`, and the main button in a bar at the bottom. There it does hold focus.

**Example copy.** Titles "Add [shift]", "Edit [shift]". Footer "Save as draft", "Cancel".

**Builds on.** Base UI Drawer, from the right, modal. We add the sticky footer, unsaved and locked states.

**API.** Base UI Drawer: `<SidePanel.Root open defaultOpen onOpenChange(open) swipeDirection="right">`, with `Popup size="default | wide"`, Title, Close, and our `<SidePanel.Body>` and `<SidePanel.Footer status>`. Below `breakpoint-grid`, the same root becomes a modal sheet with `swipeDirection="down"`. Check `swipeDirection`, `data-swiping` and the swipe movement variable against the installed Base UI Drawer.

## 31. Menu

**Purpose and release.** A list of actions for one thing. Release 0, PRD 6 (SCH-09).

**When to use it.** For a list of actions on one thing, from a button or a right click on a [shift]. To choose a value, use Select. On a phone, the same actions open as an Action sheet.

**Anatomy.** Box, items (icon, label, optional shortcut, optional second line), dividers, optional heading.

**Variants.** From a button, right click on a shift, with a submenu.

**Sizes.** Width `size-menu-min` to `size-menu-max`. Item `size-row-menu-item` (36, 32, 48), sides `space-inset-menu-item`, `radius-menu-item`. Box inset `space-inset-menu`, `radius-menu`. Text `type-body-md-medium`, or `type-body-sm-medium` in compact. Second line `type-caption-md-regular`.

**States.**

| State | What changes |
|---|---|
| Open | `color-surface-overlay`, `shadow-overlay`, `z-menu` |
| Item hover or highlight | `color-surface-hover` |
| Item pressed | `color-surface-pressed` |
| Item selected | icon `check` at the end |
| Item can't be chosen | Label `color-text-disabled`, reason on the second line in `color-text-secondary`. Can be highlighted, not chosen |
| Danger item | Label and icon in `color-status-danger-text`, last, after a divider |
| Busy | The item shows a spinner and the menu stays open |
| Focus | Focus sits on the highlighted item, which shows `color-surface-hover` and the ring inside |
| Read-only, error | n/a. A failed action gives a toast |

**The shift action list.** Same words, icons and order in the menu, the action sheet and the bulk bar:

| Order | Label | Icon | Can't be chosen when |
|---|---|---|---|
| 1 | Edit | icon `edit` | "This [shift] has started" |
| 2 | Move to… | icon `drive_file_move` | "This [shift] has started" |
| 3 | Copy | icon `content_copy` | Never |
| 4 | Assign to… | icon `person_add` | "This [shift] has started" |
| 5 | Split… (Release 2) | icon `call_split` | Hidden until Release 2 |
| 6 | Release to [open shifts] | icon `person_remove` | "It's already open" |
| 7 | Delete | icon `delete` | "This [shift] has started" |

**Behaviour.** Opens from its trigger over `duration-menu-open` with `ease-enter`, `motion-scale-open` and `motion-offset-open`, and closes over `duration-menu-close` with `ease-exit`. It starts `motion-offset-open` nearer its trigger, on whichever side Base UI placed it, and moves away from it. "…" means another step follows. An action that can't be chosen stays in its place with the reason. Base UI's `disabled` on Menu.Item makes an item ignore interaction, and its docs don't say whether such an item can still be highlighted: confirm against the installed version at build. If it can't, the item stays enabled and the wrapper does nothing on a press.

**Keyboard and screen reader.** Up and Down, Home and End, typing finds a label, Right opens a submenu, Escape closes and returns focus. Opens at once from the keyboard.

**Content limits.** Labels 1 to 3 words and wrap with a 30-letter label. Up to 8 items.

**Phone.** Opens as an Action sheet.

**Example copy.** See the list.

**Builds on.** Base UI Menu and Context Menu. We add the reason line, the danger item and the shared list.

**API.** Base UI Menu and ContextMenu anatomy: `<Menu.Root open defaultOpen onOpenChange(open, eventDetails)>`, with Trigger, Portal, Positioner (`side`, `align`, `sideOffset`), Popup, `Item` (`onClick`, `disabled`, `disabledReason`, `closeOnClick`, `variant="default | danger"`), Separator, Group, GroupLabel, SubmenuRoot and SubmenuTrigger. We add `<Menu.ItemReason>`. The shift action list is one data array, rendered by Menu, Action sheet and the bulk bar.

## 32. Action sheet

**Purpose and release.** The same actions as a menu, within thumb reach. A core component in PRD 22. Release 1, PRD 19 (SCH-09).

**When to use it.** With touch, for the actions a Menu holds with a mouse, a short choice, or a short form, within thumb reach. With a mouse, use Menu or Popover.

**Anatomy.** Scrim, sheet, handle, title with the thing it acts on, items, Cancel apart from them.

**Variants.** Actions, choice (with a check), with a short form.

**Sizes.** Full width, up to 85% of the window. `radius-dialog` on the top corners. Inset `space-inset-panel`. Handle 36 by 4, `radius-pill`, `color-border-divider`. Item `size-row-menu-item`, 48. Title `type-body-md-medium`, second line `type-caption-md-regular`. Adds the phone's safe area at the bottom.

**States.**

| State | What changes |
|---|---|
| Open | `color-surface-overlay`, `shadow-dialog`, over `color-overlay-scrim`, at `z-dialog` |
| Item pressed | `color-surface-pressed` |
| Item selected | icon `check` |
| Item can't be chosen | As Menu, with the reason |
| Danger item | `color-status-danger-text`, last, with `space-gap-related` above |
| Busy | Item shows a spinner |
| Focus | Ring drawn inside |
| Hover, read-only, error | n/a on touch. Errors are toasts |

**Behaviour.** Rises from the bottom over `duration-panel-open` with `ease-slide`. Dragging it down closes it, and so does a quick downward flick of any length (Base UI Drawer's swipe), Cancel and a tap on the scrim. After "Move to…" it closes and the list shows where the [shift] can go.

**Keyboard and screen reader.** A dialog named by its title. Focus goes to the title, stays inside and returns. The drag handle is hidden from screen readers, because Cancel does the same.

**Content limits.** Labels wrap. If the items don't fit, they scroll and Cancel stays.

**Phone.** This is the phone version of Menu. It isn't used with a mouse.

**Example copy.** Title "Door supervisor, 22:00–06:00", second line "Mon 14 Dec, Harbour Gate". Items as in the shift action list. "Cancel".

**Builds on.** Base UI Drawer, from the bottom.

**API.** The same item API as Menu, drawn by Base UI Drawer from the bottom: `<ActionSheet.Root open defaultOpen onOpenChange(open)>`, with Title, Description, Item and Cancel. A `<ResponsiveMenu>` picks Menu or Action sheet by pointer, so callers write the items once.

## 33. Tabs

**Purpose and release.** Parts of one record. Release 0, PRD 22.

**When to use it.** To split one record into parts. To switch between views of the same thing, use Segmented control. To go to another place, use Navigation item.

**Anatomy.** Row of tabs, bar under the current one, panel.

**Variants.** Plain, with a count.

**Sizes.** Height `size-row-tab` (40, 36, 48). Text `type-body-md-medium`. Sides 12. Bar `border-width-marker` in `color-border-selected`. Line under the row `border-width-hairline` in `color-border-divider`.

**States.**

| State | What changes |
|---|---|
| Default | Label `color-text-secondary` |
| Hover | Label `color-text-primary` |
| Focus | Ring drawn inside |
| Pressed | `color-surface-pressed` behind the label |
| Selected | Label `color-text-selected`, and the bar |
| Disabled | Not used. Leave the tab out, or show its empty state |
| Loading | The tab changes at once and its panel shows a skeleton |
| Error | A count in the attention colours: "Licences, 1 problem" |
| Read-only | n/a |

**Behaviour.** The bar moves to the new tab at once, and the labels change colour over `duration-hover`. From the keyboard nothing animates. The current tab is in the web address. Every tab label is medium, selected or not, so the row doesn't shift (decision 113).

**Keyboard and screen reader.** One tab stop. Left and Right move between tabs, Enter or Space opens one, so a slow panel doesn't load for every key press.

**Content limits.** Labels of 1 or 2 words. A renamed label may be long, so the row scrolls sideways and never shortens.

**Phone.** Scrolls sideways, with the next tab part-visible. Up to 6.

**Example copy.** "Details", "Licences", "[Shifts]", "Activity".

**Builds on.** Base UI Tabs. We add counts, the reserved width and the scrolling.

**API.** Base UI Tabs: `<Tabs.Root value defaultValue onValueChange(value) orientation>`, `<Tabs.List activateOnFocus={false}>`, `<Tabs.Tab value>`, `<Tabs.Panel value>`. A count is a child of its tab, `<Count tone="attention">`. The page keeps the value in the web address.

## 34. Tooltip

**Purpose and release.** A name or a full text, on hover and focus. Release 0, PRD 18.6.

**When to use it.** To name an icon button or rail item, give a disabled control's reason, sum up a [shift], or show shortened text in full, on hover and focus. Never for anything a phone user needs, because a tooltip needs a pointer or a keyboard: that goes in a help tip, the panel or a Popover. A help tip is the one kind that opens on a tap.

**Anatomy.** Box and text. No arrow.

**Variants.** Name of an icon button, full text of something shortened, shift summary (up to four lines), help tip (a field's help, on an `info` icon by its label; Form field, decision 84).

**Sizes.** Widest `size-tooltip-max`, 320. Inset `space-inset-tooltip`. `radius-tooltip`. Text `type-body-sm-medium`, 13/20, so the full text is never smaller than what it reveals. 6 px from its trigger.

**States.**

| State | What changes |
|---|---|
| Open | `color-tooltip-background`, `color-tooltip-text`, `shadow-overlay`, `z-tooltip` |
| Next one nearby | Opens at once, with no fade |
| Every other state | n/a, it isn't interactive |

**Behaviour.** Opens after `duration-tooltip-delay`, at once on keyboard focus, and fades over `duration-tooltip-open`. A help tip opens at once, because its icon is there for nothing else, and a tap opens and closes it. Escape closes it. The pointer can move onto it without closing it (WCAG 1.4.13).

**Keyboard and screen reader.** Adds nothing new: the name or description is already on the trigger. A help tip's words are also the control's own description.

**Content limits.** Up to 80 characters, or four short lines for a shift. No links or buttons inside.

**Phone.** None, except the help tip, which opens on a tap. Never put anything else in a tooltip that a phone user would miss: the shift summary is also in the panel.

**Example copy.** "Next week". "Senior residential care worker".

**Builds on.** Base UI Tooltip, with one provider so the next one opens at once.

**API.** One `<Tooltip.Provider delay={500} timeout={400}>` at the app root. Then `<Tooltip.Root>` with `<Tooltip.Trigger render={<IconButton />}>` and `<Tooltip.Popup>`. A shorthand, `<Tooltip label>{trigger}</Tooltip>`, covers most uses.

## 35. Navigation item

**Purpose and release.** One place to go, and where you are now. Release 0, PRD 22.

**When to use it.** For one place to go in the app, in the side navigation, the rail or the phone tab bar. Parts of one record are Tabs, and the way up from a page is Breadcrumb and back link.

**Anatomy.** Icon, label, optional count. They hang from the first line, so a label on two lines keeps its icon level.

**Variants.** Side navigation, rail (icon only, with a tooltip), phone tab bar (icon over label), group heading.

**Sizes.** Side: `size-layout-nav` wide, item `size-row-nav-item` (36, touch 48), sides `space-inset-field`, `radius-control-small`, `space-gap-tiny` between, icon and label 10 px apart. Group heading `type-caption-md-medium` in `color-text-secondary`, 6 px over its items, with `space-gap-group` before the group. Rail: `size-layout-nav-rail` wide, items 44 wide and as high as in the open version, so the icons hold still. A heading becomes a short line there, in the same height. Tab bar: `size-layout-tab-bar` high plus the safe area, up to five items. Icon `size-icon-default`, or `size-icon-large` in the tab bar. Label `type-body-md-medium`, or `type-caption-md-medium` in the tab bar.

**States.**

| State | What changes |
|---|---|
| Default | `color-nav-text-default` for the label, `color-icon-default` for the outlined icon, on `color-surface-page` |
| Hover | `color-nav-item-hover` |
| Focus | Ring |
| Pressed | `color-nav-item-hover` with `motion-scale-press` |
| Current | `color-nav-item-selected`, a pale blue, with `color-nav-text-selected`, blue, for the label and a filled icon (decision 105). The weight stays the same, so nothing shifts (decision 88). No bar at its side (decision 81). The tab bar has no fill: filled icon in `color-icon-selected`, label `color-text-selected` |
| Needs attention | Count in `color-count-background-attention` and `color-count-text-attention`. Only when someone isn't where they should be right now (decision 88) |
| Plain count | The number alone in `color-text-secondary`. In the rail, on the icon's corner: `color-count-background-default` and `color-count-text-default` |
| Tab bar pressed, focus | Pressed: `color-nav-item-hover`. Focus: the ring drawn inside, at `border-offset-focus-inset` |
| Loading | n/a. The item becomes current at once and the page shows its own skeleton |
| Disabled | Not used. Leave out places the person can't go |
| Selected, read-only, error | Selected is Current. The others are n/a |

**Behaviour.** The rail is the default from `breakpoint-grid` to `breakpoint-wide`, and the open version above it. People can switch, and the choice is remembered. Order never changes. Navigation sits at `z-nav`.

**Keyboard and screen reader.** Links in a `<nav>` named "Main". The current one has `aria-current="page"`. The count is part of the name: "Inbox, 3 unread". The number itself is drawn by CSS from a `data-count` attribute, as an avatar's initials are (decision 58), so the visible label stays "Inbox" (WCAG 2.5.3). A "Skip to content" link comes first, at `z-skip-link`.

**Content limits.** Labels wrap to two lines in the open version. The rail has only tooltips. The tab bar uses a label's short form if the plural is over 10 letters. The label renderer has no short form yet: the ticket that builds the tab bar adds it and decides what an empty one shows (R0-23).

**Phone.** Tab bar for workers in Release 1: [Schedule], Inbox, Profile. From Release 2: [Schedule], [Open shifts], Requests, Inbox, Profile (decision 78). "Open shifts" is over 10 letters, so it needs the short form above before Release 2. Managers need their own set, which depends on the open question about phones.

**Example copy.** "[Schedule]" with icon `calendar_month`, "[Workers]" with icon `group`, "[Sites]" with icon `location_on`, "Licences" with icon `badge`, "Inbox" with icon `inbox`, "My [shifts]" with icon `event_available`, "Requests" with icon `assignment`, "Reports" with icon `insert_chart`, "Settings" with icon `settings`. Requests and Reports join in Release 2 (decision 77). [Open shifts] has no icon yet: it gets one when its screen is designed.

**Builds on.** The router's link in our own markup, with our Tooltip for the rail.

**API.** `<Nav.Root label="Main" layout="auto | open | rail">` holding `<Nav.Item href icon label active count countLabel="3 unread" countTone="default | attention" render={<RouterLink />}>` and `<Nav.Group label>`. `auto`, the default, follows the window: a rail, then open from `breakpoint-wide`. `tabBar` joins with the tab bar (R1-10). The app shell draws the `Nav.Root` itself. The layout reaches items through context, not a prop on each. `active` sets `aria-current="page"`.

## 36. App shell

**Purpose and release.** The frame every page sits in: navigation, page header, banners and the page itself, and a plain frame for the pages before sign-in. Release 0, epic 0.5 ("web app shell, responsive down to phone size"), PRD 3 and 22, ACC-06.

**When to use it.** Round every page: the signed-in frame with navigation, and the plain frame for the pages before sign-in.

**Anatomy.** Skip link. Offline strip, only when offline. Navigation: company row, items in groups, then Settings and the account button at the foot. The page, a white sheet: page header (the navigation toggle, breadcrumb or back link, title, up to three actions), optional toolbar, banner slot, page content. On a phone: page header, content, phone tab bar. Signed out: no navigation. From `breakpoint-grid` of the frame's own width, the day panel on the start side and the form bare on the page beside it; below that, the form alone. One other way in, when the card has one, sits in the top end corner (decisions 57 and 61).

```
[ Offline strip, only when offline, full width                         ]
[  company      ][ Page header: [<] breadcrumb, title        actions   ]
[  Inbox        ][ Toolbar, on pages that have one                     ]
[  Planning     ][ Banners                                             ]
[   items       ][ Page content                                        ]
[  Records      ][                                                     ]
[   items       ][                                                     ]
[  Settings     ][                                                     ]
[  account      ][                                                     ]
```

**Variants.**

| Variant | Who | Release | What differs |
|---|---|---|---|
| Staff | Owner, admin, manager | Frame in Release 0, items arrive with their features in Release 1 | Navigation lists only the places the role can open (epic 0.4). Owners, admins and managers who hold a position also get "My [shifts]" after [Schedule], which opens the worker's views (decision 32) |
| Worker | Worker | Release 1, epic 1.10 | Three items: [Schedule], Inbox, Profile |
| Signed out | Anyone not signed in | Release 0, epic 0.3 | No navigation. The sign-in, sign-up, code, password reset and "Your account is ready" cards (R0-12, decision 62, flow in [the sign-in flow spec](flows/r0-sign-in.md)), invites, and errors before sign-in |
| Client viewer | Client viewer | Release 4 | Not designed here. The client portal frame comes with its features (PRD 12.4) |
| Platform admin | Platform super admin | Release 6 | Not designed here, nor the support-session banner (PRD 17) |

| Width | Staff | Worker |
|---|---|---|
| `breakpoint-wide` and up | Navigation open | Navigation open |
| `breakpoint-grid` to `breakpoint-wide` | Rail | Rail |
| Below `breakpoint-grid` | Drawn on 23 December 2026 with the sites and people pages (flows/r1-sites-and-people.md). The designer chose the worker's phone frame with the staff's own tabs: [Schedule], Inbox, [Workers], More. Both founders agreed the week as a list in December 2026 (PRD D41); that list is still to be drawn | Page header and phone tab bar |

The signed-out frame splits at `breakpoint-grid` of its own width, not the window's: it is a size container, so a preview behaves as the app does (Sizes).

**Sizes.**

| Part | Sizes |
|---|---|
| Navigation | `size-layout-nav` open, `size-layout-nav-rail` as a rail, full height, on `color-surface-page`, `size-layout-page-top` (40) of room above the company row (decision 104). Sides 10 px in both, which is the rail less its 44 px item, halved, so icons don't move when it opens or closes. Items as Navigation item. The groups scroll by themselves; the company row above and Settings and the account below stay in view |
| The page | From `breakpoint-grid`: a white sheet on the frame, `color-surface-raised`, `radius-card`, `space-gap-close` in from the top, end and bottom, none beside the navigation. `shadow-raised` is its only edge (decision 88). Below, the page fills the screen |
| Company row | 48 high, so the name is level with the page title. The company's initials, the first letters of its first two words ("HG" for Harbour Guard Security), in a 24 square, `radius-control-small`, `type-caption-md-medium`, `color-nav-company-mark` and `color-text-inverse`, then the name in `type-body-md-medium`. From Release 1, for someone in more than one company, the row is a button with icon `unfold_more` that opens the company switcher. In the rail only the initials show |
| Navigation toggle | A quiet icon button of `size-control-small`, first in the page header, 10 px from the sheet's side |
| Account button | `size-control-default` high, `radius-control-small`, avatar `size-avatar-small`, name `type-body-md-medium`, gap `space-gap-close`. In the rail, the avatar alone, in an item the size of a rail item (Navigation item). The name shortens on one line, and the account menu's header shows it in full |
| Page header | From `breakpoint-grid`, `size-layout-page-top` (40) of room above the title and 12 under it (decision 103). When the page scrolls, that room goes and a bar `size-layout-page-header` (56) high stays. Below `breakpoint-grid`, at least `size-layout-page-header` high with no room above. Sides `space-inset-page`, on `color-surface-raised`. Title `type-heading-lg-medium`, or `type-heading-md-medium` on the schedule page. Buttons `size-control-default`, `space-gap-close` apart |
| Toolbar | `size-layout-toolbar`. The page decides what it holds |
| Content | `space-inset-page` at the sides and the bottom, nothing above. Lists, tables, reports and the schedule take the full width, edge to edge with the page header (decision 114). Pages of forms and settings stop at `size-layout-page-max`, from the same left edge |
| Phone, worker | Page header as above, with `space-inset-page` sides. The tab bar's place is `size-layout-tab-bar` plus the safe area, and the content keeps that much space free at its foot |
| Signed out, from `breakpoint-grid` | `color-surface-signed-out`. Two columns, 2 parts to 3. The panel, on the start side: `color-surface-signed-out-panel`, inset `space-inset-dialog`, a `border-width-hairline` line in `color-border-signed-out-panel` on its end side, its parts `space-gap-section` apart: the top row, the day, the promise. The form sits bare on the page, in the middle of its column across and down, with at least `space-gap-region` round it: no surface, radius or shadow, `size-dialog-small` less `space-gap-section` twice (352) wide. Its place is worked out when the card opens and when the height that can be seen changes, then held, so a message that arrives later pushes down and nothing a person is reading moves up (decision 61). It opens with its title, the page's level 1 heading, in `type-display-lg-medium`, which decision 19 allows now the form is not in a card. An optional line sits under it, `space-gap-close` below, in `type-body-md-regular` and `color-text-secondary`. Only the title runs past the column, to `size-dialog-small` (400), from the same start edge. An email address in the line stays in one piece, moving to the next line when it doesn't fit. One over 40 characters would cost a phone a line and push the code boxes under the keyboard, so it breaks after its "@" or after a hyphen: it is written with a `<wbr>` after the "@", and `overflow-wrap: anywhere` breaks inside a part only when that part is still too wide. Lines and messages wrap so none ends on one stray word (`text-wrap`). Then `space-gap-section` to the first banner, field or button. A banner has `space-gap-section` after it too. Fields sit `space-gap-form` apart, measured from one field's box, or its message when there is one, to the next label, and the last field has `space-gap-section` before the main button. A link about a field, such as "Forgot your password?", sits `space-gap-field` under it, standalone, with the same `space-gap-section` before the button, measured from its words. Under the main button there is one action at most (decision 85): a standalone link `space-gap-group` below, centred on the button, or a quiet line at the same distance, from the start edge: a lead-in in `type-body-md-regular` and `color-text-secondary` with one inline link, or one inline button (section 1, Inline) when it does something, such as "Didn't get it? Check your spam folder. Send a new code". The link or button wraps as one piece, so its label is never split across lines. A status line for that button sits `space-gap-field` under the quiet line, looking as Button's reason line. Hints, messages, reasons and status lines are `type-body-sm-regular` (decision 69). A second quiet line sits `space-gap-close` below the first, so the two read as one group. An email address in a line is set in `type-body-md-medium` and `color-text-primary`, so the person can check it at a glance. [The sign-in flow spec](flows/r0-sign-in.md) draws it (section 4.1) |
| Signed out, below `breakpoint-grid` | No panel and nothing on top. The form alone, in the middle of what can be seen, full width less `space-inset-page` on each side, up to `size-dialog-small`. When a keyboard takes part of the height, the form moves to the middle of what is left over `duration-card-change`, or to the top when it doesn't fit, so every field stays above the keyboard (decision 44). Its title is `type-heading-lg-medium`. The rest is as from `breakpoint-grid`, at full width |
| Signed out, the corner | One line at most, in the top end corner: a lead-in in `type-body-md-regular` and `color-text-secondary` with one link, to signing up or signing in, or one inline button when it does something, such as "Wrong account? Sign out". The link is `type-body-md-medium` and takes `color-link-hover` under the pointer (decision 83): the weight is its second cue beside the colour (WCAG 1.4.1). From `breakpoint-grid` it is level with the panel's top row, `space-inset-dialog` from the edges; below, `space-inset-page` from the side, in a row `size-control-target-min` high, `space-gap-close` from the top. The link's target is `size-control-target-min` high at both. It wraps, balanced, when it doesn't fit (two lines at 320), and the form never starts closer than `space-gap-tight` under its row. In the page it comes before the form. When the next card has the same line it stays put; a different one fades in once the old one has gone (decision 61) |
| Signed out, the day | The top row: the product's mark in `type-body-md-medium` at the start, the device's date at the end in `type-body-sm-regular`, `color-text-secondary` and tabular figures, as "Sun 20 Dec" in en-GB. The time isn't repeated here: it is on the now line. The day fills the space left: 24 hours, starting on the last 3-hour label at least 8 hours ago (03:00 at 13:40, 15:00 at 23:30), so there is always more ahead than behind (decision 68). A label every 3 hours down the start side in `type-caption-md-regular`, as "15:00", with the date at midnight instead, as "Tue 22", each with a `border-width-hairline` line in `color-border-divider`; three lanes of sample shifts, each on its position's background colour with a hairline ring of its dot colour at 16%, `radius-shift`, and its times in `type-caption-md-medium` in its text colour; and a now line, `border-width-hairline` in `color-border-selected`, with a dot at its start and the time near its end in `type-caption-md-medium` and `color-text-selected`, `space-gap-close` twice in from the end, changing on the minute. The hours before now sit under a wash of the panel's own colour at 62%, with the shifts' times above it at full strength (decision 36). A shift's times step down when the now line would run through them. A shift that runs past either end of the day shown is cut square there and keeps its times. One that starts before the end and carries on from the start shows at both. A piece shorter than 2 hours isn't drawn. When someone is signed in with no employer yet (NC-1, CO-1) or their account has been deactivated (NC-2), the day is empty: the hours and the now line stay, and the shifts fade out over `duration-reveal` (decision 65). The shifts are fixed decoration, the same for everyone, in five position colours (teal, petrol, violet, magenta, brown), with no names and none of the renameable terms. Under the day, the promise in `type-heading-lg-medium`, at most 18 characters a line |
| Signed out, the error before sign-in | `plain`: no panel. The form column alone, in the middle |
| Skip link | Hidden until it has focus. Then a small secondary button, `space-gap-close` from the top and start edges, at `z-skip-link` |
| Layers | Navigation `z-nav`, page header `z-page-header`. Panels, dialogs, menus and toasts keep their own |

**States.**

| State | What changes |
|---|---|
| Navigation open | Labels, group headings, company name, account name. Toggle icon `left_panel_close`, tooltip "Collapse menu" |
| Navigation as a rail | Icons only, each with a tooltip of its name. The company row shows its initials and the account button the avatar. Toggle icon `left_panel_open`, tooltip "Expand menu" |
| Toggle hover, focus, pressed | As Icon button |
| Account button hover, pressed, open | `color-nav-item-hover`, then Menu open |
| Page scrolled | The page header stays at the top and gains a `border-width-hairline` line in `color-border-divider` along its bottom |
| Loading, first page after sign-in | The frame draws at once. The navigation shows six skeleton items until the person's places are known. The page shows its own skeleton |
| Loading, another page | Navigation and header stay. The new item becomes current at once and only the content shows a skeleton |
| Empty | n/a. Every role has at least one place to go, and a page with nothing in it shows Empty state |
| Error, the frame can't load | The session or the person's places didn't load: Error state, whole page, in the signed-out frame. A navigation built on a guess could list places the person can't open |
| Error, a page can't load | The frame stays and the content shows Error state |
| Offline | The offline strip runs across the top and pushes everything down. Pages already loaded stay readable and can't be changed. A page not loaded yet shows Error state, offline |
| No permission | The frame stays and the content shows No permission. The navigation never lists a place the role can't open |
| Not found | The frame stays and the content shows Not found |
| Signed out by the system | The session ended, or access was removed (SEC-03). The next request opens the sign-in page with an info Banner. After signing in, the person goes back to the page they were on, if they still have access |
| Selected, disabled, read-only | n/a. Navigation item holds Current, and the frame holds no value |

**Behaviour.**

- The layout follows the width table. The toggle overrides it, and the choice is remembered on this device. From `breakpoint-grid` up the toggle is always there.
- An open navigation pushes the page aside and never covers it. It changes width at once, because width never animates, and its labels fade in over `duration-hover` with `ease-enter`. From the keyboard, nothing fades. The toggle sets `data-nav-toggled` on the shell only when a pointer presses it, and removes it when the keyboard does, so the labels don't fade when the page loads or from the keyboard. The rail keeps every label and the company's name laid out in their open place, hidden: a label on two lines is then as high in both, and no icon moves (R0-29).
- From `breakpoint-grid`, the frame is as high as the window and never scrolls. The page scrolls inside its sheet, with its header stuck to the sheet's top, and the navigation's items scroll by themselves when they don't fit. The offline strip pushes both down. The sheet's scroll padding at the top covers the header, so a focused control is never hidden under it (WCAG 2.4.11). On a phone the page scrolls the window.
- A new page moves focus to its title, a level 1 heading, and sets the document title to the page title and the company name. It starts at the top. Back restores the scroll position and filters.
- The page header holds one primary button at most, and up to three actions. More go in a menu button with icon `more_vert`.
- Banners sit under the page header, or under the toolbar, as Banner says. Toasts sit bottom right, and above the tab bar on a phone.
- The account button opens Menu upwards: a header with the person's name, email and company in `type-caption-md-regular`, then "Your account" with icon `account_circle`, a divider, and "Sign out" with icon `logout`. Signing out asks nothing and opens the sign-in page.
- The company row shows the company's name as text in Release 0. In Release 1, people in more than one company get the company switcher there (ACC-08), a separate component. Everyone else sees the name as text, with no `unfold_more`.
- `{product}` stands where the product's name, Okwa, goes. There is no logo yet (overview.md).
- The page's `<html>` carries `lang` from the person's language setting (PRD 18.7), `en-GB` until there are others, so screen readers pick the right voice and browsers spell-check and hyphenate in British English.
- The viewport tag is `width=device-width, initial-scale=1`, never with `maximum-scale` or `user-scalable=no`, so people can always zoom.
- Every signed-out card has a title that names its step, and the document title is that title alone. On a computer (a pointer that hovers, from `breakpoint-grid` up) focus goes to the first empty field when a card opens, or to the first field when all are filled in. On a phone, and on a card with no field, it goes to the title, because a field with focus would open the keyboard over the page (decision 66). A card whose one task is the emailed code (SI-2, SU-2 and PW-2 in the flow spec) puts it in the code box on every device: it is the only thing to do there, and phones offer the number pad, and the code where they can, once the box has focus (section 39). The card's `<form>` is named by its title and described by its line, so a screen reader that lands in a field hears both.
- One signed-out card gives way to the next over `duration-card-change`, and the frame stays. Going on, the new card arrives from the end side; going back, from the start side, each by `motion-offset-card`. The title, the full-width button and an email field that both cards have slide to their new place, so the eye keeps them; everything else fades in. The old card, under the new one, is gone in the first quarter of the time, and what fades in starts then, so the two never print over each other. A card that is still arriving leaves from where it has got to. Focus moves at once, and the next card takes typing and clicks from its first frame. With reduced motion the old card goes at once, what both cards have is simply in its new place, and the rest fades in (decision 60).
- On the first page of a visit the now line runs down from the top of the day to the time, once, over `duration-day-now` with `ease-enter`, and the wash behind it follows. It waits `duration-day-now` first, so the eye is there before it moves. It doesn't run again on the next card, and with reduced motion it is simply there (decision 65).
- The panel's 24 hours are set when the frame opens and stay put from card to card. While the page is open the now line walks on down, on the minute. The hours move up under it, with no animation, only when the page comes back into view (`visibilitychange`) or once the line is two thirds of the way down, so nothing big moves beside someone typing (decision 68).
- **Nothing jumps on a signed-out card** (decision 65). A message that opens (a field's, a Banner, a line under a button) slides the rows under it to their new place over `duration-reveal`, from wherever they are, and is uncovered from its top edge at the same rate. With reduced motion it only fades. A field's message that goes leaves its room until the card changes. A press on a button or link of the card keeps the focus in the field until it is let go, so the field's check, and the message it may open, waits for the press to finish: handle `mousedown` on them and prevent its default. A message that gets longer uncovers only its new lines. When the offline strip arrives or goes, the form gives up or takes back that height above it, so the field someone is typing in stays put.
- On a signed-out card, a field's own error sits under the field. A message about the whole card (a 401 on email and password, too many tries, a request that didn't go through, signed out, password changed) is one Banner under the card's line, above the fields, with no stripe on its leading edge. The most serious shows; there is never more than one. Two buttons say it on the line under them instead: "Send a new code" (section 39) and "Check again" on "Your account is ready", which also answers there when nothing has changed: "Not yet. Checked at 14:02." (decision 70).
- The main button stays in the card under its fields on a phone too. It doesn't move to a bar at the foot of the screen (Button, Phone), because the keyboard would cover the bar and each card holds one short task (decision 44).
- No "Keep me signed in" box, and no copy that promises how long a session lasts: sessions last 30 days since last use for workers and 12 hours for everyone else (PRD D47).
- Signed-out pages don't load analytics (R0-28 AC6) and send no referrer (`Referrer-Policy: no-referrer`, as R0-13 AC7 sets for the API). A code or a token never sits in an address a person might share: a link's token is taken out of the address bar as soon as the page opens.

**Keyboard and screen reader.** Tab order: skip link, the offline strip's action, navigation, page header, toolbar, content. The navigation is a `<nav>` named "Main". The page header and content sit inside `<main>`, so "Skip to content" lands on the page title. F6 and Shift with F6 move between the navigation, the page and, when open, the side panel and the toasts. The toggle is named "Menu" and says whether it is open with `aria-expanded`. Its tooltip says what it will do. The account button is a menu button named "Niamh Kelly, account" in both states. The person's name comes first because it is the text a person sees beside the avatar in the open navigation, so speech input works by saying it (WCAG 2.5.3). The avatar's initials are drawn by CSS (Person, section 14), so the name holds all of the button's visible text. "Account" says what the menu holds. In the rail every item keeps its label as its name.

**Content limits.** The company name wraps to as many lines as it needs and the row grows. It is never shortened. Navigation labels follow Navigation item: two lines open, tooltips in the rail. The page title wraps to two lines and the header grows. Draw the navigation with a 3-letter label, "Spa", and a 30-letter one, "Night residential care workers". The navigation shows plurals, so this replaces design-system.md's singular test string, "Senior residential care worker", which is also 30 letters.

**Phone.** The worker's frame is a page header on top, with the title and a back link on deeper pages, the content, and the phone tab bar at the bottom. **It depends on the phone tab bar, a Release 1 component.** This frame only reserves the bar's place, and Navigation item already sets its items, so the worker's phone frame ships with the tab bar in Release 1. For owners, admins and managers below `breakpoint-grid`, the frame holds the week as a list (PRD D41) and isn't designed yet. The signed-out frame works at 320 px.

**Example copy.**

- Skip link: "Skip to content".
- Toggle: "Menu", with the tooltips "Collapse menu" and "Expand menu".
- Staff navigation for an admin: "Inbox". Under "Planning": "[Schedule]". Under "Records": "[Workers]", "Licences", "[Sites]". At the foot, "Settings". The order and the group names are decision 88's. Worker in Release 1: "[Schedule]", "Inbox", "Profile". From Release 2: "[Schedule]", "[Open shifts]", "Requests", "Inbox", "Profile".
- Account menu: "Niamh Kelly", "niamh.kelly@harbourgate.example", "Harbour Guard Security", then "Your account", "Sign out".
- Sign-in page after the system signed someone out: info Banner "You were signed out. Sign in again to carry on."
- Signed-out card titles: "Sign in". "Check your email", with the line "We've sent a code to niamh.kelly@harbourgate.example to check it's you." "Create your account". "Reset your password". "Set a new password". "Your account is ready". Every string, with its key, is in the flow spec, section 12.
- Document title: "Docklands Main Gate, Harbour Guard Security".

**Builds on.** Our own CSS grid and a size container for the signed-out frame, holding the position colours from Position tag (section 13), Navigation item, Icon button, Tooltip, Menu, the Person avatar, Skeleton, Banner, Breadcrumb and back link, and Offline strip. No new library.

**API.** Compound: `<AppShell.Root variant="staff | worker | signedOut" navOpen defaultNavOpen onNavOpenChange(open)>`, and for `signedOut`, `plain` (the error before sign-in: no panel), `emptyDay` (NC-1: no shifts) and `corner` (the one other way in), with `<AppShell.Nav>`, `<AppShell.Header title actions breadcrumb>`, `<AppShell.Toolbar>`, `<AppShell.Banners>`, `<AppShell.Content>` and `<AppShell.TabBar>`. The skip link and the offline strip are built in.

## 37. Breadcrumb and back link

**Purpose and release.** Says where a page sits and gives the way up. Release 0, PRD 22 ("every screen makes obvious what this is").

**When to use it.** On a page below the top level, to show where it sits and give the way up. A place at the top level is a Navigation item, and a way somewhere from inside a sentence is a Link.

**Anatomy.** Trail: the pages above this one as links, each followed by a "/" separator, then the page title. The title is the page's level 1 heading, not part of the trail. Back link: icon `arrow_back` and the name of the page above.

**Variants.**

| Variant | Where | Example |
|---|---|---|
| Trail | Page header, from `breakpoint-grid` up, on any page below a navigation item | "[Sites] /" then the title "Harbour Gate" |
| Back link | Page header below `breakpoint-grid`, on a line of its own above the title | icon `arrow_back` "[Sites]" |
| None | Pages the navigation opens directly | The title alone |

**Sizes.** Trail: links `type-body-md-medium`, separator in the same style, `space-gap-close` either side of it, all on the title's baseline. Each link is at least `size-control-target-min` high. Back link: icon `size-icon-default`, `space-gap-icon` to its label `type-body-md-medium`, at least `size-control-target-min` high, so 44 on touch. The page header grows by that line.

**States.**

| State | What changes |
|---|---|
| Default | Links and separator `color-text-secondary`. Back link icon `color-icon-default` |
| Hover | Link `color-text-primary` |
| Focus | Ring with `radius-inline-focus` corners |
| Pressed | `color-text-primary` |
| Current page | Not in the trail. It is the title after the last separator |
| Loading | Names that come from the route show at once. A name that comes from data, such as a site's name, shows a text skeleton of the same height until it loads |
| Empty | n/a. A page with nothing above it has no trail |
| Error | If a name from data doesn't load, that link shows its label instead, such as "[Site]", and still works |
| Offline | Nothing changes. Pages already loaded open from the copy, and others show Error state, offline |
| No permission | A page above that the person can't open shows as plain text in `color-text-secondary`, never as a link that leads to No permission |
| Not found | A Not found page has no trail, because the trail would name what was asked for (section 42) |
| Selected, disabled, read-only | n/a. It only links |

**Behaviour.** The trail comes from the page's place in the product, not from the browser history, so it is the same however the person arrived. The back link goes to the page above, not to the previous page in the history. If the trail and the title don't fit on one line, the earliest links drop first, down to the page above alone, and every page links up to its own parent, so nothing is lost. Below `breakpoint-grid` the back link replaces the trail. Leaving a page with unsaved changes asks first, as Dialog does.

**Keyboard and screen reader.** A `<nav>` named "Breadcrumb" holding an ordered list of links. Separators are hidden from screen readers. The current page isn't in the list: the level 1 heading after it says it. The back link is a link named "Back to [Sites]", with the icon hidden. Enter follows a link.

**Content limits.** Labels are never shortened. A single link that is still too long wraps to two lines. Release 1 pages sit at most three levels below a navigation item. Draw it with "Spa /" and with "Night residential care workers /".

**Phone.** Back link only, on its own line above the title, with a 44 high target.

**Example copy.** "[Sites] /" with the title "Harbour Gate". "[Workers] /" with "Ana Kowalska". "Settings /" with "Labels". Back link "[Sites]", named "Back to [Sites]".

**Builds on.** Link, in its quiet variant with `color-text-secondary` at rest, inside our own `<nav>`. No library part needed.

**API.** `<Breadcrumb.Root>` holding `<Breadcrumb.Link href render>` and `<Breadcrumb.Text>`, the plain item for a page the person can't open. The component draws the separators. `<BackLink href>{label}</BackLink>` names itself "Back to" and the label.

## 38. Popover

**Purpose and release.** Small extra content beside the control that opened it: a reason, a short list or a short form. Release 0, PRD 22. Used by the date picker (Release 1), the reason a place can't take a [shift] when tapped on touch (PRD 19), the day's full list from "4 more" in month view (Release 1, SCH-01, decision 34), and the coverage list (Release 4).

**When to use it.** For small extra content beside the control that opened it: a reason, a short list or a short form. A name or shortened text on hover is a Tooltip, and a list of actions is a Menu. A decision that must come first, or more than three fields, is a Dialog, and a whole record is a Side panel. Below `breakpoint-form` it opens as a sheet (Phone).

**Anatomy.** Box, optional title, content, optional actions, optional close button. No arrow.

**Variants.**

| Content | Holds | Closes on a click outside |
|---|---|---|
| Plain | Text, a short list or links | Yes |
| With form | Up to three fields and one main action | Only while nothing has been typed |

One look, so there are no variants in code. With form is a content choice. The sheet is how any popover opens below `breakpoint-form` (Phone), not a choice either.

**Sizes.** Width fits the content, from `size-menu-min` to `size-menu-max`. With a form it is `size-menu-max`. Inset `space-inset-card`. Corners `radius-menu`. Title `type-body-md-medium`, text `type-body-md-regular`, `space-gap-related` between parts. Actions at the end, small buttons of `size-control-small`, `space-gap-close` apart, the main one last. Close button: quiet icon button of `size-control-small` with icon `close`, in the top end corner. Sits `space-gap-tight` from its trigger. Never taller than the space beside the trigger: the content scrolls and the title and actions stay.

**States.**

| State | What changes |
|---|---|
| Open | `color-surface-overlay`, `shadow-overlay`, `z-menu`. The trigger shows its pressed fill |
| Hover, focus, pressed, disabled | On its controls |
| Loading | The title shows at once and skeleton lines fill the content, after 300 ms |
| Empty | One sentence in `color-text-secondary` says what isn't there. No icon |
| Error, content didn't load | One sentence that names what didn't load, such as "The list didn't load.", and a small secondary button "Try again" with icon `refresh`, which turns busy |
| Offline | Plain: shows the last copy, or Error if there is none. With form: fields read-only, the main button disabled with the reason "You're offline" |
| No permission | n/a. A control that would open something the person can't see isn't shown |
| Busy, with form | The main button is busy. It stays open until the save finishes |
| Failed, with form | A message above the actions in `color-text-error` with icon `error`. Nothing typed is lost |
| Selected, read-only | n/a. Its controls hold these |

**Behaviour.** Opens on click, tap, Enter or Space, never on hover. Opens from its trigger over `duration-menu-open` with `ease-enter`, scaling from `motion-scale-open` and moving `motion-offset-open`, and closes over `duration-menu-close` with `ease-exit`. It starts `motion-offset-open` nearer its trigger, on whichever side it sits, and moves away from it. From the keyboard it opens and closes at once. It sits below its trigger, lined up with its start edge, and moves above or beside it when there isn't room. One at a time: opening another closes it. Escape closes it and returns focus to the trigger. A popover with a form drops its typing on Cancel or Escape, because it holds three short fields at most.

**Keyboard and screen reader.** The trigger has `aria-haspopup="dialog"` and `aria-expanded`. The popover is a dialog that isn't modal, named by its title or, without one, by its trigger. On opening with a fine pointer, focus moves to the first field. With a coarse pointer, and always when it has no controls, focus moves to the popover itself, so its text is read and the keyboard opens only when the person taps a field. Tab moves through its controls. Tabbing past the last one closes it and moves on: it never traps focus. A popover opened by its trigger isn't announced again as it closes.

**Content limits.** Title up to 40 characters, wrapping to two lines. Text up to six lines, then it belongs in a side panel. Up to three fields. A 30-letter label wraps.

**Phone.** Below `breakpoint-form` it opens as a sheet from the bottom, as Action sheet: title, content, and the main action in a bar at the bottom, with "Cancel". Same content, same order.

**Example copy.**

| Use | Title | Content | Actions |
|---|---|---|---|
| Reason, tapped on touch | Can't move here | Ben already works 18:00 to 02:00 at Quay Street. | None |
| Date, with form (Release 1) | Go to a week | A date field labelled "Date" | Cancel, Go to week |
| Day list from "4 more" (Release 1) | Tue 15 Dec | Every [shift] that day, as month chips | None |
| Coverage list (Release 4) | [Coverage], Tue 15 Dec | Rows as Coverage strip | None |
| Didn't load | [Coverage], Tue 15 Dec | The list didn't load. | Try again |

**Builds on.** Base UI Popover, and Base UI Drawer for the sheet. We add the sizes, the form states, the sheet and all looks.

**API.** Base UI Popover: `<Popover.Root open defaultOpen onOpenChange(open, eventDetails)>`, with Trigger, Portal, Positioner (`side="bottom" align="start" sideOffset`), Popup, Title, Description and Close, plus our `<Popover.Actions>`. With a form, the wrapper allows closing on an outside click only while the form is untouched. The sheet below `breakpoint-form` is internal.

## 39. One-time code field

**Purpose and release.** Takes a 6-digit code from an email: after a right password on a device the product doesn't know, to finish signing up, and to choose a new password (decision 62). Release 0, epic 0.3, ACC-04, PRD D34, PRD 5.1, PRD 18.1 NFR-SEC-03 and NFR-SEC-05, R0-10, R0-11 and R0-12. The screens it sits on are in [the sign-in flow spec](flows/r0-sign-in.md). The code from an authenticator app and backup codes are not designed: the app is removed (PRD D35, 20 December 2026).

**When to use it.** Only for the 6-digit codes in MSG-03 and the sign-up and password reset emails (section 45). Other numbers and codes, such as a company code, go in a Text field.

**Anatomy.** Label, six boxes in two groups of three, help tip by the label, and message line (decisions 56 and 84). One real input lies over the boxes and holds the whole code, so it types, pastes and autofills as one field. On a sign-in card it sits under the card's title and a line that names the address (section 36). The way to another address, such as "Sign in as someone else", sits under that line, by the address it changes. Under the card's main button, a quiet line, from the start edge, says "Didn't get it? Check your spam folder." and ends in the inline button "Send a new code", with a status line under it, as the flow spec sets out in its section 4.1.

**Variants.** One kind of code, used on three cards that differ only in their words and in how much a failed code says (Example copy):

| Variant | Where | Holds | Keyboard and autofill |
|---|---|---|---|
| Sign-in code | SI-2, after a right password on a device the product doesn't know (MSG-03) | 6 digits, shown as two groups of three. Works for 10 minutes, once. A new code replaces the old one, and 5 wrong tries stop it working (R0-10 AC2) | `inputmode="numeric"`, `pattern="[0-9]*"`, `autocomplete="one-time-code"`, `name="code"`. Checked by itself when the 6th digit arrives, as Behaviour sets out (decision 40) |
| Sign-up code | SU-2, after "Create account" | The same. A code issued for one purpose is refused for the others (R0-10 AC3) | The same |
| Password reset code | PW-2, after "Send code" | The same | The same |

**Sizes.** The row fills its column, so the boxes share both edges with the fields and the button (decision 60). Boxes sit `space-gap-close` apart and the two groups `space-gap-group` apart, and the boxes share what is left: about 51 in the 352 column of a signed-out card. Each is square, never lower than `size-control-default` (40; 44 on touch) and never taller than 52, with `radius-control` corners and Text field's outline and fill. So on a 320 phone they are 40 wide and 44 high. Digits `type-heading-lg-medium` (24), centred, tabular. The caret is a 1 px line as tall as a digit. Label, help and message as Form field.

**States.**

| State | What changes |
|---|---|
| Default, empty | Six empty boxes with Text field's outline. No dots, dashes or placeholder: the boxes show the format |
| Hover | Every box's outline `color-field-border-hover`, because the whole row is one target |
| Focus | The box that takes the next digit takes `color-field-border-active` and the ring: the first box while the whole code is selected, because the next digit replaces it, and the last once all 6 are in. The other boxes keep their outline. The caret shows in that box while it's empty |
| Partly filled | The digits so far, one to a box, nothing checked yet. The outline that marks the next box moves on with each digit, at once |
| Busy, checking | Started by the sixth digit or by the button, it looks the same (decision 63). The boxes stay where they are and turn read-only (`color-field-background-read-only`, over `duration-hover`), and the button shows its spinner and busy wording as Button does, after 300 ms. The last box keeps the focus and the ring. Typing waits |
| Right code | All six boxes turn green where they stand, over `duration-hover`: `color-status-success-background-subtle`, outline `color-status-success-icon`, digits `color-status-success-text`. They stay so for `duration-code-right`, the button still busy. Then the next page |
| Wrong code | All six boxes turn red at once, and nothing moves: the `border-width-error` outline in `color-field-border-error`, the first box's too, which has the focus and the ring. The message in `color-text-error` with icon `error`. The whole code is selected, so typing replaces it. The filled boxes keep `color-status-danger-background-subtle` with digits in `color-status-danger-text` instead of the selected fill, because the blue of a selection next to a red outline reads as two messages (decision 60) |
| Code expired | Older than 10 minutes. Looks as Wrong code. SI-2 says it has expired; SU-2 and PW-2 don't tell it apart from a wrong code (Behaviour) |
| Code stopped working | 5 wrong tries on this code (R0-10 AC2). Boxes disabled: `color-field-background-disabled`, `color-field-border-disabled`, digits `color-text-disabled`. The disabled outline wins over the error one. The message says the code has stopped working, the card's main button becomes "Send a new code" and takes the focus, and the quiet line with the inline one hides, so there is one way on. A new code opens the boxes again at once, with no wait, unless asking for codes hits its own limit (Too many requests) |
| Too many requests | The server answers `429` with `Retry-After` (R0-10 AC4, R0-12 AC5), and the card says how long and the clock time, never a countdown (decision 42). When too many codes were asked for, it says so in the line under "Send a new code", as Code not sent, and only that button is disabled, pointing to the line: the boxes still work, because the last code may still be good. If checking codes is ever limited too (the flow spec's question 12), boxes and button are disabled as Code stopped working, the button points to the Banner, and the boxes open again at that time without a reload |
| Code not sent | "Send a new code" didn't go through, or was asked for too often. A danger Banner under the card's title and line says so (section 24, decision 87), whichever button sent it. The last code still works |
| Sign-in timed out | SI-2 only: the step between password and code ran out of time. Boxes disabled and the message says so. As after 5 wrong tries, the quiet line hides and the main button is the one way on: it becomes "Sign in again" and takes the focus |
| Check failed | The server didn't answer. The code stays, the message asks to try again, and the button works |
| Offline | The field still takes typing, and no code starts a check by itself. The button is disabled, and the message says you're offline and to enter the code once back. That message is the button's reason, so nothing repeats under the button (Button) |
| Loading | n/a. The field arrives with its page, and a code being checked is Busy, checking |
| Empty | The default state |
| No permission | n/a. Everyone signing in can enter their own code |
| Disabled | As Code stopped working, or Too many requests when checking is limited, with the message or the Banner saying why |
| Pressed, selected, read-only | n/a. A code is never shown back once sent |

**Behaviour.**

- Nothing in the field moves (decision 63). A digit is in its box the moment it's typed, and a pasted or filled code all at once. Checking, right and wrong change colour only.
- Nothing sits under the boxes until there is a message. A message opens as on any field: what is under it slides down, and the boxes and everything above them hold still.
- A check the sixth digit started is announced politely with the busy wording, because the focus is in the field and the button's new words aren't read out.
- With reduced motion it all looks the same, because nothing here moves: the green stays for `duration-code-right` too.
- Checking again after an error clears the error first, so the answer never lands on top of it. A press on the main button or on "Send a new code" leaves the focus in the field, so a phone's keyboard stays up and the card doesn't move.
- An answer that comes before the button's spinner has shown keeps it from showing.
- Backspace empties the last box. Arrow keys move between boxes. Anything but a digit is ignored.
- A pasted or autofilled code fills the boxes at once. The field takes the first group of 6 digits in what was pasted, with one space or hyphen allowed between the third and fourth, so "123 456", "123-456" and the whole subject line "482913 is your {product} sign-in code" all work (decision 46). If there is no such group, nothing is entered.
- The try limit is 5 (R0-10 AC2), so decision 35's first case holds: the code is checked as soon as the 6th digit arrives, typed, pasted or filled (decision 40). An automatic check of a wrong code counts as one try, the same as a press.
  - Only when the code box is the form's only field. A form with another field checks on the button or Enter.
  - The help tip, which is also the field's description, says beforehand what happens (WCAG 3.2.2), and the button stays for people who would rather press it.
- Too many wrong codes ends one way (decision 41): the code stops working after 5 wrong tries, and the way on is a new code, at once. Asking for codes too often gets a `429`, and a danger Banner gives the wait from `Retry-After`. Neither counts down.
- On SU-2 and PW-2, a wrong, expired or replaced code, a code for another purpose, and a code typed for an address that was sent none all get the same message, so the card never says whether an account exists (R0-10 AC3, AC5, decision 43). After 5 wrong tries the code stops working there too, whether or not one was sent. On SI-2 the person has given the right password, so wrong and expired can each say so.
- A new code replaces the old one: the boxes empty, the field keeps focus, and the status line says when the new code was sent and that only the newest works.
- After a wrong code, focus stays in the field with the code selected.
- The code is never stored, logged, sent to analytics or shown again (PRD 18.1 SEC-12, R0-10 AC8), and never goes in the page's address.
- When a card whose one task is a code opens, focus goes straight to the code field, not to the card's title (section 36). The title is still the page's level 1 heading and its document title.
- Autofill of emailed codes is patchy and not tested on devices yet: Safari can offer a code from Apple Mail, and Chrome can offer one from Gmail when the person has turned that on (flow spec section 11). The design works for typing and paste first, which is why the help tip says the code is at the start of the email's subject.
- Whenever a button is disabled, the field's message line, the line under the button or the card's Banner is its reason, and the button points to it.
- The caret blinks once a second, as the browser's own does, and stays still with reduced motion.

**Keyboard and screen reader.** One real input with a real `<label>`, so a screen reader hears one field and the code as one value, never six fields. Help and message are linked with `aria-describedby`, and an error sets `aria-invalid="true"`. Messages arrive in a polite live region, as Form field. When the boxes open again after Too many requests, "You can try again now." is announced politely. input-otp's invisible input is the element a phone measures, so its text must compute to 16 px or more on touch: check it in the build.

**Content limits.** Label 1 to 6 words. Help up to two lines. Messages up to two lines, never shortened. The code never wraps. The line under the card's title wraps, and an email address stays in one piece when it fits a line (section 36).

**Phone.** The row fills the column: on a 360 phone the boxes are about 47 square. The number keypad opens on a tap anywhere on the row. 16 px text, so iOS doesn't zoom. iOS and Android offer the code from the keyboard where they can.

**Example copy.** Every string, with its key, is in the flow spec, section 12. The wait follows decision 42.

| Part | Signing in (SI-2) | Signing up (SU-2) | Forgotten password (PW-2) |
|---|---|---|---|
| Card title | Check your email | Same | Same |
| Line under the title | We've sent a code to niamh.kelly@harbourgate.example to check it's you. | We've sent an email to niamh.kelly@harbourgate.example. Enter the code in it to finish signing up. | If niamh.kelly@harbourgate.example has an account, we've sent it a code. |
| Label | Code from the email | Same | Same |
| Help | It's at the start of the email's subject. We check it once all 6 are in. | Same | Same |
| Quiet line | Didn't get it? Check your spam folder. Send a new code | Same | Same |
| Wrong | That code didn't work. Use the code in the newest email. | That code didn't work. Use the newest code, or send a new one. | As SU-2 |
| Expired | That code has expired. Send a new code. | As Wrong | As Wrong |
| Stopped working | That code stopped working after 5 wrong tries. The button under it says "Send a new code" and has the focus | Same | Same |
| Too many codes asked for | Under "Send a new code": You've asked for several codes. Ask again in 12 minutes, at 09:17. | Same | Same |
| Code not sent | Under "Send a new code": That didn't go through. Check your connection, then try again. | Same | Same |
| Timed out | This sign-in timed out. Button: "Sign in again" | n/a | n/a |
| Check failed | We couldn't check the code. Try again. | Same | Same |
| Offline | You're offline. Once you're back, enter the code again. | Same | Same |
| Button | Sign in. Busy: "Checking code…" | Finish signing up. Busy the same | Continue. Busy the same |
| New code sent | New code sent at 09:14. Only the newest code works. | Same | Same |

**Builds on.** input-otp, inside Base UI Field and our Form field. Each of its six slots is drawn as a box with Text field's outline, and the slot input-otp marks active takes the focus styles. Its invisible input lies over the whole row. Our paste rule runs in input-otp's paste handling. We add the boxes, the grouping and every state. Never six separate inputs: they break paste, autofill and the screen reader's single field.

**API.** `<OneTimeCode autoCheck value defaultValue onValueChange(value) onComplete(code) disabled readOnly invalid busy>`, inside Field. It wraps input-otp and maps its `onChange` and `maxLength`, which is always 6. `onComplete` fires only when `autoCheck` is on, which the form sets when the code box is its only field. With one kind of code left, there is no `kind` prop: the card passes its own messages, as it does for every field.

## 40. Error state

**Purpose and release.** Says that content didn't load and gives the way back. Release 0, PRD 22: the error state every screen needs, and the rule that errors never reveal internals.

**When to use it.** When a page, or a region of one, didn't load. A list, table or panel that failed uses Empty state's failed variant, which follows the copy here. A refused form value shows on its field. Being offline is the Offline strip, and a page never opened on this device also shows this component's offline variant.

**Anatomy.** Icon, title, one or two sentences, one action, and an optional reference line with a copy button.

**Variants.**

| Variant | Where | Icon |
|---|---|---|
| In place | A list, table, grid, panel or card whose content didn't load. This is Empty state's Failed variant: it is drawn once, there, and follows the copy rules here | icon `error` in `color-status-danger-icon` |
| Whole page | The page's main content didn't load. The app shell, page header and filters stay | icon `error` in `color-status-danger-icon` |
| With reference | Either of the above, after a second failure, or at once when the server reports a fault on its side. Adds the reference and "Copy reference" | As its base |
| Offline, not loaded yet | A page never opened on this device, while offline | icon `wifi_off` in `color-icon-default` |
| Before sign-in | The app can't load the session or the person's places, so it shows in the signed-out frame of the app shell, without the day panel (`plain`): the person may already be signed in | icon `error` in `color-status-danger-icon` |

Not this component: an action that failed, such as a save or a publish, which is Toast, Banner danger, Dialog failed or Field check "Check failed". A record that is missing or not the person's to see, which is Not found. A place the role can't open, which is No permission.

**Sizes.** Whole page: centred in the content area at the Empty state width, `space-gap-region` below the page header. Icon `size-icon-display`. Title `type-heading-lg-medium`, as a level 2 heading under the page header's title, which stays. It is the level 1 heading only when the page title would have come from the data that didn't load, such as a record's name, so the header has none. Text `type-body-md-regular` in `color-text-secondary`. `space-gap-related` from icon to title, `space-gap-close` from title to text, `space-gap-section` before the action. Action: "Try again" with icon `refresh`, a primary button when the page header has none and a secondary button when it already has one, so the view keeps one primary (App shell). Reference line `type-caption-md-regular` in `color-text-secondary`, tabular, with a small secondary button "Copy reference" with icon `content_copy` `space-gap-close` after it. In place: as Empty state.

**States.**

| State | What changes |
|---|---|
| Default | As above |
| Trying again | The button is busy: "Trying again". The area has `aria-busy="true"` |
| Failed again | It stays, gains the reference line, and "Still didn't load" is announced |
| Loaded | The content replaces it with no animation. If focus was on the button, it moves to the page title, or to the heading of the part that loaded |
| Copied | The copy button keeps its width, its icon becomes a check, and it reads "Copied" for 2 seconds. "Reference copied" is announced |
| Hover, focus, pressed, disabled | On its buttons, as Button |
| Loading | n/a. It appears only after loading has failed. Skeleton comes before it |
| Empty | n/a. Nothing loaded isn't the same as nothing there, which is Empty state |
| Error | This component |
| Offline | The offline variant. Pressed while still offline, "Try again" turns busy, then the text adds "Still offline". It tries again by itself when the connection returns |
| No permission | n/a. A refusal because of the role shows No permission, never this |
| Selected, read-only | n/a. It holds no value |

**Behaviour.**

- It shows only after the data layer's own retries have failed, so a short drop never shows it.
- Only the part that failed changes. Navigation, page header, toolbar and filters stay, so the person keeps their place.
- "Try again" repeats only the request that failed, and keeps the filters and scroll position.
- The copy says what didn't load and what to do. Never a status code, an address, a stack trace, an internal ID or a library's message (PRD 22).
- The reference is the error tracking ID from epic 0.8, shown as sent. It names the failure, not a record, so it is safe to show and to pass to support.
- The server's answer alone decides: a not-found answer shows Not found, and no answer at all shows this. The rule is the same for every record, and the app never checks whether a record exists to choose between them.

**Keyboard and screen reader.** Whole page: focus goes to the page title when the page opens, as on every page. When the header has a title, that is the level 1 heading and this title is level 2, read straight after it. When the header has none, this title is level 1 and takes focus. In place: as Empty state. When it appears after the page has loaded, its title and first sentence are announced politely. The icon is hidden from screen readers. "Try again" and "Copy reference" are buttons.

**Content limits.** Title up to 6 words, saying what didn't load. Text up to two sentences: what happened and what to do. The reference is never shortened or wrapped.

**Phone.** Same layout, with the action full width and the copy button under the reference line.

**Example copy.**

| Variant | Title | Text | Action |
|---|---|---|---|
| Whole page | This page didn't load | Try again. If it keeps happening, check your connection or wait a few minutes. | Try again |
| With reference | This page didn't load | Try again in a few minutes. If it keeps happening, quote the reference below when you ask for help. Reference line: "Reference E-7KQ2M9" | Try again, Copy reference |
| In place | The list didn't load | Check your connection, then try again. | Try again |
| Offline, not loaded yet | Can't open this page offline | It hasn't been opened on this device yet. It loads once you're back online. | Try again |
| Before sign-in | Your account didn't load | Check your connection, then try again. | Try again |

**Builds on.** Empty state's layout and markup, with the page size added, and Button. No library part needed.

**API.** `<ErrorState layout="inPlace | page | signedOut" variant="default | offline" reference onRetry() busy>`, built from Empty state's parts. `reference` adds the line and a `<CopyButton value>` that owns its own "Copied" state.

## 41. No permission

**Purpose and release.** Tells a signed-in person that their role can't open a part of the product, and gives a way on. Release 0, PRD 3 (the permission matrix) and PRD 22, ACC-06, and SEC-02 for actions on a person's own record.

**When to use it.** When the person's role can't open a part of the product, such as Settings. An address that holds a record or [site] they can't see is Not found, so it never says whether it exists. An action the role never has isn't shown (Left out). One they can take for others but not on their own record is disabled with its reason (Own record).

**Anatomy.** Page: icon `lock_person`, title, who can open it, who is signed in, one main action and one quiet action. Inline: the control or setting stays, in its read-only or disabled state, with the reason beside it.

**Variants.**

| Variant | When | Looks |
|---|---|---|
| Page | A part of the product the role can't open whose address holds no record and no [site], such as Settings or the audit log | Full page in the app shell's content area |
| Left out | A place or action the role never has | Not shown, as Navigation item already says. Menus, toolbars and buttons follow the same rule |
| Locked setting | A value the person may see but not change, because of their role or a company rule | The control read-only or disabled, with icon `lock` and the reason under it |
| Own record | An action the person can take for others but not on their own record (SEC-02, Release 1) | The action stays in place, disabled with the reason, as Menu's item that can't be chosen or Button's disabled state |

Only the page is a component (see API). Left out, Locked setting and Own record are uses of other components' states, read-only or disabled with a reason, so they have no props of their own.

**The rule that keeps companies and sites secret.** An address that holds a record or a [site] the person can't see always shows Not found (section 42), never this page, whether the record exists or not. This page only names parts of the product that every company has, so it says nothing about any company's data.

**Sizes.** Page: the Error state page layout, with icon `lock_person` at `size-icon-display` in `color-icon-default`. Title `type-heading-lg-medium`. Text `type-body-md-regular` in `color-text-secondary`. Signed-in line `type-caption-md-regular` in `color-text-secondary`, `space-gap-related` above it. A primary button and a quiet button, `space-gap-close` apart, `space-gap-group` above them. Locked setting: the reason sits under the field, where Form field's messages go, `type-caption-md-regular` in `color-text-secondary`, after icon `lock` at `size-icon-small` in `color-icon-default` and `space-gap-tight`.

**States.**

| State | What changes |
|---|---|
| Default | As above |
| Hover, focus, pressed | On its buttons, as Button |
| Loading | n/a. The server decides before the page draws, and until then the page shows its own skeleton |
| Empty | n/a. A list the person can see but not add to uses Empty state's "Can't add" variant |
| Error | If the permission check itself fails, Error state shows. Never this page, and never the content |
| Offline | The page still shows, because the person's permissions come with the session. Its main button opens pages already loaded |
| No permission | This component |
| Role changed while open | The next request shows this page in place of the content, and nothing of the old content stays on screen |
| Locked setting | Read-only controls keep their normal border (decision 29) and take focus, so the reason is read. Disabled ones use `aria-disabled="true"` and stay focusable |
| Selected | n/a. It holds no choice |

**Behaviour.**

- The server decides (PRD 18.1 NFR-SEC-02). The app shows the answer and never loads or draws the refused content first.
- The page header shows no title and no trail. This page's title is the level 1 heading.
- There is no "request access" button, because asking for access isn't a feature. The page says who can open it, and the main button goes to the person's first navigation item, so it is never a dead end. The navigation stays too.
- "Sign in as someone else" signs out, opens the sign-in page, and comes back to this address.
- It names roles, never people: no names or contact details of owners or admins.
- A locked setting shows its value, so the person knows what is set, and says who can change it.

**Keyboard and screen reader.** The page's title is its level 1 heading and takes focus when the page opens. The icon is hidden from screen readers. Inline, the reason is linked to its control with `aria-describedby`.

**Content limits.** Title one line. Role names are the fixed ones, owner and admin, never a renameable label (decision 33). The company name wraps and is never shortened. The button wraps with a 30-letter label, as Button. Draw it with [Schedule] as "Spa" and as "Night residential care workers".

**Phone.** Same layout. Buttons are full width and stacked, the main one last, nearest the thumb, as Button says.

**Example copy.**

| Variant | Title or control | Text | Actions |
|---|---|---|---|
| Page | You don't have access to this page | Only owners and admins can open it. If you need it, ask an owner or admin at Harbour Guard Security. Signed-in line: "Signed in as Aoife Byrne" | Go to [Schedule], Sign in as someone else |
| Locked setting | Second step by email, a switch that is on | Required for owners and admins. | None |
| Own record, Release 1 | Approve, disabled | You can't approve your own request. Another [manager] or an admin will. | None |

**Builds on.** The Error state page layout, Button, and the disabled and read-only states of Switch, Text field, Menu and Button. No library part needed.

**API.** `<NoPermission requiredRoles signedInAs primaryHref primaryLabel onSignInAsSomeoneElse()>`. Only the page is a component.

## 42. Not found

**Purpose and release.** Says that a page or record isn't available, without saying whether it exists. Release 0, PRD 3 (a manager scoped to Site A who opens a Site B link gets a not-found page, sees no Site B data, and the attempt is logged), PRD 18.1 NFR-SEC-01, PRD 22.

**When to use it.** When a page or record isn't available, whether it doesn't exist or the person may not see it, so the page never says which. A role that can't open a whole part of the product gets No permission.

**Anatomy.** Icon `link_off`, title, one or two sentences, one action. An extra line for people who belong to more than one company.

**Variants.**

| Variant | When | Looks |
|---|---|---|
| Page | Any address the app doesn't know, or one that holds a record or [site] that is missing, deleted, or outside the person's access | Full page in the app shell's content area |
| Inside a panel | A record opened in a side panel, or a phone sheet, that isn't available | As Empty state inside a small panel: no icon, aligned left |
| With company line | People who belong to more than one company (ACC-08), on every Not found page, whatever the address (decision 31) | One more line under the text |

An address opened before sign-in goes to sign-in first, then here if it still isn't available, so this page never shows to someone who isn't signed in.

**The same every time.** Missing and forbidden look the same in every detail: title, text, icon, action, page header, document title, and the server's answer, which is the same not-found answer for both. Nothing on the page repeats the address, a code, a record's name or a person's name. The server logs the attempt (PRD 3).

**Sizes.** Page: the Error state page layout, with icon `link_off` at `size-icon-display` in `color-icon-default`. Title `type-heading-lg-medium`. Text `type-body-md-regular` in `color-text-secondary`. Company line `type-caption-md-regular` in `color-text-secondary`, `space-gap-related` above it. One primary button, `space-gap-group` above it. Inside a panel: as Empty state in a small panel, title `type-heading-sm-medium`.

**States.**

| State | What changes |
|---|---|
| Default | As above |
| Hover, focus, pressed | On its button, as Button |
| Loading | The page shows its own skeleton while the server answers, as it would for any record |
| Empty | n/a. It is not a list |
| Error | If the server can't answer at all, Error state shows. That says nothing about the record either way |
| Offline | A record never opened on this device shows Error state, offline, whether or not it exists. A record already on the device opens from its copy as usual |
| No permission | For records this page is the answer: see "The same every time". No permission is only for parts of the product with no record in the address |
| Selected, disabled, read-only | n/a. It holds no value |

**Behaviour.**

- The page header shows no title and no trail, because both would come from the record.
- The main button goes to the list the address belongs to, such as [Sites], if the person can open it, or else to their first navigation item. It depends only on the address and the role, never on the record.
- The navigation item for that part of the product stays current.
- The document title is "Page not available" and the company name.
- In a panel, "Close" closes it and returns focus to where it was opened from.

**Keyboard and screen reader.** The title is the page's level 1 heading and takes focus when the page opens. In a panel it is the panel's heading and takes focus as Side panel says. The icon is hidden from screen readers.

**Content limits.** Title wraps to two lines, as a 30-letter [shift] label can make the panel's title long. Text up to two sentences. The button wraps with a 30-letter label, as Button. Never shows the address or any part of it. Draw it with [Sites] as "Spa" and as "Night residential care workers".

**Phone.** Same layout, with the button full width. Inside a panel it is the phone sheet's content.

**Example copy.**

| Variant | Title | Text | Action |
|---|---|---|---|
| Page | This page isn't available | It may have been deleted, the link may be wrong, or it may be outside your access. Check the link with whoever sent it. | Go to [Sites] |
| With company line | As Page | As Page, then: "If this link is from another company you work for, switch to it from the top of the navigation, then open the link again." | As Page |
| Inside a panel | This [shift] isn't available | It may have been deleted, or it may be outside your access. | Close |

**Builds on.** The Error state page layout, and Empty state inside a panel. No library part needed.

**API.** `<NotFound layout="page | panel" backHref backLabel showCompanyLine onClose()>`. By design it takes nothing from the record.

## 43. Offline strip

**Purpose and release.** Says, across the top of every page, that the connection is gone and how old the page on screen is. Release 0, PRD 22 (the offline state every screen needs). Release 1 uses it most, for workers on a phone's browser (epic 1.10).

**When to use it.** Whenever the connection is gone, across the top of every page. It is the only offline message on a page (decision 30). Inside a dialog or phone sheet, where the scrim hides it, the Banner's Offline variant says it.

**Anatomy.** Full-width strip: icon, one sentence, one small button.

**Variants.**

| Variant | When | Icon and sentence |
|---|---|---|
| Offline | The device has no connection | icon `wifi_off`, "You're offline." and the age of the page |
| Can't connect | The device is online but the server doesn't answer | icon `wifi_off`, "Can't connect." and the age of the page |
| Back online | The connection has returned | icon `check_circle`, "You're back online." |
| Waiting to send | Release 3, for clock events kept on the device (ATT-05) | Not designed here |

**Sizes.** Full width of the window, above the navigation and the page header. One row, at least `size-control-small` high, with 4 px above and below it. Sides `space-inset-banner`. Icon `size-icon-default`, `space-gap-close` to the text. Text `type-body-md-medium`. The button is a small secondary button, `space-gap-related` after the text. Icon, text and button sit together in the middle of the strip. When they don't fit on one line they line up at the start, the text wraps and the button stays at the end.

**States.**

| State | What changes |
|---|---|
| Offline, page from the device's copy | `color-status-neutral-background`, icon `wifi_off` in `color-status-neutral-icon`, text `color-status-neutral-text`. Button "Try again" |
| Offline, nothing on the device | The text is just "You're offline." and the page shows Error state, offline |
| Checking | The button is busy: "Checking". If still offline, the text stays and "Still offline" is announced |
| Back online | `color-status-success-background`, icon `check_circle` in `color-status-success-icon`, text `color-status-success-text`. No button. The page refreshes itself, as its own refreshing state, with the thin progress line (Skeleton). The strip closes after `duration-toast-visible` |
| Closed | Gone. Content moves up at once |
| Button hover, focus, pressed, busy | As Button, secondary. On this fill its outline at rest is `color-button-secondary-border-hover`, because the resting hairline disappears on neutral 100 |
| Loading | n/a. Each page shows its own loading |
| Empty | n/a. It shows only when there is something to say |
| Error | It is the error for the connection itself. A single request that fails shows where it failed: Toast, Banner, Field check or Error state |
| Offline | This component |
| No permission | n/a. The connection is the same for every role |
| Selected, disabled, read-only | n/a. Its button holds the interactive states |

**Behaviour.**

- It appears after 2 seconds without a connection, so a short drop doesn't flash it, and it leaves only when the connection is back.
- It sits in the page, not over it, and pushes everything down, except the form on a signed-out card, which stays where it is (App shell, decision 65). It sticks to the top of the window at `z-page-header`, so it stays in view while the page scrolls. The navigation and the page header stick just below it, and the page's scroll padding at the top adds its height, so nothing that takes focus hides under it (WCAG 2.4.11). Its space appears at once, because height never animates. Its content fades in over `duration-hover` with `ease-enter`. The change to Back online is a colour change over `duration-hover`.
- While it shows, the page is read-only. Buttons that would change data stay visible, disabled with the reason "You're offline", and stay focusable.
- The age is the time the page on screen last loaded, in the person's time format. A copy from another day adds the date: "Mon 14 Dec at 18:40".
- "Try again" checks the connection at once. The app also checks by itself, so the button is never the only way back.
- Side panels sit below it, so it stays in view. A dialog's scrim and a phone sheet's scrim cover it, so they carry their own message.
- Pages don't repeat it. The Banner's Offline variant shows only where a scrim hides the strip, inside a dialog or a phone sheet (decision 30).

**Keyboard and screen reader.** `role="status"`, so its sentence is read once when it appears and once when the connection returns. Focus never moves to it. Its button comes straight after the skip link. The icon is hidden from screen readers.

**Content limits.** One sentence, up to 70 characters. It wraps to two lines on a phone. The time and date never wrap.

**Phone.** Full width above the page header, with the text wrapping and the button at the end. Touch makes the button, and so the row, 44 high.

**Example copy.**

| State | Text | Button |
|---|---|---|
| Offline | You're offline. Showing this page as it was at 09:12. | Try again |
| Offline, older copy | You're offline. Showing this page as it was on Mon 14 Dec at 18:40. | Try again |
| Can't connect | Can't connect. Showing this page as it was at 09:12. | Try again |
| Nothing on the device | You're offline. | Try again |
| Back online | You're back online. | None |
| Disabled reason on a page | You're offline | n/a |

**Builds on.** Our own markup and Button. The connection state comes from the browser's online and offline events and from requests that fail. No library part needed.

**API.** `<OfflineStrip />`, with no props in pages. AppShell mounts it once, and it reads `useConnection()`, which returns `state` (online, offline, cantConnect or backOnline), `savedAt`, `retry()` and `busy`.

## 44. Session row

**Purpose and release.** One device or browser where the person is signed in, with a way to sign it out from here. Release 1, epic 1.11: PRD 18.1 NFR-SEC-04, "users see their devices and can sign them out". R0-12 lists the session list and "sign out other devices" as out of scope for Release 0. A device signed out here is signed out within 1 minute, the time SEC-03 in the feature list sets for removed access.

**When to use it.** For one device or browser in the list of where the person is signed in, from Release 1. Other records in a list are List rows.

**Anatomy.** Device icon, title (browser and system), a "This device" badge on the session in use, a second line (approximate place, and when it was last used), and a "Sign out" button at the end. A message line appears under the second line if signing out fails. The rows sit in a list inside one card on Your account, the page the account menu opens (App shell), under the card's title and one line of help.

**Variants.**

| Variant | When | What differs |
|---|---|---|
| This device | The session this page is open in | Status badge, neutral, "This device", after the title. Always first. No button: Sign out in the account menu does that (App shell) |
| Another device | Every other session of this login, whichever company it was used in | A small secondary button, "Sign out", at the end |
| Signed out | Another device just signed out from here | Title and second line in `color-text-secondary`, the line reads "Signed out. That device goes back to the sign-in page within a minute.", no button. It leaves the list the next time the list loads |

Not designed here: phone app sessions, which arrive with the apps in Release 5 and fit this row with icon `mobile`. The designer's research also found products where admins see another person's devices. Neither the PRD nor the feature list asks for that, because SEC-03 ends a person's sessions when their access is removed, so it is on the Later line.

**Sizes.** As List row: at least `size-row-list` (56, 44, 64) high and 10 px above and below. The list sits inside the card's inset, so the icons line up with the card's title and the rows add no side inset of their own. Device icon `size-icon-default` in `color-icon-default`, centred on the title's line, `space-gap-close` before the text. Title `type-body-md-medium`, badge `space-gap-close` after it. Second line `type-caption-md-regular` in `color-text-secondary`, or `type-body-sm-regular` on touch, as List row. Button `size-control-small`, centred on the row's height, at least `space-gap-group` after the text. Lines between rows `border-width-hairline` in `color-border-divider`, starting at the title. The card: `color-surface-raised`, `radius-card`, `shadow-raised`, inset `space-inset-card`, up to `size-layout-form-max` wide. Its title in `type-heading-sm-medium`, then its help in `type-body-md-regular` and `color-text-secondary`, then `space-gap-related` to the list.

**States.**

| State | What changes |
|---|---|
| Default | As above. The row itself isn't a target and has no hover fill |
| Hover, focus, pressed | On the button, as Button |
| Signing out | The button is busy, "Signing out", and keeps its width |
| Signed out | The Signed out variant, and "Safari on iPhone is signed out" is announced politely |
| Already ended | The server finds the session has already ended, timed out or signed out somewhere else. Shown as Signed out: there is nothing to fix |
| Sign-out failed | A third line: icon `error` at `size-icon-small` in `color-status-danger-icon`, `space-gap-tight`, "That device wasn't signed out. Try again." in `color-text-error`. The button works again |
| Loading | The card's title and help show at once. After 300 ms, three skeleton rows: a 20 px block, two text lines and a small button shape, as Skeleton |
| Error, the list didn't load | Empty state, Failed, inside the card under its title and help |
| Offline | The rows show as last loaded. Every "Sign out" is disabled, and one line under the list gives the reason, "You're offline" (Button). If the list was never loaded on this device: Empty state, Failed, with the offline copy of Error state |
| Empty | n/a. The list always holds this device |
| No permission | n/a. Each person sees only their own sessions |
| Not found | n/a. A session that has gone shows as Already ended |
| This device's session ends | n/a in the row. The whole page goes to sign-in (App shell, Signed out by the system) |
| Selected, read-only | n/a. The button holds the interactive states |

**Behaviour.**

- This device first, then the others by when they were last used, newest first. Every active session of this login shows, in whichever company it was used, because a session belongs to the login, not to a company (PRD 3 and 4).
- The title is the browser's and the system's names, worked out on the server from what the browser reports, with no version numbers. icon `computer` marks a computer, and icon `mobile` a phone or tablet. An iPad usually reports itself as a Mac and shows as one. A browser that can't be named reads "Unknown browser", and a device that can't be told apart gets icon `devices`.
- The place is the nearest city and the country, worked out on the server from the connection when the session signs in and each time it refreshes, with "Near" in front because it is approximate. Never the IP address and never coordinates (PRD 18.1 SEC-12). With no place, the second line gives only the time. The lookup is a new dependency and new personal data. It was agreed on 18 December 2026 with these limits: city and country only; looked up on our own servers, at sign-in and at each refresh, from a lookup database that runs inside our own hosting, so no address goes to an outside service; kept with the session and deleted with it; named in the privacy notice; and the IP address itself never shown. It adds to the plan, so it also waits for both founders, on the proposed scope change of 14 December 2026. Until they agree, the row ships without a place, and it works without it.
- "Active now" when the session was used in the last 5 minutes. Otherwise "last active" with a time today, "yesterday at 18:40", or a date, "Mon 14 Dec". In the person's own time zone, time format and date format (PRD 18.7), because a session belongs to no site.
- "Sign out" asks nothing first. It ends that one session, deletes nothing, and the person can sign in there again.
- The row changes only once the server confirms, because a security action must show what really happened. The device finds out on its next request, within 1 minute, and opens the sign-in page with "You were signed out. Sign in again to carry on." (App shell, Signed out by the system).
- Each sign-out is written to the audit log, as every change is (PRD 22).
- The list loads when the page opens and doesn't update by itself. A device that signs in meanwhile shows on the next visit.
- The card's line of text gives the fix for a device the person doesn't know: sign it out, then change the password, which signs out every other device too (PRD 21 A17).

**Keyboard and screen reader.** The card's title is a level 2 heading. The rows are a list, and each row reads its title, "This device" where it applies, then the second line. The icon is hidden from screen readers. Each button's name says which device, "Sign out: Safari on iPhone, near Cork, Ireland", because several buttons would otherwise all read "Sign out". When a row turns to Signed out, focus moves to its title, which is made focusable for this, and the change is announced politely. Focus never jumps to the next row's button, so a second press can't sign out another device by mistake.

**Content limits.** The title wraps to two lines. The place wraps and is never shortened. The time never wraps. Draw it with "Samsung Internet on Android" and "Near Llanfairpwllgwyngyll, United Kingdom".

**Phone.** Touch sizes, as List row. The badge moves under the title, as Status badge does in a list row. The button stays at the end, 44 high, and the text wraps beside it.

**Example copy.**

| Part | Copy |
|---|---|
| Card title | Where you're signed in |
| Card help | If you don't recognise a device, sign it out, then change your password. |
| This device | "Chrome on Windows", badge "This device", "Near Dublin, Ireland, active now" |
| Another device | "Safari on iPhone", "Near Cork, Ireland, last active 09:12", button "Sign out" |
| Older | "Firefox on Mac", "Near London, United Kingdom, last active Mon 14 Dec" |
| No place, unknown browser | "Unknown browser on Linux", "Last active yesterday at 18:40" |
| Busy | Signing out |
| Signed out | Signed out. That device goes back to the sign-in page within a minute. |
| Failed | That device wasn't signed out. Try again. |
| List didn't load | "Your devices didn't load", "Check your connection, then try again.", "Try again" |
| Offline, under the list | You're offline |
| Button name for screen readers | Sign out: Safari on iPhone, near Cork, Ireland |

**Builds on.** List row's layout and markup, Status badge, Button, Skeleton and Empty state. The feedback stays in the row, because Toast arrives in Release 1. No library. The place lookup runs on the server and is engineering's choice, within the limits under Behaviour, once both founders agree.

**API.** `<SessionList>` holding `<SessionRow session state="idle | signingOut | signedOut | failed" onSignOut(id)>`, where `session` holds `id`, `browser`, `system`, `deviceType`, `place`, `lastActiveAt` and `current`.

## 45. Email message

**Purpose and release.** An email the product sends to one person, saying what happened or what to do, in a layout that every email client shows the same way. Release 0, epic 0.3, sent through the notification pipeline from epic 0.6: MSG-03, the sign-in code (PRD D34, R0-10 AC1, NOTIFICATIONS.md), and the account emails around it: the sign-up code, the password reset code, and one that says an address already has an account (R0-09, PRD 21 A17, PRD 18.1 NFR-SEC-05). Sign-up and reset sent links until 21 December 2026, when the designer chose codes (decision 62, PRD D34). Those three are MSG-61 to MSG-63 in NOTIFICATIONS.md, worded as here since 25 December 2026. Release 1 builds the rest on this layout (PRD 11, and NOT-03 in the feature list).

**When to use it.** For every email the product sends to one person, in a layout every email client shows the same way. What the app shows on screen uses Banner, Toast and the other components.

**Anatomy.**

```
Subject line, and the preview text the inbox shows after it
[ Page colour, full width                                   ]
[   Sender name, as text                                    ]
[   Card                                                    ]
[     Title                                                 ]
[     Text: one to three short paragraphs                   ]
[     The code, large, in the Code variant only             ]
[     Details: label and value pairs, when there are any    ]
[     Button: one at most                                   ]
[     Link line: the button's link, written out             ]
[     Safety line                                           ]
[   Footer: why this came, who sent it, replies             ]
Plain-text version of all of it
```

**Variants.**

| Variant | Use | Parts | Release |
|---|---|---|---|
| Code | A code to type in on the page the person already has open. Nothing to press | First line, the code, safety line. No title, button or link line, because the code is typed in, not pressed. MSG-03's safety line holds a link (NOTIFICATIONS.md, MSG-03) | Release 0: MSG-03, the sign-up code and the reset code |
| Action | One thing to do, through one link | Title, text, button, link line, safety line | Release 0: you already have an account, a proposal. Release 1: invites (epic 1.4) |
| Notice | Something that happened, with nothing to do unless it wasn't the person | Title, text, details, safety line. No button | None in Release 0: every candidate waits for an answer, under "Which emails" |
| Company | About a company's [schedule], [sites] or [workers] | The company's name in the header, details, and a list of changes | Release 1, epics 1.8 and 1.12. Not designed here. The layout keeps room for the name, the details and a list |

**Which emails.** Every email the sign-in work could send, with where it comes from. The flow they belong to is in [the sign-in flow spec](flows/r0-sign-in.md), section 7.

| Email | Variant | Source | Release | Status |
|---|---|---|---|---|
| Sign-in code, after a right password on a new device (MSG-03) | Code | NOTIFICATIONS.md MSG-03, R0-10 AC1, R0-11 AC1. Works 10 minutes, once | 0, epic 0.3 | Agreed, 29 December 2026. Below |
| Sign-up code | Code | R0-09 AC1, ACC-01, as a code under decision 62. Works 10 minutes, once | 0, epic 0.3 | Agreed, 25 December 2026. Below |
| Password reset code | Code | PRD 21 A17, R0-09 AC5, as a code under decision 62. Works 10 minutes, once. PRD 18.1 NFR-SEC-05: rate limited | 0, epic 0.3 | Agreed, 25 December 2026. Below |
| You already have an account | Action | R0-09 AC3, PRD 5.1: "An email already registered is offered sign-in" | 0, epic 0.3 | Agreed, 25 December 2026. Below |
| Your email address was changed, sent to the old address | Notice | PRD 21 A17, MSG-04 | Release 1, epic 1.1. Waits for both founders, on the proposed scope change of 14 December 2026 | Release 1 batch |
| An admin reset your sign-in | Notice | R0-11, Out of scope: an admin reset, built with people management in Release 1. Also the proposed scope change of 14 December 2026 | Release 1, once both founders agree | Not designed |
| Your password was changed, a new device signed in | Notice | Not in the PRD | None | On the Later line |
| Invites, schedule published or changed, licence reminders | Action, Company | SET-10, SCH-06, SET-09 | 1, epics 1.4, 1.8 and 1.12 | Out of this batch |

**Sizes.** Email clients need pixels, so the email build writes every size in px. It uses each token's touch value, because emails are read on phones as often as on computers.

| Part | Sizes |
|---|---|
| Column | Up to 600 px wide, centred. On a narrower screen, the full width less `space-inset-page` (16) at each side. `space-gap-section` above and below |
| Sender name | `type-body-lg-medium` in `color-text-primary`, starting at the card's text edge, `space-gap-group` above the card |
| Card | `color-surface-raised`, `radius-card`, a `border-width-hairline` outline in `color-border-divider`, inset `space-inset-dialog` (20). No shadow: most clients drop it, and the outline keeps the card's edge when a client recolours the email |
| Title | `type-heading-lg-medium` in `color-text-primary`, `space-gap-related` above the text |
| Text | `type-body-lg-regular` in `color-text-primary`. Paragraphs `space-gap-group` apart |
| Code | Code variant only. `type-display-md-medium` in `color-text-primary`, alone on its line, `space-gap-group` above and below. One unbroken group of 6 digits, as in the subject, so a double tap selects all of it |
| Details | Each label in `type-body-sm-regular` and `color-text-secondary`, with its value under it in `type-body-lg-medium`, `space-gap-related` between pairs. One column at every width |
| Button | `space-gap-section` above. Fill `color-button-primary-background-default`. Label `type-body-md-medium` at its touch size, 16/24, in `color-button-primary-text`. `size-control-default` (44) high, sides `space-inset-control` (16), corners `radius-control`. As wide as its label, and the card's full width below 600 px where the client allows it |
| Link line | `space-gap-group` below the button, in `type-body-sm-regular` (14/20) and `color-text-secondary`. The link itself in `color-link-default`, underlined, and allowed to break anywhere, so it never widens the column |
| Safety line | `space-gap-section` above, `type-body-sm-regular` in `color-text-secondary` |
| Footer | Outside the card, `space-gap-group` below it, `type-body-sm-regular` in `color-text-secondary`, starting at the card's text edge |

**How colours and type reach an email.**

- The email build reads the token files at build time and writes the hex value of each colour token it uses, with the same OKLCH to sRGB conversion the token build already uses for React Native. Nobody types hex, and the token files never hold it.
- The colour tokens it uses: `color-surface-page`, `color-surface-raised`, `color-border-divider`, `color-text-primary`, `color-text-secondary`, `color-link-default`, `color-button-primary-background-default` and `color-button-primary-text`. Every text pair among them is already measured (design-system.md, section 1).
- Type takes the sizes, line heights and weights of the type tokens above. The family is the reader's own system font, set in the email build as -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif. Not Geist: Gmail and Outlook ignore web fonts, and loading one would ask our server for it each time the email is opened.

**States.**

| State | What changes |
|---|---|
| Sent | As designed |
| Images blocked | Nothing. The email holds no images: no logo, no icons and no tracking pixel |
| Forced dark | Clients such as Gmail's phone apps and Outlook recolour it. It stays readable: all text is live text, the button is a solid block with a contrasting label, the card keeps its outline, and no meaning rests on colour alone. We send no dark version, because the product has none yet (design-system.md, Later list) |
| Narrow screen | Below 600 px the column fills the screen less 16 at each side, the button fills the card's width where the client allows it, and the link line wraps anywhere |
| Plain text | The plain-text version, which every email carries |
| Code expired, used or replaced | Never handled in the email. The code card says so (One-time code field) |
| Not delivered | The pipeline retries without sending twice (PRD 18.4 NFR-INT-02). The page that asked for it says what to do if nothing arrives. Admins see delivery states from Release 1 (NOT-07) |
| Hover, focus, pressed | The client draws these, if at all. We set none, because most clients strip them |
| Loading, empty | n/a. An email arrives whole, and is only sent when it has something to say |
| Error | n/a in the email. A failed send belongs to the pipeline, and a broken link to the page it opens |
| Offline | n/a. Once delivered it can be read offline. Its link needs a connection, which is the opened page's Offline state |
| No permission | n/a. It goes only to the account's own address, and the page it opens checks the link, not a session |

**Behaviour.**

- One email per request (PRD 11). Asking again sends a new one.
- Security: it never holds a password, a code that can be used again, or a link that signs anyone in. No account email carries a token: the one button there is, in "You already have an account", opens the plain sign-in page. Codes are never logged (PRD 18.1 SEC-12) and never go in a link.
- A code is good for the step it was sent for and refused for the other two (R0-10 AC3), so the subject and first line say which it is: sign-in, sign-up or password reset. The three share a layout, and only those words, the safety line and the footer change. The code is typed in on the page the person already has open.
- After a password reset every other session ends and every other device is forgotten (PRD 21 A17).
- Signing up with an address that already has an account sends "You already have an account" to that address, and the page shows the same "Check your email" card as any sign-up, so it never shows which addresses have accounts (R0-09 AC3).
- An address with no account gets no email. The page that asked says the same thing either way, so it never shows which addresses have accounts. From Release 1, an account that signs in only with Google or Microsoft gets the reset email as usual, and choosing one adds a password, so the person has a second way in. The email adds one line after its text: "You can also keep signing in with Google.", with "Microsoft" where that applies.
- Time: sign-in emails give a length of time, "expires in 10 minutes", never a clock time, because a login belongs to no site and so has no site time zone. Release 1 emails that name a [shift] give the site's time with its zone, as PRD 11 says.
- Links are full https addresses on the product's own domain. No link shorteners and no click-tracking redirects, so the address in the link line is where it really goes.
- Sender and header: the product's name, as text, read from one setting and never written into the templates. NOTIFICATIONS.md Email layout rule 1 sends account messages from "{product}". Its rule 3 puts the company's name in the header, but an account message belongs to no company, so the header here is the product's name. The From address is on the product's own domain. Replies go nowhere for now, and the footer says "Replies to this address aren't read." until there is a support inbox, when replies go there instead. Company emails in Release 1 put the company's name in the header, and their From line is decided with that batch.
- The subject says what the email is for. Subjects never name absence reasons, time-off types or pay (PRD 21 A21).
- The preview text is set for each email, so the client doesn't fill the inbox line with the footer.
- Build: layout tables with styles written inline, and one small style block only for narrow screens. The button is a table cell with a solid fill holding a padded link, so it shows in Outlook for Windows, which draws its corners square. `lang="en-GB"`, or the recipient's language once there are others, a document title that matches the subject, and a colour-scheme meta tag set to light. Strings live in resource files (PRD 18.7), and Release 1 emails use the company's labels (PRD 4).
- The plain-text version has the same words in the same order, with one change: the button and the link line become one sentence that says "this link" where the email says "the button below", followed by the link on a line of its own. No markup, and no labels such as "Button:".

**Keyboard and screen reader.** The title is a level 1 heading, layout tables carry `role="presentation"`, and the reading order is the order on screen. The button's label says where it goes, and the link line repeats the same link. Nothing relies on colour alone. The plain-text version serves readers and clients that prefer it.

**Content limits.** Subject up to 50 characters, so a phone shows all of it. Preview text up to 90. Title up to 40 characters: one line at 600 px, two on a phone. Text up to three short paragraphs. One button, 1 to 4 words, starting with a verb. An email address of any length can break after its "@" or after a hyphen: the HTML version writes a `<wbr>` after the "@", and `overflow-wrap: anywhere` breaks inside a part only when that part is still too wide. Outlook for Windows ignores `<wbr>`, so there the address breaks anywhere. Never a zero-width space, which would come along when the address is copied. The plain-text version has neither. In Release 1 a 30-letter label wraps.

**Phone.** One column at every width, so nothing moves except the button, which fills the card's width below 600 px where the client allows it. 16 px text and a 44 px button.

**Example copy.** The sender name comes from the setting above. Each string has a key for the resource files (PRD 18.7). All four emails are in NOTIFICATIONS.md: the sign-up code, the reset code and "You already have an account" were agreed on 25 December 2026 and are MSG-61 to MSG-63 there, and MSG-03 was agreed on 29 December 2026. Nothing here uses a renameable term.

Shared by every account email:

| Key | Copy |
|---|---|
| `email.common.linkLine` | If the button doesn't work, copy this link into your browser: |
| `email.common.noReply` | Replies to this address aren't read. |

MSG-03, the sign-in code (Code):

| Part | Key | Copy |
|---|---|---|
| Subject | `email.msg03.subject` | {code} is your {product} sign-in code. From NOTIFICATIONS.md |
| Preview text | `email.msg03.preview` | It expires in 10 minutes. Never share it. The first line's own words, so the inbox line doesn't repeat the code |
| First line | `email.msg03.firstLine` | {code} is your {product} sign-in code. It expires in 10 minutes. Never share it. From NOTIFICATIONS.md |
| The code | | 482913 |
| Safety line | `email.msg03.safety` | Didn't just enter your password? Someone else may know it. Reset your password now. "Reset your password" (`email.msg03.safetyLink`) links to the page that asks for a reset code, with no token in it |
| Footer | `email.msg03.footer` | You got this email because someone asked to sign in to {product} with this address. You can't turn these emails off, because they keep your account safe. Then `email.common.noReply` |

Plain-text version:

```
482913 is your {product} sign-in code. It expires in 10 minutes. Never share it.

482913

Didn't just enter your password? Someone else may know it. Reset your password now:
https://app.example/password/forgot

You got this email because someone asked to sign in to {product} with this address. You can't turn these emails off, because they keep your account safe. Replies to this address aren't read.
```

The sign-up code (Code):

| Part | Key | Copy |
|---|---|---|
| Subject | `email.signUpCode.subject` | {code} is your {product} sign-up code |
| Preview text | `email.signUpCode.preview` | It expires in 10 minutes. Never share it. |
| First line | `email.signUpCode.firstLine` | {code} is your {product} sign-up code. It expires in 10 minutes. Never share it. |
| The code | | 482913 |
| Safety line | `email.signUpCode.safety` | Didn't create an account? You can ignore this email. Nothing happens unless the code is used. |
| Footer | `email.signUpCode.footer` | You got this email because someone created an account on {product} with this address. Then `email.common.noReply` |

The password reset code (Code):

| Part | Key | Copy |
|---|---|---|
| Subject | `email.resetCode.subject` | {code} is your {product} password reset code |
| Preview text | `email.resetCode.preview` | It expires in 10 minutes. Never share it. |
| First line | `email.resetCode.firstLine` | {code} is your {product} password reset code. It expires in 10 minutes. Never share it. |
| The code | | 482913 |
| Safety line | `email.resetCode.safety` | Didn't ask for this? You can ignore this email, and your password won't change. |
| Line for an account with only Google or Microsoft, from Release 1 | `email.resetCode.providerLine` | You can also keep signing in with Google. The same with "Microsoft". It sits after the code, and only in that case |
| Footer | `email.resetCode.footer` | You got this email because someone asked to reset the password for this account on the sign-in page. Then `email.common.noReply` |

Their plain-text versions follow MSG-03's, with their own words and no link.

You already have an account (Action):

| Part | Key | Copy |
|---|---|---|
| Subject | `email.registered.subject` | You already have an account on {product} |
| Preview text | `email.registered.preview` | Someone tried to make a new account with this address. |
| Title | `email.registered.title` | You already have an account |
| Text | `email.registered.text` | Someone tried to create an account on {product} with niamh.kelly@harbourgate.example. This address already has one, so nothing new was made. Then, as a second paragraph: If it was you, sign in with the button below. |
| Button | `email.registered.button` | Sign in |
| Link line | `email.common.linkLine` | Then the sign-in page's link, written out |
| Safety line | `email.registered.safety` | Wasn't you? You can ignore this email. Your account hasn't changed. |
| Footer | `email.registered.footer` | You got this email because someone tried to create an account on {product} with this address. Then `email.common.noReply` |

Its plain-text version has the same words in the same order, with the button and the link line as one sentence and the link on its own line:

```
You already have an account

Someone tried to create an account on {product} with niamh.kelly@harbourgate.example. This address already has one, so nothing new was made.

If it was you, sign in with this link:
https://app.example/sign-in

Wasn't you? You can ignore this email. Your account hasn't changed.

You got this email because someone tried to create an account on {product} with this address. Replies to this address aren't read.
```

The pages around these emails are the code cards in the flow spec (SI-2, SU-2 and PW-2), with their keys in its section 12.

**Builds on.** Nothing in the web app. The product's email service renders and sends it through the notification pipeline (epic 0.6). That service must take layout tables with inline styles, send a plain-text part with every email, and send with open and click tracking off. Its template build reads the token files. No front-end library.

## Later

Out of scope here, in Release 1 batches: the rest of the components the designer's research lists, such as the phone tab bar, company switcher, site switcher, period navigator, filter bar, date picker, bulk bar, publish summary, change row and shift editor, and the Release 1 emails on the Email message layout: invites (epic 1.4), schedule published or changed (1.8) and licence reminders (1.12). The sign-up code is Release 0, under R0-09 AC1, as a proposal in section 45. "Sign out of all other devices" is Release 1, epic 1.11, with the session list (section 44), because R0-12's Out of scope places it there. With sections 44 and 45, every component the designer's research marks for Release 0 has a spec here.

Not in the PRD or the feature list, so not designed. Each needs both founders and a short written record before it is built: a typed-name confirmation for a delete that can't be undone and reaches many records, seen in Vercel's Geist on 19 December 2026; emails when a password is changed and when a new device signs in; admins seeing and ending another person's sessions; dark versions of the Google and Microsoft buttons, which wait for dark mode.
