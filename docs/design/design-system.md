# Design system: foundations

Version 0.2, 19 December 2026: the crisp look, after a study of Vercel's Geist (decisions 47 to 55). Updated 20 December 2026 with the sign-in pages: the six-box code field, the signed-out frame with its day panel, the links on the sign-in cards, avatar initials drawn by CSS and lighter code cards with an inline button (decisions 56 to 59). Updated 21 December 2026: the code field answers and cards move (decision 60), calmer signed-out pages (decision 61), one way to sign in (decision 62), a code field that holds still (decisions 63 and 64), what was kept from a second push (decisions 65 to 67), and three answers after it: a day that starts a few hours ago, bigger hints on a computer, and "Check again" on "Your account is ready" (decisions 68 to 70, the last waiting for both founders). Then the bigger hints went to every form (decision 71). Version 0.1 was 14 December 2026. Epic 0.5, Release 0.

| File | What it holds |
|---|---|
| [overview.md](overview.md) | The idea, the principles, voice and copy, the cover |
| This file | How tokens work, one section per foundation, decisions |
| [components.md](components.md) | 45 core components, ready to build |
| [tokens/primitives.json](tokens/primitives.json), [alias.json](tokens/alias.json), [semantic.json](tokens/semantic.json) | The source of truth for every value. If a table here disagrees with a token file, the token file wins |

IDs such as SCH-02 are feature IDs from the feature list. PRD requirements are written with their section, such as "PRD 18.6 NFR-A11Y-02". Since the PRD's decision D30 their IDs start with NFR-, so they no longer clash with feature IDs. SEC-10 to 14 and OPS-01 to 04 in PRD 18 haven't been renamed in the PRD yet, so they keep their old names here too.

## Direction

**Crisp, with thin day lines.** White cards with small, even corners sit on a near-white page, edged by a one-pixel hairline with almost no shadow. Greys carry only a trace of blue, and the main text is near-black. Published shifts are pale blue blocks with no outline, and drafts are white with a thin slate outline. One-pixel lines run between people and not between days, because the shifts already stand in columns (decision 94). In style terms it is crisp, light-surface minimalism with the ruled rows of a printed timetable: edges come from hairlines, not from shadows. It is not glass, not neumorphism and not flat grey enterprise. The look moved from soft to crisp on 19 December 2026, after a study of how Vercel's Geist system is built (decision 47). Its principles were taken, never its layouts or wording. Cobalt is the only bright colour, and it marks what is published, what is selected, what to do next and, in the schedule header, today's date (decision 37).

## How tokens work

### Three tiers

| Tier | Job | Example | Who uses it |
|---|---|---|---|
| Primitives | Raw values with no meaning | `color-blue-600`, `space-8` | Alias and semantic tokens |
| Alias, colour only | Gives a scale a role | `color-primary-600` points to `color-blue-600` | Semantic colour tokens |
| Semantic | Says where a value is used | `color-button-primary-background-default` points to `color-primary-600` | Components |

Components use semantic tokens only. A semantic colour always goes through an alias. Every other semantic token goes straight to a primitive.

### Names

- A name is the path in the JSON file joined with hyphens. `color.text.primary` in the file is `color-text-primary` here and `--color-text-primary` in CSS.
- **Primitives and aliases end in a step number. Semantic names never end in a number.** If a component's code has a number at the end of a token name, it is using the wrong tier. The only primitives without a number are white, the typeface, the two line styles and the four curves.
- Semantic order is family, area, part, state: `color` `button-primary` `background` `hover`. The resting state is called `default`.
- Names use letters, digits and hyphens, up to 64 characters, and each is used once across all families and files. The longest is 41 characters.
- Names describe the job, not the look, so a dark version can later give the same names other values. No dark values exist yet.
- Token names use the American "color" because CSS does. Everything else is in British English.

### Density, touch and reduced motion

The tokens follow the W3C Design Tokens Community Group format, 2025.10. `$value` is always the **comfortable** size and full motion. Where another setting changes it, the same token carries the other value in `$extensions.mode`:

```json
"default": {
  "$type": "dimension",
  "$value": "{size.40}",
  "$description": "Height of buttons, fields, selects and segmented controls.",
  "$extensions": { "mode": { "compact": "{size.32}", "touch": "{size.44}" } }
}
```

| Mode | When it applies |
|---|---|
| `compact` | Inside an area marked `data-density="compact"`: the schedule page and data tables |
| `touch` | When the main pointer is a finger, `@media (pointer: coarse)`. It wins over compact. Screen width plays no part, because a tablet with the full week grid is wide and still touched |
| `reducedMotion` | `@media (prefers-reduced-motion: reduce)` |

A mode that is missing means the value doesn't change. Print has its own tokens, not a mode.

### What the build does

- Writes CSS custom properties with `oklch()` for the web, and hex for React Native. Nobody writes hex by hand.
- Writes type sizes, letter spacing, control heights and schedule sizes in rem (px divided by 16), so they grow with the reader's text size. Lines, corners, shadows and breakpoints stay in px.
- Serves Geist as self-hosted woff2 with `font-display: swap`, and a fallback face whose metrics are adjusted to Geist's, so text shows at once and nothing jumps when Geist arrives. The page build sets `font-display: swap` too.
- Adds tabular numbers as a modifier, because the token format has no field for them. Where a component says **tabular**, use `font-variant-numeric: tabular-nums` on the web and `fontVariant: ['tabular-nums']` in React Native.

## 1. Colour

### The main rule: same step, same lightness

The five full scales (cobalt, slate, green, amber, red) share one lightness for each step, so the step number tells you what is safe in any of them.

| Step | Job |
|---|---|
| 50, 100 | Backgrounds. Text may sit on these and on white |
| 150 | Slate only. The lines of the schedule grid. Decorative, never the edge of a control |
| 200 | Hover of a 100 fill, a decorative line, or a hairline edge. Text on it needs 700 or darker |
| 300 | Decorative lines only |
| 400 | Not for text or icons on light backgrounds. The edge of a field or button under the pointer (decisions 48 and 108) |
| 25 | Cobalt only. The signed-out day panel. A background only |
| 450 | Slate only. The lightest step at 3:1, on white and 50. Not in use since decision 108 |
| 500 | Icons, control borders and bars. 3:1, never body text |
| 600 | First step safe for text. Solid fills under white text |
| 700 to 950 | Text, hover and pressed fills, rings |

### Primitive scales

Lightness is shared. Each cell is chroma, and the hue is fixed for the whole scale.

| Step | Lightness | Cobalt, hue 262 | Slate, hue 258 | Green, hue 152 | Amber, hue 76 | Red, hue 27 |
|---|---|---|---|---|---|---|
| 50 | 0.970 | 0.014 | 0.000 at 0.985 | 0.020 | 0.020 | 0.013 |
| 100 | 0.935 | 0.031 | 0.001 | 0.045 | 0.045 | 0.030 |
| 200 | 0.880 | 0.058 | 0.002 | 0.080 | 0.085 | 0.060 |
| 300 | 0.805 | 0.097 | 0.003 | 0.120 | 0.130 | 0.102 |
| 400 | 0.710 | 0.150 | 0.004 | 0.150 | 0.147 | 0.165 |
| 500 | 0.600 | 0.190 | 0.005 | 0.140 | 0.124 | 0.205 |
| 600 | 0.500 | 0.200 | 0.005 | 0.120 | 0.103 | 0.190 |
| 700 | 0.440 | 0.185 | 0.005 | 0.105 | 0.091 | 0.170 |
| 800 | 0.375 | 0.150 | 0.005 | 0.088 | 0.078 | 0.140 |
| 900 | 0.310 | 0.115 | 0.005 | 0.070 | 0.062 | 0.110 |
| 950 | 0.235 | 0.080 | 0.004 | 0.050 | 0.045 | 0.075 |

Slate 50 is lighter than the other 50s, at lightness 0.985, which is #FAFAFA (decision 93). Slate has two extra steps. 150 is the soft line of the schedule grid: lightness 0.907, chroma 0.002, 1.32 on white, so it only ever decorates (decision 72). 450: lightness 0.640, chroma 0.0044. It is the lightest slate that passes 3:1 on white (3.36) and on slate 50 (3.23). Fields, checkboxes and radios used it at rest until decision 108. It fails on slate 100 (2.78).

Slate is near-neutral since 19 December 2026: each step keeps its lightness and has a fifth of its earlier chroma, so it reads as grey with a trace of blue (decision 50). Contrast depends on lightness, so every measured pair held.

`color-white` is 1, 0. `color-slate-alpha-*` is slate 950 at 0, 4, 6, 8, 12, 16 and 40% opacity, for shadows, the scrim, clear controls and, at 12%, the line inside the edge of a photo.

### Alias roles

| Role | Points to | Use |
|---|---|---|
| `color-primary-*` | `color-blue-*` | Main actions, selection, published shifts |
| `color-secondary-*` | `color-slate-*` | Secondary and quiet buttons |
| `color-neutral-*` | `color-slate-*`, with 0 as white | Text, lines, surfaces, icons |
| `color-success-*` | `color-green-*` | Covered, done |
| `color-warning-*` | `color-amber-*` | Short, needs a look |
| `color-danger-*` | `color-red-*` | Critical, blocked, destructive |
| `color-info-*` | `color-blue-*` | Information. Kept apart from primary so it can change alone |
| `color-category-[hue]-*` | The ten position hues | Positions only |
| `color-person-[hue]-*` | The seven pastels, `color-pastel-[hue]-*` | People's initials only |
| `color-neutral-alpha-*` | `color-slate-alpha-*` | Clear controls, the line inside the edge of a photo, and the scrim |

### Semantic colours

The backgrounds each one may sit on are in its `$description` and in the pairs table below.

| Token | Alias | Use |
|---|---|---|
| `color-surface-page` | `color-neutral-50` | The off-white frame: the side navigation and the window's edge round the page. Takes primary, secondary and link text. |
| `color-surface-signed-out` | `color-neutral-0` | Page behind the signed-out cards: sign in, create an account, reset a password. White, so the form is the plainest thing on the screen. Takes every text token. |
| `color-surface-row-selected` | `color-neutral-75` | A ticked row in a table or list, always with its ticked box. Takes primary and secondary text. |
| `color-surface-signed-out-panel` | `color-primary-25` | The day panel beside a signed-out card. The palest blue. Takes primary, secondary and selected text. |
| `color-surface-sunken` | `color-neutral-100` | Wells, tracks and disabled fills. Takes primary and secondary text. |
| `color-surface-raised` | `color-neutral-0` | The page itself, a white sheet on the frame, and cards, the schedule frame and tables. Edged with shadow-raised. Takes every text token. |
| `color-surface-overlay` | `color-neutral-0` | Menus, dialogs, panels, sheets and toasts. Sits above the page with shadow-overlay or shadow-dialog. |
| `color-surface-hover` | `color-neutral-50` | A row or item under the pointer, on a raised or overlay surface. |
| `color-surface-pressed` | `color-neutral-100` | A row or item being pressed, on a raised or overlay surface. |
| `color-surface-selected` | `color-primary-50` | A selected row or item, on a raised or overlay surface. It looks almost the same as color-surface-hover, so the second cue carries the state: a check, a bar or a filled icon, never the fill alone. |
| `color-text-primary` | `color-neutral-950` | Main text. On raised, overlay, page, sunken, hover, pressed, selected and every status background. |
| `color-text-secondary` | `color-neutral-600` | Supporting text, help text and placeholders. On raised, overlay, page, sunken and selected. Not on a hovered published shift. |
| `color-text-disabled` | `color-neutral-500` | Text of a disabled control, at 3.2:1 or better. On raised, page and sunken. Only for controls that cannot be used. |
| `color-text-inverse` | `color-neutral-0` | White text on tooltip, primary and danger button backgrounds. |
| `color-text-selected` | `color-primary-700` | Label of a selected item. On raised, page and selected surfaces. |
| `color-text-error` | `color-danger-600` | Error message under a field or beside a control. On raised, overlay and page. |
| `color-text-warning` | `color-warning-700` | Warning message under a field. On raised, overlay and page. |
| `color-link-default` | `color-primary-600` | Link text. Never underlined: inside a sentence it is medium weight, so colour is not its only mark. On raised, overlay and page. |
| `color-link-hover` | `color-primary-800` | Link text under the pointer. Two steps darker than at rest, because no underline shows it. On raised, overlay and page. |
| `color-link-pressed` | `color-primary-900` | Link text being pressed. On raised, overlay and page. |
| `color-icon-default` | `color-neutral-600` | Icons beside text and in icon buttons, and the moving part of the thin progress line. On raised, overlay, page and sunken. |
| `color-icon-strong` | `color-neutral-950` | Icons that carry the meaning alone. On raised, overlay and page. |
| `color-icon-disabled` | `color-neutral-500` | Icon of a disabled control. On raised, page and sunken. |
| `color-icon-selected` | `color-primary-600` | Filled icon of a selected item. On raised, page and selected surfaces. |
| `color-icon-inverse` | `color-neutral-0` | White icon on tooltip, primary and danger backgrounds. |
| `color-border-divider` | `color-neutral-200` | Line between rows, sections and panel parts, under the page header once the page scrolls, and the handle of a phone sheet. Decorative. On raised, overlay and page. |
| `color-border-signed-out-panel` | `color-neutral-alpha-8` | Line between the signed-out day panel and the form. Decorative, and as soft as a hairline on white. Slate at low opacity, so it picks up the panel's blue. |
| `color-border-selected` | `color-primary-600` | Two px outline of a selected item. On raised, page and published shifts. |
| `color-border-image` | `color-neutral-alpha-12` | One px line inside the edge of a photo, such as an avatar, so a pale photo keeps its edge. On any surface. |
| `color-focus-ring` | `color-neutral-950` | Outer, dark line of the focus ring. On every surface. |
| `color-focus-gap` | `color-neutral-0` | Inner, white line of the focus ring. Separates the ring from any control colour. |
| `color-button-primary-background-default` | `color-primary-600` | Primary button fill, under white text. On raised, overlay and page. |
| `color-button-primary-background-hover` | `color-primary-700` | Primary button under the pointer, under white text. |
| `color-button-primary-background-pressed` | `color-primary-800` | Primary button being pressed, under white text. |
| `color-button-primary-text` | `color-neutral-0` | Label and icon on the primary button fills. |
| `color-button-secondary-background-default` | `color-neutral-0` | Secondary button fill, white. Also the fill of the Google and Microsoft sign-in buttons. On raised, overlay and page. |
| `color-button-secondary-background-hover` | `color-secondary-50` | Secondary button under the pointer. Also the Google and Microsoft sign-in buttons. |
| `color-button-secondary-background-pressed` | `color-secondary-100` | Secondary button being pressed. Also the Google and Microsoft sign-in buttons. |
| `color-button-secondary-border` | `color-secondary-100` | Hairline outline of the secondary and bordered icon buttons at rest. Decorative: the label or icon is what shows it is a button (WCAG 1.4.11, Boundaries). On raised, overlay, page and the subtle status fills. |
| `color-button-secondary-border-hover` | `color-secondary-400` | Outline of the secondary and bordered icon buttons under the pointer and while pressed, and at rest on a neutral 100 fill such as the offline strip. Firmer than the resting hairline, so hover shows even where the hover fill matches the page. Decorative like the resting one. The Google and Microsoft buttons keep their own border. |
| `color-button-secondary-text` | `color-secondary-950` | Label and icon on the secondary button fills. |
| `color-button-google-border` | `color-provider-google-500` | Stroke of the Sign in with Google button at rest, as Google sets it. Firmer than our hairline, because Google's rules win. On raised and page. |
| `color-button-google-text` | `color-provider-google-900` | Label of the Sign in with Google button, as Google sets it. On the secondary button fills. |
| `color-button-microsoft-border` | `color-provider-microsoft-500` | Border of the Sign in with Microsoft button at rest, as Microsoft sets it. On raised and page. |
| `color-button-microsoft-text` | `color-provider-microsoft-700` | Label of the Sign in with Microsoft button, as Microsoft sets it. On the secondary button fills. |
| `color-button-quiet-background-default` | `color-neutral-alpha-0` | Quiet and icon buttons at rest: clear, on any surface. |
| `color-button-quiet-background-hover` | `color-secondary-100` | Quiet and icon buttons under the pointer. On raised, overlay and page. |
| `color-button-quiet-background-pressed` | `color-secondary-200` | Quiet and icon buttons being pressed. On raised, overlay and page. |
| `color-button-quiet-background-selected` | `color-primary-100` | Icon button that is switched on. With a filled icon. |
| `color-button-quiet-text` | `color-secondary-800` | Label and icon on the quiet button fills. |
| `color-button-quiet-text-selected` | `color-primary-700` | Label and filled icon on the quiet selected fill. |
| `color-button-danger-background-default` | `color-danger-600` | Danger button fill, under white text. On raised and overlay. |
| `color-button-danger-background-hover` | `color-danger-700` | Danger button under the pointer, under white text. |
| `color-button-danger-background-pressed` | `color-danger-800` | Danger button being pressed, under white text. |
| `color-button-danger-text` | `color-neutral-0` | Label and icon on the danger button fills. |
| `color-button-disabled-background` | `color-neutral-100` | Any button with a fill or outline that cannot be used, secondary included, and the track of a disabled switch. On raised, overlay, page and banner tints. Its label sits on this fill, so the tint under it changes no contrast. |
| `color-button-disabled-text` | `color-neutral-500` | Label and icon on the disabled button fill. |
| `color-field-background-default` | `color-neutral-0` | Inside of a text field, select, checkbox or radio. On raised, overlay and page. |
| `color-field-background-disabled` | `color-neutral-100` | Inside of a field that cannot be used. |
| `color-field-background-read-only` | `color-neutral-50` | Inside of a field that can be read and copied but not changed. On raised and overlay. |
| `color-field-border-default` | `color-neutral-200` | Outline that marks a field, checkbox or radio, editable or read-only. Soft on purpose, under the 3:1 of WCAG 1.4.11 (decision 108). |
| `color-field-border-hover` | `color-neutral-400` | Field outline under the pointer. Soft on purpose, as at rest (decision 108). |
| `color-field-border-active` | `color-primary-600` | Field outline while its list or picker is open. |
| `color-field-border-error` | `color-danger-600` | Two px field outline when the value is refused. With an icon and a message. |
| `color-field-border-warning` | `color-warning-500` | Field outline when the value is allowed with a warning. With an icon and a message. |
| `color-field-border-disabled` | `color-neutral-200` | Outline of a disabled field, checkbox or radio, and of a disabled switch's track when off. Decorative, because it can't be used. |
| `color-control-checked-default` | `color-primary-600` | Fill of a ticked checkbox, chosen radio or switch that is on. On raised, overlay and page. |
| `color-control-card-background-hover` | `color-primary-50` | A choice card under the pointer, such as a radio card. The palest solid blue. Takes primary and secondary text. |
| `color-control-checked-hover` | `color-primary-700` | The same fill under the pointer. |
| `color-control-checked-disabled` | `color-neutral-400` | The same fill when it can't be changed. Decorative. |
| `color-control-mark` | `color-neutral-0` | Tick, dash, radio dot or switch thumb, on the checked fill or the switch track. |
| `color-control-track-off` | `color-neutral-500` | Switch track when off. 3:1 or better on raised and page. |
| `color-segment-track` | `color-neutral-100` | Track behind a segmented control. On raised and page. |
| `color-segment-thumb` | `color-neutral-0` | Selected segment, on the track. With a border and a filled icon. |
| `color-segment-text-default` | `color-neutral-700` | Label of a segment that isn't selected, on the track. |
| `color-tooltip-background` | `color-neutral-950` | Tooltip fill. On any surface. |
| `color-tooltip-text` | `color-neutral-0` | Tooltip text, on the tooltip fill. |
| `color-overlay-scrim` | `color-neutral-alpha-40` | Layer between the page and a dialog or phone sheet. |
| `color-skeleton-base` | `color-neutral-100` | Placeholder shapes while content loads. On raised. |
| `color-nav-item-hover` | `color-neutral-100` | Navigation item under the pointer, on the frame. |
| `color-nav-item-selected` | `color-primary-100` | Current navigation item, on the frame. Always with a filled icon and blue text. |
| `color-nav-text-default` | `color-neutral-700` | Label and icon of a navigation item. On page and item hover. |
| `color-nav-text-selected` | `color-primary-600` | Label and filled icon of the current item, on its fill. |
| `color-nav-company-mark` | `color-neutral-900` | Square with the company's initials, at the top of the navigation. Takes inverse text. |
| `color-bulk-bar-background` | `color-neutral-950` | The dark bar for the rows that are ticked. Floats over the page. |
| `color-bulk-bar-item-hover` | `color-neutral-800` | An item of the bar under the pointer. |
| `color-bulk-bar-text` | `color-neutral-0` | Words in the bar. |
| `color-bulk-bar-icon` | `color-neutral-400` | Icon in front of an item in the bar. |
| `color-bulk-bar-divider` | `color-neutral-700` | Line after the count. Decorative. |
| `color-count-background-default` | `color-neutral-200` | Pill behind a plain count, and the fill of an avatar that shows an icon. On raised and page. |
| `color-count-text-default` | `color-neutral-800` | Number in a plain count, and the icon in an avatar with no name. |
| `color-count-background-attention` | `color-danger-600` | Pill behind a count that needs action. With a name for screen readers. |
| `color-count-text-attention` | `color-neutral-0` | Number in a count that needs action. |
| `color-count-unread-dot` | `color-primary-600` | Dot beside an unread item. With the word Unread for screen readers. |
| `color-status-neutral-background` | `color-neutral-100` | Plain state: fill of a badge, and of the offline strip. On raised, overlay and page. Takes this status text or primary text. |
| `color-status-neutral-background-subtle` | `color-neutral-50` | Plain state: fill of a banner or field check. On raised, overlay and page. |
| `color-status-neutral-text` | `color-neutral-700` | Plain state: text. On its own two fills, raised and page. |
| `color-status-neutral-border` | `color-neutral-100` | Plain state: thin line round a banner. Decorative. |
| `color-status-neutral-icon` | `color-neutral-600` | Plain state: icon. On its own two fills, raised and page. |
| `color-status-info-background` | `color-info-100` | Information: fill of a badge. On raised, overlay and page. Takes this status text or primary text. |
| `color-status-info-background-subtle` | `color-info-50` | Information: fill of a banner or field check. On raised, overlay and page. |
| `color-status-info-text` | `color-info-700` | Information: text. On its own two fills, raised and page. |
| `color-status-info-border` | `color-info-300` | Information: thin line round a banner. Decorative. |
| `color-status-info-icon` | `color-info-600` | Information: icon. On its own two fills, raised and page. |
| `color-status-success-background` | `color-success-100` | Success: fill of a badge, and of the offline strip once back online. On raised, overlay and page. Takes this status text or primary text. |
| `color-status-success-background-subtle` | `color-success-50` | Success: fill of a banner or field check. On raised, overlay and page. |
| `color-status-success-text` | `color-success-700` | Success: text. On its own two fills, raised and page. |
| `color-status-success-border` | `color-success-300` | Success: thin line round a banner. Decorative. |
| `color-status-success-icon` | `color-success-600` | Success: icon. On its own two fills, raised and page. |
| `color-status-warning-background` | `color-warning-100` | Warning: fill of a badge. On raised, overlay and page. Takes this status text or primary text. |
| `color-status-warning-background-subtle` | `color-warning-50` | Warning: fill of a banner or field check. On raised, overlay and page. |
| `color-status-warning-text` | `color-warning-700` | Warning: text. On its own two fills, raised and page. |
| `color-status-warning-border` | `color-warning-300` | Warning: thin line round a banner. Decorative. |
| `color-status-warning-icon` | `color-warning-500` | Warning: icon. On its own two fills, raised and page. |
| `color-status-danger-background` | `color-danger-100` | Danger: fill of a badge. On raised, overlay and page. Takes this status text or primary text. |
| `color-status-danger-background-subtle` | `color-danger-50` | Danger: fill of a banner or field check. On raised, overlay and page. |
| `color-status-danger-text` | `color-danger-700` | Danger: text. On its own two fills, raised and page. |
| `color-status-danger-border` | `color-danger-300` | Danger: thin line round a banner. Decorative. |
| `color-status-danger-icon` | `color-danger-600` | Danger: icon. On its own two fills, raised and page. |
| `color-coverage-covered-background` | `color-success-100` | Covered: track behind the coverage bar, and the heat map cell. On raised. |
| `color-coverage-covered-bar` | `color-success-600` | Covered: bar that fills the track to the share of people scheduled. 3:1 or better on its track and on raised. |
| `color-coverage-covered-text` | `color-success-700` | Covered: the word or count. On raised and its own track. |
| `color-coverage-covered-icon` | `color-success-600` | Covered: icon beside the word. On raised and its own track. |
| `color-coverage-short-background` | `color-warning-100` | Short: track behind the coverage bar, and the heat map cell. On raised. |
| `color-coverage-short-bar` | `color-warning-500` | Short: bar that fills the track to the share of people scheduled. 3:1 or better on its track and on raised. |
| `color-coverage-short-text` | `color-warning-700` | Short: the word or count. On raised and its own track. |
| `color-coverage-short-icon` | `color-warning-500` | Short: icon beside the word. On raised and its own track. |
| `color-coverage-critical-background` | `color-danger-100` | Critical: track behind the coverage bar, and the heat map cell. On raised. |
| `color-coverage-critical-bar` | `color-danger-600` | Critical: bar that fills the track to the share of people scheduled. 3:1 or better on its track and on raised. |
| `color-coverage-critical-text` | `color-danger-700` | Critical: the word or count. On raised and its own track. |
| `color-coverage-critical-icon` | `color-danger-600` | Critical: icon beside the word. On raised and its own track. |
| `color-coverage-not-measured-background` | `color-neutral-100` | Not measured: track behind the coverage bar, and the heat map cell. On raised. |
| `color-coverage-not-measured-bar` | `color-neutral-500` | Not measured: hatch lines on the track. 3:1 or better on its track and on raised. |
| `color-coverage-not-measured-text` | `color-neutral-700` | Not measured: the word or count. On raised and its own track. |
| `color-coverage-not-measured-icon` | `color-neutral-600` | Not measured: icon beside the word. On raised and its own track. |
| `color-coverage-not-scheduled-background` | `color-neutral-50` | Not scheduled yet: track behind the coverage bar, and the heat map cell. On raised. |
| `color-coverage-not-scheduled-bar` | `color-neutral-500` | Not scheduled yet: dashed outline of the empty track. 3:1 or better on its track and on raised. |
| `color-coverage-not-scheduled-text` | `color-neutral-700` | Not scheduled yet: the word or count. On raised and its own track. |
| `color-shift-published-background-default` | `color-primary-50` | Published shift fill. No outline. On a schedule cell. |
| `color-shift-published-background-hover` | `color-primary-100` | Published shift under the pointer or pressed. |
| `color-shift-published-text` | `color-neutral-950` | Time on a published shift, both fills. |
| `color-shift-published-text-secondary` | `color-neutral-600` | Position or worker name on a published shift, both fills. |
| `color-shift-draft-background-default` | `color-neutral-0` | Draft, changed or removed shift fill: white, always with its outline. |
| `color-shift-draft-background-hover` | `color-neutral-50` | Draft shift under the pointer or pressed. |
| `color-shift-draft-border` | `color-neutral-300` | Solid outline of a shift that is not published. Under 3:1, so the white fill, the key under the week and the spoken state say it too (decision 94). |
| `color-shift-draft-text` | `color-neutral-950` | Time on a draft or changed shift. |
| `color-shift-draft-text-secondary` | `color-neutral-600` | Position or worker name on a draft or changed shift. |
| `color-shift-removed-text` | `color-neutral-600` | Struck-through text on a removed shift, on the draft fills. |
| `color-shift-locked-background` | `color-neutral-50` | Published shift that has started, so it is locked. Quiet, because nothing can be done to it. On a schedule cell. |
| `color-shift-locked-border` | `color-neutral-50` | The same as its fill, so a locked shift shows no outline. |
| `color-shift-locked-text` | `color-neutral-600` | All text and the lock icon on a locked shift. |
| `color-shift-problem-text-blocks` | `color-danger-700` | Problem word that blocks, on every shift fill. |
| `color-shift-problem-icon-blocks` | `color-danger-600` | Problem icon that blocks, on every shift fill. |
| `color-shift-problem-text-warns` | `color-warning-700` | Problem word that warns, on every shift fill. |
| `color-shift-problem-icon-warns` | `color-warning-600` | Problem icon that warns, on every shift fill. |
| `color-shift-selected-border` | `color-primary-600` | Two px inner outline of a selected shift, on every shift fill. With a check. |
| `color-shift-selected-icon` | `color-primary-600` | Filled check on a selected shift, on every shift fill. |
| `color-schedule-day-line` | `color-neutral-150` | Thin line under the band of places to fill, round its counts, and between the days of the month. On the raised frame. Decorative. |
| `color-schedule-row-line` | `color-neutral-100` | Thin line between people, and between the two rows of totals. The week has no lines between days. Decorative. |
| `color-schedule-header-line` | `color-neutral-150` | Line under the sticky day header. Decorative. |
| `color-schedule-group-background` | `color-neutral-50` | Group header row, on the raised frame. Takes primary and secondary text. |
| `color-schedule-today-marker` | `color-primary-600` | Round-ended marker behind today's date, under white text. |
| `color-schedule-today-text` | `color-neutral-0` | Today's date, on the marker. |
| `color-schedule-unavailable-background` | `color-neutral-50` | Part of a cell that can't be scheduled. |
| `color-schedule-unavailable-hatch` | `color-neutral-300` | Hatch lines over that fill. Decorative, always with the word Unavailable or the reason. |
| `color-drag-target-background` | `color-primary-50` | Cell a shift can be dropped on. |
| `color-drag-target-border` | `color-primary-600` | Two px solid inner line of the cell that will take the drop. |
| `color-drag-invalid-background` | `color-neutral-50` | Cell that can't take the shift, under the hatch. |
| `color-drag-invalid-hatch` | `color-neutral-300` | Hatch over a cell that can't take the shift. With the blocks icon and the reason. |
| `color-drag-origin-border` | `color-neutral-500` | Dashed outline of the gap a lifted shift leaves behind. |
| `color-drag-drop-line` | `color-primary-600` | Two px line where a reordered item will land. |
| `color-chart-series-main` | `color-primary-600` | First or only series. On raised. |
| `color-chart-series-compare` | `color-neutral-500` | Second series, such as last period. On raised. |
| `color-chart-series-extra` | `color-primary-900` | Third and last series. On raised. |
| `color-chart-area` | `color-primary-100` | Fill under a line of the main series. Decorative. |
| `color-chart-grid` | `color-neutral-300` | The dots behind a chart (decision 118). Decorative, on raised. |
| `color-chart-axis` | `color-neutral-600` | Axis text and ticks. On raised. |
| `color-chart-target` | `color-neutral-900` | Solid line for a target or contracted amount. Labelled. On raised. |
| `color-chart-filled` | `color-primary-300` | Places filled and days worked: columns and squares in cover charts, and the squares of a week. On raised. The same is always in words. |
| `color-chart-empty-text` | `color-warning-950` | How many places are empty, on the amber square of a cover chart, `color-status-warning-border`. |
| `color-print-text` | `color-neutral-950` | All printed text, on white paper. |
| `color-print-line` | `color-neutral-500` | Printed grid lines, solid outline of a published shift and dashed outline of a draft. |
| `color-print-background` | `color-neutral-0` | Every printed fill. Paper stays white. |
| `color-avatar-blue-background` | `color-person-blue-200` | Name tag, blue: its fill. Chosen from the person, never from what they do. On raised, page, hover and pressed. |
| `color-avatar-blue-text` | `color-person-blue-800` | Name tag, blue: the initials. |
| `color-avatar-orange-background` | `color-person-orange-200` | Name tag, orange: its fill. Chosen from the person, never from what they do. On raised, page, hover and pressed. |
| `color-avatar-orange-text` | `color-person-orange-800` | Name tag, orange: the initials. |
| `color-avatar-green-background` | `color-person-green-200` | Name tag, green: its fill. Chosen from the person, never from what they do. On raised, page, hover and pressed. |
| `color-avatar-green-text` | `color-person-green-800` | Name tag, green: the initials. |
| `color-avatar-yellow-background` | `color-person-yellow-200` | Name tag, yellow: its fill. Chosen from the person, never from what they do. On raised, page, hover and pressed. |
| `color-avatar-yellow-text` | `color-person-yellow-800` | Name tag, yellow: the initials. |
| `color-avatar-cyan-background` | `color-person-cyan-200` | Name tag, cyan: its fill. Chosen from the person, never from what they do. On raised, page, hover and pressed. |
| `color-avatar-cyan-text` | `color-person-cyan-800` | Name tag, cyan: the initials. |
| `color-avatar-pink-background` | `color-person-pink-200` | Name tag, pink: its fill. Chosen from the person, never from what they do. On raised, page, hover and pressed. |
| `color-avatar-pink-text` | `color-person-pink-800` | Name tag, pink: the initials. |
| `color-avatar-purple-background` | `color-person-purple-200` | Name tag, purple: its fill. Chosen from the person, never from what they do. On raised, page, hover and pressed. |
| `color-avatar-purple-text` | `color-person-purple-800` | Name tag, purple: the initials. |

### Position colours

Ten named hues for positions (SET-06, SCH-02). An admin picks a name, never a value, and we store the name. A position is always a dot **and** its name, so a hue never has to be recognised alone (PRD 18.6 NFR-A11Y-03).

- The dot uses `color-position-[hue]-dot`. The name beside it uses the text colour of the surface it is on, not the hue.
- The tinted tag, with `-background` and `-text`, is for use outside the schedule.
- A new position gets the next unused hue in the order below. After ten, hues repeat and the picker says which position already uses each one.
- Archived positions keep their hue and show a hollow dot: a 2 px ring in the same colour.

| Order | Hue | Dot (L C H) | Tint | Text | Dot on white | Dot on published | Dot on published, hover | Tag text on tint | Distance to cobalt |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Teal | 0.54 0.07 190 | 0.955 0.022 190 | 0.3 0.049 190 | 4.88 | 4.48 | 4.03 | 11.81 | 19.5 |
| 2 | Violet | 0.58 0.241 290 | 0.955 0.022 290 | 0.3 0.085 290 | 4.78 | 4.38 | 3.95 | 12.23 | 13.9 |
| 3 | Brown | 0.36 0.071 61 | 0.955 0.022 61 | 0.3 0.066 61 | 11.08 | 10.16 | 9.15 | 12.11 | 30.2 |
| 4 | Magenta | 0.58 0.215 342 | 0.955 0.022 342 | 0.3 0.085 342 | 4.82 | 4.42 | 3.99 | 12.33 | 27.9 |
| 5 | Petrol | 0.38 0.068 222 | 0.955 0.022 222 | 0.3 0.053 222 | 9.80 | 8.99 | 8.10 | 11.86 | 19.5 |
| 6 | Sky | 0.56 0.113 234 | 0.955 0.022 234 | 0.3 0.06 234 | 4.55 | 4.17 | 3.76 | 11.89 | 12.8 |
| 7 | Graphite | 0.46 0 258 | 0.955 0 258 | 0.3 0 258 | 7.13 | 6.53 | 5.89 | 11.96 | 20.4 |
| 8 | Orchid | 0.52 0.208 316 | 0.955 0.022 316 | 0.3 0.085 316 | 6.18 | 5.66 | 5.10 | 12.30 | 18.6 |
| 9 | Plum | 0.34 0.134 358 | 0.955 0.022 358 | 0.3 0.085 358 | 12.58 | 11.53 | 10.39 | 12.32 | 29.9 |
| 10 | Grape | 0.34 0.18 296 | 0.955 0.022 296 | 0.3 0.085 296 | 12.88 | 11.81 | 10.64 | 12.26 | 19.6 |

Distance is the gap between two colours in OKLab, times 100. Higher is easier to tell apart, and under about 2 looks the same. Colour-blind vision is simulated with the Machado 2009 method at full strength.

**Closest pairs of positions**

| Vision | Closest | Second | Third |
|---|---|---|---|
| Full colour vision | teal and sky, 8.2 | petrol and graphite, 10.5 | teal and graphite, 10.6 |
| Protan, red-blind | magenta and orchid, 6.3 | petrol and graphite, 6.9 | teal and sky, 8.2 |
| Deutan, green-blind | teal and magenta, 5.7 | sky and orchid, 5.7 | brown and plum, 6.1 |
| Tritan, blue-blind | teal and sky, 4.0 | brown and plum, 6.4 | violet and sky, 7.7 |

**Closest distance from any position to cobalt and to each status colour**

| Vision | Cobalt 600 | Green 600 | Amber 500 | Amber 600 | Red 600 |
|---|---|---|---|---|---|
| Full colour vision | sky, 12.8 | teal, 8.8 | teal, 17.6 | graphite, 11.0 | magenta, 17.6 |
| Protan, red-blind | orchid, 5.5 | teal, 8.1 | teal, 12.0 | graphite, 9.9 | brown, 6.2 |
| Deutan, green-blind | orchid, 6.2 | graphite, 6.4 | teal, 15.8 | graphite, 11.3 | graphite, 11.5 |
| Tritan, blue-blind | teal, 4.3 | teal, 3.7 | magenta, 10.0 | orchid, 5.9 | magenta, 8.3 |

What this means: with full colour vision all ten are distinct dots and none is close to cobalt, amber or red. With red-green colour blindness some pairs get close (the floor is 5.7), and with the rare blue-yellow kind teal is close to sky and to green. Ten hues can't all pass a chart-grade standard (8 for colour-blind vision, 15 for full vision), so the name is part of the design and not an extra. Never use a dot without its name.

### Provider colours

The Sign in with Google and Sign in with Microsoft buttons arrive in Release 1, because PRD D34 moved them out of Release 0 (components.md, section 1). They wear their owners' light-theme colours at rest, converted exactly from the values each company publishes, and nothing else uses them. Hover and pressed use our secondary button's fills and keep each company's own border, and disabled follows our secondary button, because neither company sets them (components.md, section 1). The Google G and the Microsoft logo are the owners' own files and are never tokens.

| Token | Primitive | Published as | OKLCH | Job |
|---|---|---|---|---|
| `color-button-google-border` | `color-google-500` | #747775 | 0.566 0.005 157.1 | Stroke, 1 px inside. 4.53 on white |
| `color-button-google-text` | `color-google-900` | #1F1F1F | 0.239 0 0 | Label. 16.50 on white |
| `color-button-microsoft-border` | `color-microsoft-500` | #8C8C8C | 0.64 0 0 | Border, 1 px. 3.36 on white |
| `color-button-microsoft-text` | `color-microsoft-700` | #5E5E5E | 0.482 0 0 | Label. 6.48 on white |

Both fills are white, `color-button-secondary-background-default`. These two pages only: Google's guidelines, updated 7 July 2026, and Microsoft's, updated 15 December 2023, both read on 17 December 2026 ([Google's](https://developers.google.com/identity/branding-guidelines), [Microsoft's](https://learn.microsoft.com/en-us/entra/identity-platform/howto-add-branding-in-apps)).

### Status and coverage under colour blindness

| Vision | Covered and short | Covered and critical | Short and critical |
|---|---|---|---|
| Full colour vision | 18.0 | 27.7 | 17.5 |
| Protan, red-blind | 6.2 | 13.1 | 17.8 |
| Deutan, green-blind | 13.1 | 5.3 | 9.6 |
| Tritan, blue-blind | 22.0 | 30.0 | 13.1 |

Green and red get close for people with red-green colour blindness, which is why every status and coverage state also has its own icon, a word and, in the strip, a different bar.

### Chart colours

Three series at most, from cobalt and slate only, so a chart colour can never be read as a status or a position. Coverage charts use the coverage tokens, and charts split by position use the position dots with labels.

| Token | Use | On white | Distance to the next series | Worst colour-blind distance |
|---|---|---|---|---|
| `color-chart-series-main` | First or only series. On raised. | 6.27 | 22.0 | 11.7 |
| `color-chart-series-compare` | Second series, such as last period. On raised. | 3.95 | 31.0 | 28.2 |
| `color-chart-series-extra` | Third and last series. On raised. | 13.41 | 20.8 | 20.5 |

- Cover by day, cover by [site] and a week's seven squares fill with `color-chart-filled` (decisions 120 and 137). It is 1.84:1 on white, under the 3:1 of a series, so the number is always in words too. An empty place is `color-status-warning-border` with its number in `color-chart-empty-text`.
- Label lines and bars directly. A legend comes second.
- Estimated figures (COV-03) use the main series with a dashed outline and no fill, because dashes mean "not confirmed". A target is a solid labelled line.
- Four or more series means two charts or a table.
- The slate series is grey on purpose: it is the quieter "compared with" series. It fails the usual "must not look grey" chart rule, and the dark third series is below the usual lightness band. Both pass contrast, and neighbours stay far apart under colour blindness.

### Allowed pairs, with measured contrast

Only these pairs are allowed. WCAG 2.2 AA is the pass mark: 4.5 for text, 3 for control borders, icons, dots and focus rings. Lowest text result: **4.96**. Lowest mark result: **3.19**. Measured on 435 pairs.

**Text and links**

| Use | Colour | Needs | On, and measured |
|---|---|---|---|
| Main text | `color-text-primary` | 4.5 | surface-raised **16.67**, surface-page **15.97**, surface-signed-out **16.67**, surface-signed-out-panel **15.83**, surface-sunken **13.77**, surface-selected **15.29**, surface-row-selected **15.06**, surface-hover **15.97**, surface-pressed **13.77**, control-card-background-hover **15.29**, field-background-default **16.67**, field-background-read-only **15.97**, status-neutral-background **13.77**, status-info-background **13.77**, status-success-background **13.99**, status-warning-background **13.73**, status-danger-background **13.64** |
| Supporting text, placeholder | `color-text-secondary` | 4.5 | surface-raised **6.00**, surface-page **5.75**, surface-signed-out **6.00**, surface-signed-out-panel **5.70**, surface-sunken **4.96**, surface-selected **5.50**, surface-row-selected **5.42**, surface-hover **5.75**, surface-pressed **4.96**, control-card-background-hover **5.50**, schedule-unavailable-background **5.75** |
| Disabled text (exempt, held to 3:1) | `color-text-disabled` | 3 | surface-raised **3.95**, surface-page **3.78**, surface-sunken **3.26** |
| Selected label | `color-text-selected` | 4.5 | surface-raised **8.11**, surface-page **7.76**, surface-signed-out-panel **7.70**, surface-selected **7.43** |
| Error message | `color-text-error` | 4.5 | surface-raised **6.62**, surface-page **6.34**, surface-signed-out **6.62**, surface-signed-out-panel **6.29** |
| Warning message | `color-text-warning` | 4.5 | surface-raised **7.89**, surface-page **7.56**, surface-signed-out **7.89**, surface-signed-out-panel **7.49** |
| Link, default | `color-link-default` | 4.5 | surface-raised **6.27**, surface-page **6.00**, surface-signed-out **6.27**, surface-signed-out-panel **5.95** |
| Link, hover | `color-link-hover` | 4.5 | surface-raised **10.54**, surface-page **10.10**, surface-signed-out **10.54**, surface-signed-out-panel **10.01** |
| Link, pressed | `color-link-pressed` | 4.5 | surface-raised **13.41**, surface-page **12.84**, surface-signed-out **13.41**, surface-signed-out-panel **12.73** |
| Link, in a banner | `color-link-default` | 4.5 | status-neutral-background-subtle **6.00**, status-info-background-subtle **5.75**, status-success-background-subtle **5.78**, status-warning-background-subtle **5.74**, status-danger-background-subtle **5.72** |
| Tooltip text | `color-tooltip-text` | 4.5 | tooltip-background **16.67** |
| Inverse text | `color-text-inverse` | 4.5 | tooltip-background **16.67**, button-primary-background-default **6.27**, button-danger-background-default **6.62** |

**Buttons and controls**

| Use | Colour | Needs | On, and measured |
|---|---|---|---|
| Primary button label | `color-button-primary-text` | 4.5 | button-primary-background-default **6.27**, button-primary-background-hover **8.11**, button-primary-background-pressed **10.54** |
| Danger button label | `color-button-danger-text` | 4.5 | button-danger-background-default **6.62**, button-danger-background-hover **8.48**, button-danger-background-pressed **10.95** |
| Secondary button label | `color-button-secondary-text` | 4.5 | button-secondary-background-default **16.67**, button-secondary-background-hover **15.97**, button-secondary-background-pressed **13.77** |
| Quiet button label | `color-button-quiet-text` | 4.5 | surface-raised **10.22**, surface-page **9.79**, surface-signed-out **10.22**, surface-signed-out-panel **9.70**, button-quiet-background-hover **8.44**, button-quiet-background-pressed **7.12** |
| Quiet button, switched on | `color-button-quiet-text-selected` | 4.5 | button-quiet-background-selected **6.70** |
| Disabled button label (exempt, held to 3:1) | `color-button-disabled-text` | 3 | button-disabled-background **3.26** |
| Sign in with Google label | `color-button-google-text` | 4.5 | button-secondary-background-default **16.50**, button-secondary-background-hover **15.80**, button-secondary-background-pressed **13.63** |
| Sign in with Google stroke, at rest | `color-button-google-border` | 3 | surface-raised **4.53**, surface-page **4.34**, surface-signed-out **4.53**, surface-signed-out-panel **4.30** |
| Sign in with Microsoft label | `color-button-microsoft-text` | 4.5 | button-secondary-background-default **6.48**, button-secondary-background-hover **6.21**, button-secondary-background-pressed **5.36** |
| Sign in with Microsoft border, at rest | `color-button-microsoft-border` | 3 | surface-raised **3.36**, surface-page **3.22**, surface-signed-out **3.36**, surface-signed-out-panel **3.19** |
| Field outline, open | `color-field-border-active` | 3 | surface-raised **6.27**, surface-page **6.00**, surface-signed-out **6.27**, surface-signed-out-panel **5.95** |
| Field outline, error | `color-field-border-error` | 3 | surface-raised **6.62**, surface-page **6.34**, surface-signed-out **6.62**, surface-signed-out-panel **6.29** |
| Field outline, warning | `color-field-border-warning` | 3 | surface-raised **4.03**, surface-page **3.86**, surface-signed-out **4.03**, surface-signed-out-panel **3.82** |
| Checked fill | `color-control-checked-default` | 3 | surface-raised **6.27**, surface-page **6.00**, surface-signed-out **6.27**, surface-signed-out-panel **5.95** |
| Checked fill, hover | `color-control-checked-hover` | 3 | surface-raised **8.11**, surface-page **7.76**, surface-signed-out **8.11**, surface-signed-out-panel **7.70** |
| Tick, dash or thumb | `color-control-mark` | 3 | control-checked-default **6.27**, control-checked-hover **8.11**, control-track-off **3.95** |
| Switch track, off | `color-control-track-off` | 3 | surface-raised **3.95**, surface-page **3.78**, surface-signed-out **3.95**, surface-signed-out-panel **3.75** |
| Segment label | `color-segment-text-default` | 4.5 | segment-track **6.42** |
| Selected segment label | `color-text-selected` | 4.5 | segment-thumb **8.11** |
| Selected outline | `color-border-selected` | 3 | surface-raised **6.27**, surface-page **6.00**, surface-signed-out **6.27**, surface-signed-out-panel **5.95**, surface-selected **5.75**, segment-track **5.18** |
| Navigation label | `color-nav-text-default` | 4.5 | surface-page **7.44**, nav-item-hover **6.42** |
| Current navigation label | `color-nav-text-selected` | 4.5 | nav-item-selected **5.18** |
| Company initials | `color-text-inverse` | 4.5 | nav-company-mark **13.16** |
| Number and heading in the navigation | `color-text-secondary` | 4.5 | surface-page **5.75**, nav-item-hover **4.96**, nav-item-selected **4.96** |
| Count | `color-count-text-default` | 4.5 | count-background-default **7.12** |
| Count that needs action | `color-count-text-attention` | 4.5 | count-background-attention **6.62** |
| Initials on a blue name tag | `color-avatar-blue-text` | 4.5 | avatar-blue-background **6.11** |
| Initials on a orange name tag | `color-avatar-orange-text` | 4.5 | avatar-orange-background **6.15** |
| Initials on a green name tag | `color-avatar-green-text` | 4.5 | avatar-green-background **5.85** |
| Initials on a yellow name tag | `color-avatar-yellow-text` | 4.5 | avatar-yellow-background **6.62** |
| Initials on a cyan name tag | `color-avatar-cyan-text` | 4.5 | avatar-cyan-background **5.95** |
| Initials on a pink name tag | `color-avatar-pink-text` | 4.5 | avatar-pink-background **6.33** |
| Initials on a purple name tag | `color-avatar-purple-text` | 4.5 | avatar-purple-background **6.29** |
| Words in the dark bar | `color-bulk-bar-text` | 4.5 | bulk-bar-background **16.67**, bulk-bar-item-hover **10.22** |
| Icon in the dark bar | `color-bulk-bar-icon` | 3 | bulk-bar-background **6.48**, bulk-bar-item-hover **3.97** |
| Unread dot | `color-count-unread-dot` | 3 | surface-raised **6.27**, surface-page **6.00**, surface-signed-out **6.27**, surface-signed-out-panel **5.95** |

**Icons**

| Use | Colour | Needs | On, and measured |
|---|---|---|---|
| Default icon | `color-icon-default` | 3 | surface-raised **6.00**, surface-page **5.75**, surface-signed-out **6.00**, surface-signed-out-panel **5.70**, surface-sunken **4.96**, surface-selected **5.50**, surface-row-selected **5.42** |
| Strong icon | `color-icon-strong` | 3 | surface-raised **16.67**, surface-page **15.97**, surface-signed-out **16.67**, surface-signed-out-panel **15.83** |
| Selected icon | `color-icon-selected` | 3 | surface-raised **6.27**, surface-page **6.00**, surface-selected **5.75** |
| Disabled icon | `color-icon-disabled` | 3 | surface-raised **3.95**, surface-page **3.78**, surface-sunken **3.26** |
| Inverse icon | `color-icon-inverse` | 3 | tooltip-background **16.67**, button-primary-background-default **6.27**, button-danger-background-default **6.62** |

**Focus ring**

| Use | Colour | Needs | On, and measured |
|---|---|---|---|
| Dark line against what is around it | `color-focus-ring` | 3 | surface-raised **16.67**, surface-page **15.97**, surface-signed-out **16.67**, surface-signed-out-panel **15.83**, surface-sunken **13.77**, surface-selected **15.29**, surface-row-selected **15.06**, shift-published-background-default **15.29**, shift-published-background-hover **13.77**, surface-overlay **16.67**, drag-target-background **15.29**, surface-hover **15.97**, status-neutral-background **13.77** |
| White line against strong fills | `color-focus-gap` | 3 | focus-ring **16.67**, button-primary-background-default **6.27**, button-primary-background-pressed **10.54**, button-danger-background-default **6.62** |

**Status**

| Use | Colour | Needs | On, and measured |
|---|---|---|---|
| Neutral text | `color-status-neutral-text` | 4.5 | status-neutral-background **6.42**, status-neutral-background-subtle **7.44**, surface-raised **7.77**, surface-page **7.44** |
| Neutral icon | `color-status-neutral-icon` | 3 | status-neutral-background **4.96**, status-neutral-background-subtle **5.75**, surface-raised **6.00**, surface-page **5.75** |
| Info text | `color-status-info-text` | 4.5 | status-info-background **6.70**, status-info-background-subtle **7.43**, surface-raised **8.11**, surface-page **7.76** |
| Info icon | `color-status-info-icon` | 3 | status-info-background **5.18**, status-info-background-subtle **5.75**, surface-raised **6.27**, surface-page **6.00** |
| Success text | `color-status-success-text` | 4.5 | status-success-background **6.20**, status-success-background-subtle **6.82**, surface-raised **7.39**, surface-page **7.07** |
| Success icon | `color-status-success-icon` | 3 | status-success-background **4.76**, status-success-background-subtle **5.23**, surface-raised **5.67**, surface-page **5.43** |
| Warning text | `color-status-warning-text` | 4.5 | status-warning-background **6.50**, status-warning-background-subtle **7.22**, surface-raised **7.89**, surface-page **7.56** |
| Warning icon | `color-status-warning-icon` | 3 | status-warning-background **3.32**, status-warning-background-subtle **3.69**, surface-raised **4.03**, surface-page **3.86** |
| Danger text | `color-status-danger-text` | 4.5 | status-danger-background **6.94**, status-danger-background-subtle **7.75**, surface-raised **8.48**, surface-page **8.13** |
| Danger icon | `color-status-danger-icon` | 3 | status-danger-background **5.42**, status-danger-background-subtle **6.05**, surface-raised **6.62**, surface-page **6.34** |

**Coverage**

| Use | Colour | Needs | On, and measured |
|---|---|---|---|
| Covered word | `color-coverage-covered-text` | 4.5 | surface-raised **7.39**, coverage-covered-background **6.20** |
| Covered bar or line | `color-coverage-covered-bar` | 3 | surface-raised **5.67**, coverage-covered-background **4.76** |
| Covered icon | `color-coverage-covered-icon` | 3 | surface-raised **5.67**, coverage-covered-background **4.76** |
| Short word | `color-coverage-short-text` | 4.5 | surface-raised **7.89**, coverage-short-background **6.50** |
| Short bar or line | `color-coverage-short-bar` | 3 | surface-raised **4.03**, coverage-short-background **3.32** |
| Short icon | `color-coverage-short-icon` | 3 | surface-raised **4.03**, coverage-short-background **3.32** |
| Critical word | `color-coverage-critical-text` | 4.5 | surface-raised **8.48**, coverage-critical-background **6.94** |
| Critical bar or line | `color-coverage-critical-bar` | 3 | surface-raised **6.62**, coverage-critical-background **5.42** |
| Critical icon | `color-coverage-critical-icon` | 3 | surface-raised **6.62**, coverage-critical-background **5.42** |
| Not measured word | `color-coverage-not-measured-text` | 4.5 | surface-raised **7.77**, coverage-not-measured-background **6.42** |
| Not measured bar or line | `color-coverage-not-measured-bar` | 3 | surface-raised **3.95**, coverage-not-measured-background **3.26** |
| Not measured icon | `color-coverage-not-measured-icon` | 3 | surface-raised **6.00**, coverage-not-measured-background **4.96** |
| Not scheduled word | `color-coverage-not-scheduled-text` | 4.5 | surface-raised **7.77**, coverage-not-scheduled-background **7.44** |
| Not scheduled bar or line | `color-coverage-not-scheduled-bar` | 3 | surface-raised **3.95**, coverage-not-scheduled-background **3.78** |

**Shifts**

| Use | Colour | Needs | On, and measured |
|---|---|---|---|
| Published, time | `color-shift-published-text` | 4.5 | shift-published-background-default **15.29**, shift-published-background-hover **13.77** |
| Published, second line | `color-shift-published-text-secondary` | 4.5 | shift-published-background-default **5.50**, shift-published-background-hover **4.96** |
| Draft, time | `color-shift-draft-text` | 4.5 | shift-draft-background-default **16.67**, shift-draft-background-hover **15.97** |
| Draft, second line | `color-shift-draft-text-secondary` | 4.5 | shift-draft-background-default **6.00**, shift-draft-background-hover **5.75** |
| Removed text | `color-shift-removed-text` | 4.5 | shift-draft-background-default **6.00**, shift-draft-background-hover **5.75** |
| Locked text | `color-shift-locked-text` | 4.5 | shift-locked-background **5.75** |
| Problem that blocks, word | `color-shift-problem-text-blocks` | 4.5 | shift-published-background-default **7.78**, shift-published-background-hover **7.01**, shift-draft-background-default **8.48**, shift-draft-background-hover **8.13**, shift-locked-background **8.13** |
| Problem that blocks, icon | `color-shift-problem-icon-blocks` | 3 | shift-published-background-default **6.07**, shift-published-background-hover **5.47**, shift-draft-background-default **6.62**, shift-draft-background-hover **6.34**, shift-locked-background **6.34** |
| Problem that warns, word | `color-shift-problem-text-warns` | 4.5 | shift-published-background-default **7.23**, shift-published-background-hover **6.52**, shift-draft-background-default **7.89**, shift-draft-background-hover **7.56**, shift-locked-background **7.56** |
| Problem that warns, icon | `color-shift-problem-icon-warns` | 3 | shift-published-background-default **5.60**, shift-published-background-hover **5.04**, shift-draft-background-default **6.11**, shift-draft-background-hover **5.85**, shift-locked-background **5.85** |
| Selected outline | `color-shift-selected-border` | 3 | shift-published-background-default **5.75**, shift-published-background-hover **5.18**, shift-draft-background-default **6.27**, shift-draft-background-hover **6.00** |
| Selected check | `color-shift-selected-icon` | 3 | shift-published-background-default **5.75**, shift-published-background-hover **5.18**, shift-draft-background-default **6.27**, shift-draft-background-hover **6.00** |

**Schedule and dragging**

| Use | Colour | Needs | On, and measured |
|---|---|---|---|
| Today's date | `color-schedule-today-text` | 4.5 | schedule-today-marker **6.27** |
| Group name | `color-text-primary` | 4.5 | schedule-group-background **15.97** |
| Group support text | `color-text-secondary` | 4.5 | schedule-group-background **5.75** |
| Valid target outline | `color-drag-target-border` | 3 | drag-target-background **5.75**, surface-raised **6.27** |
| Reason on an invalid cell | `color-status-danger-text` | 4.5 | surface-raised **8.48** |
| Outline of the gap left behind | `color-drag-origin-border` | 3 | surface-raised **3.95** |
| Drop line | `color-drag-drop-line` | 3 | surface-raised **6.27** |
| Text of the shift left behind (inactive, held to 3:1) | `color-text-disabled` | 3 | shift-draft-background-default **3.95** |

**Charts and print**

| Use | Colour | Needs | On, and measured |
|---|---|---|---|
| Series, main | `color-chart-series-main` | 3 | surface-raised **6.27** |
| Series, compare | `color-chart-series-compare` | 3 | surface-raised **3.95** |
| Series, extra | `color-chart-series-extra` | 3 | surface-raised **13.41** |
| Axis text | `color-chart-axis` | 4.5 | surface-raised **6.00** |
| Target line | `color-chart-target` | 3 | surface-raised **13.16** |
| Number of empty places | `color-chart-empty-text` | 4.5 | status-warning-border **8.98** |
| Printed text | `color-print-text` | 4.5 | print-background **16.67** |
| Printed line | `color-print-line` | 3 | print-background **3.95** |

**Positions**

| Use | Colour | Needs | On, and measured |
|---|---|---|---|
| Teal dot | `color-position-teal-dot` | 3 | surface-raised **4.88**, surface-page **4.68**, surface-signed-out **4.88**, surface-signed-out-panel **4.64**, surface-sunken **4.03**, shift-published-background-default **4.48**, shift-published-background-hover **4.03**, shift-draft-background-default **4.88**, shift-draft-background-hover **4.68**, shift-locked-background **4.68**, position-teal-background **4.32** |
| Teal tag text | `color-position-teal-text` | 4.5 | position-teal-background **11.81** |
| Violet dot | `color-position-violet-dot` | 3 | surface-raised **4.78**, surface-page **4.57**, surface-signed-out **4.78**, surface-signed-out-panel **4.54**, surface-sunken **3.95**, shift-published-background-default **4.38**, shift-published-background-hover **3.95**, shift-draft-background-default **4.78**, shift-draft-background-hover **4.57**, shift-locked-background **4.57**, position-violet-background **4.17** |
| Violet tag text | `color-position-violet-text` | 4.5 | position-violet-background **12.23** |
| Brown dot | `color-position-brown-dot` | 3 | surface-raised **11.08**, surface-page **10.61**, surface-signed-out **11.08**, surface-signed-out-panel **10.52**, surface-sunken **9.15**, shift-published-background-default **10.16**, shift-published-background-hover **9.15**, shift-draft-background-default **11.08**, shift-draft-background-hover **10.61**, shift-locked-background **10.61**, position-brown-background **9.68** |
| Brown tag text | `color-position-brown-text` | 4.5 | position-brown-background **12.11** |
| Magenta dot | `color-position-magenta-dot` | 3 | surface-raised **4.82**, surface-page **4.62**, surface-signed-out **4.82**, surface-signed-out-panel **4.58**, surface-sunken **3.99**, shift-published-background-default **4.42**, shift-published-background-hover **3.99**, shift-draft-background-default **4.82**, shift-draft-background-hover **4.62**, shift-locked-background **4.62**, position-magenta-background **4.20** |
| Magenta tag text | `color-position-magenta-text` | 4.5 | position-magenta-background **12.33** |
| Petrol dot | `color-position-petrol-dot` | 3 | surface-raised **9.80**, surface-page **9.39**, surface-signed-out **9.80**, surface-signed-out-panel **9.31**, surface-sunken **8.10**, shift-published-background-default **8.99**, shift-published-background-hover **8.10**, shift-draft-background-default **9.80**, shift-draft-background-hover **9.39**, shift-locked-background **9.39**, position-petrol-background **8.65** |
| Petrol tag text | `color-position-petrol-text` | 4.5 | position-petrol-background **11.86** |
| Sky dot | `color-position-sky-dot` | 3 | surface-raised **4.55**, surface-page **4.36**, surface-signed-out **4.55**, surface-signed-out-panel **4.32**, surface-sunken **3.76**, shift-published-background-default **4.17**, shift-published-background-hover **3.76**, shift-draft-background-default **4.55**, shift-draft-background-hover **4.36**, shift-locked-background **4.36**, position-sky-background **4.01** |
| Sky tag text | `color-position-sky-text` | 4.5 | position-sky-background **11.89** |
| Graphite dot | `color-position-graphite-dot` | 3 | surface-raised **7.13**, surface-page **6.83**, surface-signed-out **7.13**, surface-signed-out-panel **6.77**, surface-sunken **5.89**, shift-published-background-default **6.53**, shift-published-background-hover **5.89**, shift-draft-background-default **7.13**, shift-draft-background-hover **6.83**, shift-locked-background **6.83**, position-graphite-background **6.25** |
| Graphite tag text | `color-position-graphite-text` | 4.5 | position-graphite-background **11.96** |
| Orchid dot | `color-position-orchid-dot` | 3 | surface-raised **6.18**, surface-page **5.92**, surface-signed-out **6.18**, surface-signed-out-panel **5.87**, surface-sunken **5.10**, shift-published-background-default **5.66**, shift-published-background-hover **5.10**, shift-draft-background-default **6.18**, shift-draft-background-hover **5.92**, shift-locked-background **5.92**, position-orchid-background **5.38** |
| Orchid tag text | `color-position-orchid-text` | 4.5 | position-orchid-background **12.30** |
| Plum dot | `color-position-plum-dot` | 3 | surface-raised **12.58**, surface-page **12.05**, surface-signed-out **12.58**, surface-signed-out-panel **11.95**, surface-sunken **10.39**, shift-published-background-default **11.53**, shift-published-background-hover **10.39**, shift-draft-background-default **12.58**, shift-draft-background-hover **12.05**, shift-locked-background **12.05**, position-plum-background **10.94** |
| Plum tag text | `color-position-plum-text` | 4.5 | position-plum-background **12.32** |
| Grape dot | `color-position-grape-dot` | 3 | surface-raised **12.88**, surface-page **12.33**, surface-signed-out **12.88**, surface-signed-out-panel **12.23**, surface-sunken **10.64**, shift-published-background-default **11.81**, shift-published-background-hover **10.64**, shift-draft-background-default **12.88**, shift-draft-background-hover **12.33**, shift-locked-background **12.33**, position-grape-background **11.24** |
| Grape tag text | `color-position-grape-text` | 4.5 | position-grape-background **12.26** |

**Under 3:1 on purpose**

Chosen by the designer, knowing the cost (decision 108). These don't meet WCAG 1.4.11, and nothing else may join them without a decision of its own.

| Use | Colour | On, and measured |
|---|---|---|
| Field, checkbox and radio outline | `color-field-border-default` | surface-raised **1.44**, surface-page **1.37**, surface-signed-out **1.44**, surface-signed-out-panel **1.36**, field-background-read-only **1.37**, status-warning-background-subtle **1.31** |
| Field outline, hover | `color-field-border-hover` | surface-raised **2.57**, surface-page **2.46**, surface-signed-out **2.57**, surface-signed-out-panel **2.44** |

Decorative lines (dividers, day lines, banner borders, hatching) are left out, because nothing depends on seeing them.

## 2. Typography

Geist for everything (decision 111). Four groups, each in bold 700, semibold 600, medium 500 and regular 400. A token is the group, size and weight: `type-body-md-medium`.

Two exceptions, each one label: `type-provider-google-medium` is Google Sans Medium 14/20, which Google requires on its sign-in button, and `type-provider-microsoft-semibold` is Segoe UI Semibold 15, as Microsoft draws its button, falling back to the system font where there is no Segoe UI, as Microsoft's own Fluent 2 does. Google Sans is self-hosted and loads only on the sign-in and sign-up pages, from Release 1, when the pair arrives (PRD D34). Segoe UI is never served. Emails use the reader's system font (components.md, section 45).

| Token, plus a weight | Size / line height | Letter spacing | Touch | Use |
|---|---|---|---|---|
| `type-display-lg-*` | 40/48 | -0.8 px | Same | A large headline outside a card. Rare. Signed-out cards use `type-heading-lg-medium`. |
| `type-display-md-*` | 32/40 | -0.64 px | Same | One large figure, such as a dashboard total. |
| `type-heading-lg-*` | 24/32 | -0.36 px | Same | Page title outside the schedule. |
| `type-heading-md-*` | 20/28 | -0.2 px | Same | Dialog and panel title, section title, page title on the schedule. |
| `type-heading-sm-*` | 16/24 | -0.08 px | Same | Card title, empty state title, group title. |
| `type-body-lg-*` | 16/24 | 0 px | Same | Reading text and phone text. |
| `type-body-md-*` | 14/20 | 0 px | 16/24 | Default interface text: buttons, fields, dialogs. |
| `type-body-sm-*` | 13/20 | 0 px | 14/20 | Dense text: tables, worker names, menus on the schedule. |
| `type-caption-md-*` | 11/16 | 0 px | Same | Help text and field messages, badges, support lines, table headers, group and list headings, coverage words, the reason under a disabled button, initials in a small avatar, and phone tab bar labels. The smallest size on screen. |
| `type-provider-google-*` | 14/20 | 0 px | Same | Label of the Sign in with Google button: Google Sans Medium 14/20, as Google requires. Medium only. Same for touch. |
| `type-provider-microsoft-*` | 15/20 | 0 px | Same | Label of the Sign in with Microsoft button: Segoe UI Semibold 15, as Microsoft draws it, or the system font where there is no Segoe UI. Semibold only. Same for touch. |
| `type-schedule-time` | 13/16, weight 500 | 0 px | Same | Time on a shift in 24-hour format. Tabular. Same size for touch, because the day column is fixed. |
| `type-schedule-time-compact` | 12/16, weight 500 | 0 px | Same | Time on a shift in 12-hour format, which is longer. Tabular. |
| `type-schedule-detail` | 12/16, weight 500 | 0 px | Same | Problem word, count and month line on a shift. |
| `type-schedule-support` | 12/16, weight 400 | 0 px | Same | Position and next-day mark on a shift: lighter than the time, so the time is read first. |

- **Weight by job.** Medium for titles, names, times, buttons, labels, the text in a form field and anything selected. Regular for reading. Size and colour rank the text, not weight, so a title is larger and support text is `color-text-secondary`. Semibold and bold stay in the scale, but no screen uses semibold (decision 113).
- **Tabular** for every time, hour total, count, date and table column of numbers. Geist's digits are proportional by default. Switched on, digits of one weight are all the same width, but a heavier weight is a little wider: 0.6 em at 400, 0.612 at 500, 0.624 at 600 and 0.636 at 700. So keep one weight down a column, or align its numbers to the end.
- **11 px is the smallest text on screen**, and only captions use it: badges, support lines, table headers, group and list headings, coverage words, "4 more" in a month cell, initials in a small avatar, and phone tab bar labels. Everything else is 12 px or larger. What a form says to someone is never a caption: help, messages, the description under a checkbox, radio or switch, and the reason or status under a button are `type-body-sm-regular`, 13 and 14 on a phone (decision 71). Print goes down to 10.
- **Wrap.** Headings use `text-wrap: balance` and paragraphs `text-wrap: pretty`.
- **Glyphs.** Curly quotes and apostrophes, an en dash in number ranges, one ellipsis character.
- Text is antialiased: `-webkit-font-smoothing: antialiased`.
- Labels inside buttons and badges are centred in their line box. `text-box` trimming waits until the badge and button paddings are worked out for it.
- Use weight for emphasis, never italic. Geist has an italic, but we don't load it. The root sets `font-synthesis: none`, so an `<em>` or pasted italic shows upright instead of a slant the browser fakes.

## 3. Spacing

A scale based on 4, with 2 and 6 for dense parts. Semantic names say **gap** (between things) or **inset** (edge to content).

Scale: 0, 2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48, 64 px.

| Token | Comfortable | Compact | Touch | Use |
|---|---|---|---|---|
| `space-gap-none` | 0 | 0 | 0 | No gap. |
| `space-gap-tiny` | 2 | 2 | 2 | Between a bar and its label. |
| `space-gap-tight` | 4 | 4 | 4 | Icon to text in small parts. Between stacked shifts. Between a popover and its trigger, and between the characters of a one-time code. |
| `space-gap-close` | 8 | 8 | 8 | Between buttons. Icon to text in rows. |
| `space-gap-related` | 12 | 12 | 12 | Between parts of one group. |
| `space-gap-group` | 16 | 16 | 16 | Between groups inside a card. |
| `space-gap-section` | 24 | 24 | 24 | Between sections on a page. |
| `space-gap-region` | 40 | 40 | 40 | Between the main regions of a form or report. |
| `space-gap-icon` | 8 | 6 | 8 | Icon to label inside buttons, fields and menu items. |
| `space-gap-field` | 6 | 4 | 6 | Label to field, and field to message. |
| `space-gap-form` | 20 | 16 | 20 | Between two fields in a form. |
| `space-inset-page` | 24 | 16 | 16 | Page edge to content. |
| `space-inset-card` | 20 | 16 | 16 | Card or popover edge to content. |
| `space-inset-panel` | 24 | 20 | 16 | Side panel and phone sheet edge to content. |
| `space-inset-dialog` | 24 | 24 | 20 | Dialog edge to content. |
| `space-inset-control` | 16 | 12 | 16 | Left and right inside a button. |
| `space-inset-control-icon-side` | 12 | 8 | 12 | Button edge on the side that has an icon. |
| `space-inset-field` | 12 | 8 | 12 | Left and right inside a field. |
| `space-inset-table-cell` | 16 | 12 | 16 | Left and right inside a table cell. |
| `space-inset-list-row` | 16 | 12 | 16 | Left and right inside a list row. |
| `space-inset-menu` | 4 | 4 | 4 | Menu edge to its items. |
| `space-inset-menu-item` | 12 | 8 | 16 | Left and right inside a menu item. |
| `space-inset-banner` | 16 | 12 | 16 | Banner edge to content. |
| `space-inset-badge` | 8 | 8 | 8 | Left and right inside a badge or tag. |
| `space-inset-tooltip` | 8 | 8 | 8 | Tooltip edge to text, all sides. |
| `space-inset-shift-x` | 8 | 8 | 8 | Left and right inside a shift, its outline included. |
| `space-inset-shift-y` | 4 | 4 | 8 | Top and bottom inside a shift, its outline included. |
| `space-inset-cell` | 4 | 4 | 4 | Schedule cell edge to its shifts. Holds the focus ring. |

More space between groups than inside them. If two gaps look equal but mean different things, use the next token up for the outer one.

## 4. Corner radius

Scale: 0, 2, 4, 6, 8, 12 px, and 999 for round ends.

| Token | Value | Use |
|---|---|---|
| `radius-card` | 12 | Cards, the schedule frame and tables. |
| `radius-control` | 6 | Buttons, fields and segmented controls. |
| `radius-control-small` | 6 | Small controls. The same as radius-control since 19 Dec 2026, kept so small controls can change alone. |
| `radius-shift` | 8 | Shift. Equals the frame corner of 12 less the 4 px cell inset, so the corners nest. |
| `radius-checkbox` | 4 | Checkbox. |
| `radius-badge` | 6 | Status badge. |
| `radius-pill` | 999 | Position tag, count, avatar, radio, switch and today marker. |
| `radius-menu` | 12 | Menus, select lists and popovers. |
| `radius-menu-item` | 8 | Menu items: menu corner less the menu inset. |
| `radius-dialog` | 12 | Dialogs, and the top corners of a phone sheet. |
| `radius-panel` | 12 | Inner corners of a side panel. |
| `radius-banner` | 6 | Banners, toasts and field checks. |
| `radius-tooltip` | 6 | Tooltip. |
| `radius-coverage-bar` | 2 | Coverage bar segments. |
| `radius-inline-focus` | 2 | Corners on inline text: the focus ring on a link or a sortable column header, and the active part of a time field. |

**Nested corners.** Inner corner equals outer corner less the space between them. The schedule frame is 12 and cells are inset by 4, so shifts are 8. A menu is 12 with a 4 inset, so its items are 8.

## 5. Shadows

Depth has four levels. Each level pairs a surface with a shadow.

| Level | Surface | Shadow | Corner |
|---|---|---|---|
| Frame | `color-surface-page`: the navigation and the window's edge, from `breakpoint-grid`. The page is a Raised sheet on it (decision 88). `color-surface-sunken` for wells. Signed-out pages: `color-surface-signed-out`, with `color-surface-signed-out-panel` for the day panel | None | None |
| Raised | `color-surface-raised` | `shadow-raised` | `radius-card` |
| Overlay | `color-surface-overlay` | `shadow-overlay`, or `shadow-dialog` for dialogs, panels and sheets | `radius-menu` for menus, select lists and popovers; `radius-banner` for toasts; `radius-tooltip` for tooltips; `radius-dialog` for dialogs and the top of phone sheets; `radius-panel` for side panels |
| Dragged | The shift itself | `shadow-dragged` | `radius-shift` |

Each row is a preset: the container that sets a level takes its fill, shadow and corner together, never one alone (decision 55). Rows and headers inside it reuse the fill only. Tooltip is the one overlay on its own fill, `color-tooltip-background`.

| Token | Value | Use |
|---|---|---|
| `shadow-raised` | 0 0 0 1, slate 950 at 8%<br>0 1 2 0, slate 950 at 4% | Cards, the schedule frame and tables, on the page. |
| `shadow-thumb` | 0 0 0 1, slate 950 at 8%<br>0 1 2 0, slate 950 at 4% | Selected segment and switch thumb. |
| `shadow-overlay` | 0 0 0 1, slate 950 at 8%<br>0 4 8 -4, slate 950 at 4%<br>0 16 24 -8, slate 950 at 6% | Menus, select lists, popovers, tooltips and toasts. |
| `shadow-dialog` | 0 0 0 1, slate 950 at 8%<br>0 0 16 0, slate 950 at 6%<br>0 8 16 -4, slate 950 at 4%<br>0 24 32 -8, slate 950 at 6% | Dialogs, side panels and phone sheets. |
| `shadow-dragged` | 0 0 0 1, slate 950 at 8%<br>0 4 8 0, slate 950 at 8%<br>0 16 40 0, slate 950 at 16% | A shift while it is being dragged. |
| `shadow-sticky-edge` | 2 0 6 0, slate 950 at 8% | Right edge of the sticky name column while the grid is scrolled sideways. |

- Shifts, cells, badges and fields stay flat. Only the frame around them is raised.
- Never put a raised card inside another. Use a divider or space.
- Shadows are slate 950 at low opacity, never pure black.
- Every depth starts with a 1 px hairline ring at 8%, so a white edge holds on white and on the page. The ring is the edge; the drops under it are faint and pulled in by a negative spread, so they read as lift and never as a cloud round the surface.
- Use the lowest level that still reads as lifted. One depth token per element; the focus ring is added on top of it.
- A dragged shift is the one place depth carries meaning, so `shadow-dragged` stays firm (decision 53).
- `shadow-sticky-edge` is the one sideways shadow: the sticky name column casts it over the days that scroll under it.

## 6. Size

Control heights, icons, rows and overlays. Schedule sizes are in section 14 and page layout in section 11.

| Token | Comfortable | Compact | Touch | Use |
|---|---|---|---|---|
| `size-control-default` | 40 | 32 | 44 | Height of buttons, fields, selects and segmented controls. |
| `size-control-small` | 32 | 28 | 44 | Height of a control inside a row or banner. |
| `size-control-target-min` | 24 | 24 | 44 | Smallest area that takes a click or tap. A smaller mark gets an invisible area around it. |
| `size-checkbox-box` | 20 | 16 | 24 | Checkbox and radio box, width and height. |
| `size-switch-width` | 40 | 32 | 52 | Switch track width. |
| `size-switch-height` | 24 | 20 | 32 | Switch track height. |
| `size-icon-small` | 16 | 16 | 16 | Icon inside a badge, a shift or a caption line. Weight 500, see Iconography. |
| `size-icon-default` | 20 | 20 | 24 | Icon in buttons, fields, menus and navigation. |
| `size-icon-large` | 24 | 24 | 24 | Icon in a banner title or phone tab bar. |
| `size-icon-display` | 40 | 40 | 40 | Icon above an empty state title. |
| `size-dot-position` | 8 | 8 | 8 | Position dot, width and height. |
| `size-avatar-small` | 24 | 24 | 24 | Avatar in a schedule row or table cell. |
| `size-avatar-default` | 32 | 28 | 40 | Avatar in a list row or menu. |
| `size-avatar-large` | 56 | 56 | 56 | Avatar on a profile. |
| `size-row-table` | 48 | 36 | 56 | Table row and its header. |
| `size-row-list` | 56 | 44 | 64 | Smallest list row. |
| `size-row-menu-item` | 36 | 32 | 48 | Menu and select option. |
| `size-row-nav-item` | 36 | 36 | 48 | Navigation item. |
| `size-row-tab` | 40 | 36 | 48 | Tab. |
| `size-dialog-small` | 400 | 400 | 400 | Width of a confirm dialog, and of the signed-out card for sign-in and the second step. |
| `size-dialog-default` | 560 | 560 | 560 | Width of a dialog with a form. |
| `size-dialog-large` | 800 | 800 | 800 | Width of a dialog with a list, such as the publish summary. |
| `size-panel-default` | 480 | 480 | 480 | Side panel width. |
| `size-panel-wide` | 560 | 560 | 560 | Side panel with two columns of fields. |
| `size-menu-min` | 180 | 180 | 180 | Narrowest menu or popover. |
| `size-menu-max` | 320 | 320 | 320 | Widest menu, select list and popover, and the width of a popover with a form. |
| `size-tooltip-max` | 320 | 320 | 320 | Widest tooltip. Holds the shift summary at 13 px in four lines. |
| `size-toast-width` | 360 | 360 | 360 | Toast width. On a phone it fills the width less the page inset. |

- **Targets.** 24 by 24 at least with a mouse, 44 by 44 with a finger (PRD 18.6 NFR-A11Y-04). A small mark, such as a checkbox, gets an invisible area up to `size-control-target-min`. On touch, two targets never overlap.
- **Small controls on touch** are 44 high too. There is no small touch size.
- **Fixed numbers that are not tokens.** Each is used once, in one component, and that component's spec gives the number. If a second component needs one, it becomes a token.

| Value | Where |
|---|---|
| 96 and 112 | Smallest time box width, 24-hour and 12-hour, in the shift time field. The box grows with its text |
| 6 px | How far the today pill reaches to the left of the date, in the day header. It is the pill's own side padding, so dates stay in line with days that have no pill |
| 6 px | Narrowest window in the coverage strip, so a short window still shows a bar and one full hatch period |
| 10 px | List row inset above and below. With a 20 px title line and a 16 px second line it makes the 56 px row |
| 400 | Widest empty state, and the error, no permission and not found pages built on its layout, so a centred sentence stays easy to read |
| 36 by 4 | Handle at the top of a phone sheet. A mark only, hidden from screen readers, because Cancel does the same, so it has no target size |
| 44 wide | Navigation item in the icon rail, as high as in the open version, 48 on touch. The navigation's side inset is worked out from it |
| 10 px | Side inset of the navigation, open and as a rail, so icons don't move when it opens or closes (app shell) |
| 1 px | Width of the caret in the one-time code field |
| 1 s | One blink of the caret in the one-time code field, as the browser's own caret blinks. Still with reduced motion |
| 52 | Tallest a code box grows, in the one-time code field. It is square until then |
| 70% less 400, up to 240 | How far down the page a signed-out card's title starts, from `breakpoint-grid`: 160 on an 800 page, and never less than `space-gap-region` (app shell) |
| 40 | Longest email address, in characters, that a signed-out card's line keeps in one piece (app shell) |
| 2 s | How long "Copied" shows on a copy button, in the error state. Its only user, so it stays a fixed number and not a duration token |
| 4 px | Above and below the row of the offline strip. With a small control of 32 it makes a 40 px strip, as tall as a default control |
| 1.1 | How far the switch thumb stretches while pressed: 2 px at comfortable density. Not with reduced motion (switch) |
| 6 px | Gap between a tooltip and its trigger: more than the 4 px the focus ring reaches out, so a tooltip opened by keyboard focus never covers the ring (tooltip) |
| 2 px | Height of the thin progress line, drawn over an edge so it takes no space (skeleton) |
| A third | Width of the moving part of the thin progress line, as a share of the area it crosses (skeleton) |
| 2 s | How long the connection must be gone before the offline strip appears |
| 40 and 41 | Heights of the Sign in with Google and Sign in with Microsoft buttons, as each company draws them. On touch an invisible area makes the target 44 (button) |
| 12, 10 and 12 | Sign in with Google: start edge to the G, G to the label, and the least space after the label. Set by Google (button) |
| 12, 12 and 12 | Sign in with Microsoft: inside the border to the logo, logo to the label, and the least space after the label. Set by Microsoft (button) |
| 20 and 19 | The Google G and the Microsoft logo, width and height, from each company's official file (button) |
| 5 min | How recently a session must have been used for its row to say "Active now" (session row) |
| 600 | Widest column of an email. Below it the email fills the screen less 16 px each side (email message) |

## 7. Duration

| Token | Full motion, ms | Reduced motion, ms | Use |
|---|---|---|---|
| `duration-hover` | 120 | 120 | Background or border colour change under the pointer. |
| `duration-press` | 100 | 0 | Scale on press. |
| `duration-menu-open` | 160 | 100 | Menu, select list or popover opening. |
| `duration-menu-close` | 120 | 100 | The same, closing. |
| `duration-tooltip-open` | 120 | 100 | Tooltip fade. |
| `duration-tooltip-delay` | 500 | 500 | Wait before the first tooltip. The next one is instant. |
| `duration-dialog-open` | 200 | 120 | Dialog and scrim opening. |
| `duration-dialog-close` | 160 | 120 | The same, closing. |
| `duration-panel-open` | 280 | 120 | Side panel or phone sheet sliding in. |
| `duration-panel-close` | 200 | 120 | The same, sliding out. |
| `duration-toast-enter` | 240 | 120 | Toast arriving. |
| `duration-toast-exit` | 160 | 120 | Toast leaving. |
| `duration-toast-visible` | 6000 | 6000 | How long a toast stays, paused while it is hovered or focused. Also how long the offline strip says it is back online. |
| `duration-toggle` | 160 | 0 | Switch thumb and segmented control thumb moving. |
| `duration-drag-settle` | 200 | 0 | Shift settling into its new cell, or returning. |
| `duration-reveal` | 200 | 120 | Rows fading in as a group opens. |
| `duration-progress` | 280 | 0 | A progress bar growing to a new amount after a press. From where it is on screen. With reduced motion it changes at once. |
| `duration-spinner-turn` | 600 | 1200 | One turn of a spinner, and one pass of the thin progress line. |
| `duration-skeleton-pulse` | 1200 | 0 | One pulse of a skeleton. 0 means it stays still. |
| `duration-code-right` | 240 | 240 | How long a right code stays green before the next page. Nothing moves in it, so it stays with reduced motion. |
| `duration-card-change` | 200 | 120 | One signed-out card giving way to the next. |
| `duration-day-now` | 280 | 0 | The now line running down the signed-out day to the time, once, as the first page of a visit opens. |

- Nothing in daily use is over 300 ms.
- **Keyboard actions don't animate.** When an action starts from the keyboard, every duration is 0. This covers arrow keys in the schedule, shortcuts, Enter on a menu, and tabs changed with arrow keys. One thing does move from the keyboard, because it happens once or twice a sign-in: one signed-out card giving way to the next (decision 60). Typing never moves anything, a code included (decision 63). A message that opens is the form's answer, not the key press, so what sits under it slides down even when Enter sent the form (decision 65). Our wrappers mark an overlay or segmented control changed from the keyboard with `data-keyboard`, and Tooltip uses Base UI's `data-instant` (components.md, shared rules).
- Exits are shorter than entrances.
- Use CSS transitions, so a change of mind reverses smoothly from where it is. Keep keyframes for the spinner, the skeleton, the caret and the thin progress line.
- Hover changes sit inside `@media (hover: hover) and (pointer: fine)`.
- Animate `transform`, `opacity` and colours only. Never width, height or position. Except Sonner, which animates a toast stack's height and turns off all toast motion under reduced motion. Both are accepted, because Sonner is the chosen library.

**Scale and distance**

| Token | Full motion | Reduced motion | Use |
|---|---|---|---|
| `motion-scale-press` | 0.98 | 1 | Buttons and shifts while pressed. |
| `motion-scale-open` | 0.97 | 1 | Starting scale of a menu, popover or dialog. |
| `motion-scale-dragged` | 1.02 | 1 | A shift while it is being dragged. |
| `motion-offset-open` | 4 | 0 | Distance a menu or popover travels from its trigger as it opens. |
| `motion-offset-card` | 12 | 0 | Distance a signed-out card travels as it arrives. It leaves by half of it. |

**Named movements.** Menus, lists and popovers scale in from their trigger (origin-aware, using Base UI's `--transform-origin`). Dialogs scale in from the centre. Side panels slide in from the right and sheets from the bottom. Skeletons pulse. Dragged shifts follow the pointer exactly, with no easing. A signed-out card arrives from the way the person is going (decision 60). On one, a message that opens is uncovered from its top edge as the rows under it slide down, at the same rate, so neither shows through the other (decision 65).

**Reduced motion.** Movement and scaling stop. Opacity and colour still change, with the shorter times above. A spinner keeps turning, slowly, because a still spinner looks broken, and so does the thin progress line.

## 8. Easing

| Token | Value | Use |
|---|---|---|
| `ease-feedback` | 0.23, 1, 0.32, 1 | Hover, press and toggles. |
| `ease-enter` | 0.23, 1, 0.32, 1 | Anything appearing. |
| `ease-exit` | 0.23, 1, 0.32, 1 | Anything leaving. Ease-out too, only shorter. |
| `ease-move` | 0.77, 0, 0.175, 1 | Something already on screen changing place. |
| `ease-slide` | 0.32, 0.72, 0, 1 | Side panels and phone sheets. |
| `ease-constant` | 0, 0, 1, 1 | Spinners and the thin progress line. |

There is no ease-in anywhere. It starts slowly, so the product would feel late.

## 9. Z-index

The app root has `isolation: isolate`, as Base UI recommends, and the schedule frame has it too. So schedule numbers only compete with each other, and overlays are always above the page.

| Token | Value | Use |
|---|---|---|
| `z-grid-cell` | 0 | Schedule cells. |
| `z-grid-shift` | 1 | Shifts. |
| `z-grid-shift-active` | 2 | Hovered, focused or selected shift, so its ring is never covered. |
| `z-grid-group` | 10 | Sticky group row. |
| `z-grid-name-column` | 20 | Sticky name column. |
| `z-grid-day-header` | 30 | Sticky day header and coverage strip. |
| `z-grid-corner` | 40 | Corner where the name column and day header meet. |
| `z-page-header` | 100 | Page header, toolbar, bulk bar and the offline strip. |
| `z-nav` | 110 | Side navigation and phone tab bar. |
| `z-panel` | 200 | Side panel and its scrim. |
| `z-dialog` | 300 | Dialog, phone sheet and their scrim. |
| `z-menu` | 400 | Menus, select lists and popovers, which can open from a dialog. |
| `z-dragged` | 450 | A shift being dragged. |
| `z-toast` | 500 | Toasts. |
| `z-tooltip` | 600 | Tooltips. |
| `z-skip-link` | 700 | Skip to content link when focused. |

Headers and columns that stick must never fully hide the focused shift (WCAG 2.4.11). Set `scroll-margin` on cells to the height of the sticky header and the width of the name column.

## 10. Border and focus ring

| Token | Value | Use |
|---|---|---|
| `border-width-hairline` | 1 | Day lines, row lines and dividers. |
| `border-width-control` | 1 | Outline of fields and secondary buttons. |
| `border-width-shift` | 1 | Outline of a draft. |
| `border-width-selected` | 2 | Outline of a selected item, inside its edge. |
| `border-width-error` | 2 | Outline of a field with an error. |
| `border-width-focus` | 2 | Each line of the focus ring. |
| `border-width-marker` | 3 | Bar under the current tab. |
| `border-offset-focus` | 2 | Space between a control and the dark line. The white line fills it. |
| `border-offset-focus-inset` | -4 | Used where a ring outside would be cut off, such as an empty schedule cell. The dark line sits inside the edge. |
| `border-style-confirmed` | solid | Lines of anything confirmed or published. |
| `border-style-unconfirmed` | dashed | Lines of what is not there yet: not scheduled yet, estimated figures, and the gap a lifted shift leaves behind. Not drafts, since decision 94. |

**The focus ring has two lines:** 2 px of white touching the control, then 2 px of near-black slate. In CSS: `box-shadow: 0 0 0 2px var(--color-focus-gap), 0 0 0 4px var(--color-focus-ring)`, plus `outline: 2px solid transparent` so Windows high contrast mode still draws one. Show it on `:focus-visible` only.

| Focus on | What makes it visible | Measured |
|---|---|---|
| White card | The dark line against the background | 16.67 |
| Page, slate 50 | The dark line against the background | 15.97 |
| Published shift, blue 50 | The dark line against the background | 15.29 |
| Cobalt button | The white line against the button, then the dark line against the page | 6.27, then 15.97 |
| Danger button | The same | 6.62, then 16.67 |

**Focus is ink. Selection is cobalt.** A selected shift has a 2 px cobalt line inside its edge and a check. A focused shift has the dark ring outside. Both can show at once, and they never look alike.

Where a ring outside would be cut off, such as an empty schedule cell, draw one 2 px `color-focus-ring` line inside, at `border-offset-focus-inset`.

## 11. Breakpoints and layout

Breakpoints come from what the schedule can show, not from devices. The table gives the width where each starts.

| Token | Value | Use |
|---|---|---|
| `breakpoint-phone` | 320 | Smallest width supported. One column, phone tab bar, full-screen dialogs. |
| `breakpoint-form` | 640 | Dialogs float, forms may use two columns. |
| `breakpoint-grid` | 768 | The week grid appears, with sideways scrolling. Navigation becomes a rail. |
| `breakpoint-week` | 1152 | All seven days fit beside the rail. |
| `breakpoint-wide` | 1360 | All seven days fit beside the open navigation. |

Arithmetic for `breakpoint-week`: rail 64, the frame's edge 8, page inset 16 twice, name column 200, seven days at 120. That is 1,144, inside 1,152. A computer that always shows its scrollbar loses 16 more, so there the seventh day is 8 px short at exactly 1,152 and the grid scrolls sideways by that much. For `breakpoint-wide`: navigation 240, edge 8, page inset 16 twice, 200, 840 and 16 make 1,336. Set at 1,360 so days have a little room.

| Token | Comfortable | Touch | Use |
|---|---|---|---|
| `size-layout-nav` | 240 | 240 | Side navigation, open. |
| `size-layout-nav-rail` | 64 | 64 | Side navigation, icons only. |
| `size-layout-page-header` | 56 | 56 | Bar at the top of a page. |
| `size-layout-page-top` | 40 | 40 | Room above a page's title and the company's name, from `breakpoint-grid`. It scrolls away; the bar stays. |
| `size-layout-toolbar` | 48 | 60 | Filters and view controls under the page header. |
| `size-layout-tab-bar` | 56 | 56 | Phone tab bar, without the safe area below it. |
| `size-layout-page-max` | 1280 | 1280 | Widest content on pages of forms and settings. Lists, reports and the schedule fill the page. |
| `size-layout-form-max` | 560 | 560 | Widest form column. |
| `size-layout-text-max` | 640 | 640 | Widest paragraph, about 75 characters of body text. |

- Forms and reports use a 12-column grid with 24 px gutters, 16 below `breakpoint-form`. The schedule has its own columns, in section 14.
- Below `breakpoint-grid` the week grid is not shown. Managers, admins and owners get the week as a list there, day by day, in Release 1 (PRD D41). It isn't designed yet.
- Pages reflow at 320 px wide. The week grid may scroll sideways, because WCAG 1.4.10 allows it for tables. Nothing around it may.
- Fixed bars add the phone's safe area: `padding-bottom: env(safe-area-inset-bottom)`.
- A phone sheet is at most 85% of the viewport height (`85dvh`) and scrolls inside.

## 12. Opacity

| Token | Value | Use |
|---|---|---|
| `opacity-skeleton-dim` | 0.5 | Low point of the skeleton pulse. Never over text. |

Opacity is never used for disabled parts, for text colour or over text, because the result depends on what is behind it. Those have set colours. Refreshing content stays at full colour with the thin progress line (decision 36).

## 13. Density

| | Comfortable | Compact | Touch |
|---|---|---|---|
| Where | Settings, forms, sign-in, dialogs, panels | Schedule, data tables and their toolbars | Any screen when the main pointer is a finger |
| Control | 40 | 32 | 44 |
| Table row | 48 | 36 | 56 |
| Menu item | 36 | 32 | 48 |
| Body text | 14/20 | 14/20 | 16/24 |
| Schedule row | Not used | 60 | 64 |

- The system chooses the density. There is no user setting.
- These never shrink: text size, icons, the focus ring, banners, field checks, dialogs and tooltips.
- Dialogs and panels opened from the schedule are comfortable, because they are for reading and deciding.

**How many workers fit.** A 1440 by 900 window, measured in the schedule prototype on 28 December 2026:

| Part | Height |
|---|---|
| The frame's edge | 8 |
| Page header, one row (decision 90) | 56 |
| Day header, and the line above it | 41 |
| Places to fill | 60 |
| Totals | 72 |
| Key | 32 |
| Space under the key | 24 |
| Left for workers | 607 |

607 divided by 60 is **10 workers with one shift each**. It was 14 before the week got more room (decision 94), and the estimates for other tools were 6 to 9. With the coverage strip in Release 4 it is 9 (579 divided by 60 is 9.7). If the browser's own bars take about 85 px, it is 8. A row with a problem is 76 high, so four of those cost about one worker.

## 14. Schedule sizes

| Token | Comfortable | Touch | Use |
|---|---|---|---|
| `size-schedule-name-column` | 200 | 200 | Sticky name column. |
| `size-schedule-day-column-min` | 120 | 120 | Narrowest day column. Below this the grid scrolls sideways. |
| `size-schedule-row-min` | 60 | 64 | Schedule row holding one shift, lines included. |
| `size-schedule-row-min-problem` | 76 | 80 | Schedule row holding one shift with a problem line. |
| `size-schedule-shift` | 44 | 48 | Shift with two lines: time, then position or worker. |
| `size-schedule-shift-problem` | 60 | 64 | Shift with a third line for a problem. |
| `size-schedule-shift-month` | 24 | 44 | One-line shift in a month cell. |
| `size-schedule-day-header` | 40 | 40 | Sticky day header. |
| `size-schedule-foot-row` | 36 | 36 | One row of totals at the foot of the week, and a message on the key's line. |
| `size-schedule-group-header` | 32 | 44 | Position or group row. |
| `size-schedule-coverage-strip` | 28 | 44 | Coverage strip under a day header. Release 4. |
| `size-schedule-coverage-bar` | 8 | 8 | Bar inside the coverage strip. |
| `size-schedule-hatch-period` | 6 | 6 | Repeat of the diagonal hatch: a 1 px line every 6 px. Can't take the shift, and unavailable. |
| `size-schedule-month-cell-min` | 112 | 112 | Smallest month cell height: date and three shifts. |
| `size-schedule-sticky-group` | 40 | 40 | Where a sticky group row stops: day header height. |
| `size-schedule-sticky-group-coverage` | 68 | 84 | The same with the coverage strip added: 40 plus 28, or 40 plus 44 on touch. Release 4. |

**Why the narrowest day is 120.** Measured in a browser with Geist, 29 December 2026:

| Part | px |
|---|---|
| "22:00–06:00", 13 px medium, tabular | 79.2 |
| Gap | 4 |
| "+1", 12 px medium | 14.1 |
| Content needed | **97.3** |
| Shift inset, 6 twice, outline included | 12 |
| Cell inset, 4 twice | 8 |
| Total | 117.3, so 120 |

That leaves 100 px inside a shift. The inset is `space-inset-shift-x`, 8, and drops to 6 only where the day is under about 124 px. In 12-hour time the same shift is "10:30p–6:30a", which is 79.8 px at 12 px, so it uses `type-schedule-time-compact` and also fits. At 1440 wide with the navigation open, a day is 137 px.

Lines are drawn inside the cell with an inset shadow, so they add no height or width. Cells with several shifts grow: each extra shift adds its height plus `space-gap-tight`.

## 15. Interaction states

| State | Rule | Never |
|---|---|---|
| Default | As drawn | |
| Hover | The fill moves one step darker, over `duration-hover`. Pointer devices only | Information that shows only on hover |
| Pressed | One more step darker, and `motion-scale-press` on buttons and shifts. Starts at once | A delay |
| Focus | The two-line ring, with no animation | Removing it, or using cobalt for it |
| Selected | Cobalt **and** a second cue: check, bar, filled icon or heavier text | Cobalt alone. Cobalt and slate of the same lightness differ by only 1.05:1 |
| Disabled | Set colours at 3:1 or better, `cursor: not-allowed`, and the reason in words where people would ask why | Opacity, or no explanation |
| Read-only | `color-field-background-read-only`, normal text, can be focused and copied. A switch keeps its on or off colours and adds the lock icon | Looking the same as disabled |
| Busy | Keeps its size. Spinner in place of the icon, label stays, and `aria-busy="true"` | Shrinking, or a blank page |
| Error | 2 px red outline, icon, and a message that says what to do | Red alone |

Disabled controls that people need to understand use `aria-disabled="true"` and stay focusable, so the reason can be read.

## 16. Draft, problem and drag states

**Two textures, two meanings.** Dashes mean something isn't there yet: a figure not scheduled or only estimated, or the gap a lifted shift leaves. A printed draft keeps them too. Hatching means it can't be scheduled, or can't be measured. Nothing else uses either. A draft had dashes until 28 December 2026. A week being built is all drafts, so the whole page was dashed (decision 94).

| State of a shift | Fill | Outline | Extra cue |
|---|---|---|---|
| Published | Pale blue | None | None |
| Draft | White | Thin slate | The key under the week, and the word Draft in its name for screen readers |
| Changed | White | Thin slate | `change_circle` icon |
| Removed | White | Thin slate | Text struck through, `cancel` icon |
| Locked after start | Off-white | None | `lock` icon |

| While dragging | What it looks like |
|---|---|
| Picked up | A copy follows the pointer at `motion-scale-dragged` with `shadow-dragged` and `z-dragged`. Cursor is `grabbing` |
| Left behind | The original keeps its dashed `color-drag-origin-border` at full strength, with its text in `color-text-disabled`, its icons in `color-icon-disabled` and its dot in its own colour. When copying, the original stays as it was |
| Can go here | `color-drag-target-background` on every valid cell |
| Will land here | The cell under the pointer adds a 2 px solid `color-drag-target-border` |
| Can't go here | `color-drag-invalid-background` with `color-drag-invalid-hatch`. Under the pointer: the `error` icon, a short reason and a `not-allowed` cursor |
| Dropped | Settles over `duration-drag-settle` with `ease-enter` (decision 110) |
| Refused or cancelled | Returns to where it was over `duration-drag-settle`, or at once with Escape. A toast gives the reason if it was refused |
| Reorder line | 2 px `color-drag-drop-line` |

Hatch: a `border-width-hairline` line every `size-schedule-hatch-period`, at 135 degrees, with `repeating-linear-gradient`. The coverage strip's Not measured hatch is the same.

Every drag also has a menu route and a tap route (SCH-09). A keyboard route alone does not meet WCAG 2.5.7.

## 17. Scrim and skeleton

- **Scrim.** `color-overlay-scrim`, slate 950 at 40%, behind dialogs, side panels and phone sheets. The page under a side panel is dimmed so the panel is the only thing to look at (decision 97).
- **Skeleton.** Shapes in `color-skeleton-base` with the same size and corners as what will load. They pulse to `opacity-skeleton-dim` and back over `duration-skeleton-pulse`. Show one only if loading takes longer than 300 ms. Real headers and filters stay in place. Content already on screen that is refreshing stays at full colour, with the thin progress line along its top (components.md, Skeleton).

## 18. Iconography

Remix Icon 4.9.1, the line and fill drawings, on a 24 px grid (decision 112). One set, never mixed with another. **Outline by default, filled when selected** or switched on (decision 89).

| Where | Size |
|---|---|
| Buttons, fields, menus, navigation | 20, touch 24 |
| Banner title, phone tab bar | 24 |
| Empty state | 40 |
| Badge, shift, caption line | 16 |

**The rule for small icons.** Remix Icon has one line weight: 2 px on its 24 px grid, so 1.7 px at 20 and 1.3 px at 16. At 16 use only these icons: `check`, `check_circle`, `warning`, `error`, `info`, `remove`, `change_circle`, `cancel`, `lock`, `sticky_note_2`, `person_search`, `timelapse`, `task_alt`, `verified`, `keyboard_arrow_down`, `chevron_right`, `arrow_upward`, `arrow_downward`, `open_in_new`. Their shapes stay clear there, checked by eye on standard and double resolution. Anything else needs 20. Nothing goes below 16.

- An icon has one meaning. Don't reuse one because it looks close.
- Our names say what an icon is for, and stay the same when the drawing changes. The table gives the Remix name too, for finding it at remixicon.com.
- Never use a Remix icon as a logo, an app icon or a brand mark: its licence doesn't allow it.
- An icon that can be selected needs two different drawings. Every icon in the navigation has two. Some others have one shape for both, such as `add`, `check`, `close` and `filter_list`, so they can't show that they're selected. Compare the two files before choosing one.
- An icon that carries meaning alone needs a name for screen readers. One beside its word is hidden from them with `aria-hidden`.
- The icon takes the colour of its label unless a token says otherwise.
- In a button, centre icon and label together. The icon side has less space (`space-inset-control-icon-side`).

**Every icon the core components use.** Each name was checked against the files on disk, outline and filled.

<!-- icons -->
| File name | Meaning in our product | Where it appears | Remix name |
|---|---|---|---|
| `add` | Add a new record | Button, schedule cell | `add-line` |
| `search` | Search this list | Text field, combobox | `search-line` |
| `close` | Close this, or clear this value | Dialog, side panel, popover, banner, toast, text field | `close-line` |
| `check` | Selected | Checkbox, select option, segment, shift chip | `check-line` |
| `check_indeterminate_small` | Some are selected | Checkbox | `subtract-line` |
| `check_circle` | All good: covered, or done | Status badge, coverage strip, banner, toast, offline strip | `checkbox-circle-line` |
| `warning` | Needs a look: allowed with a warning, or short | Field check, status badge, shift chip, coverage strip, banner | `alert-line` |
| `error` | Stopped: blocked, failed, or critical | Field check, form field, one-time code field, status badge, shift chip, coverage strip, banner, toast, popover, error state, session row | `error-warning-line` |
| `info` | Information, nothing to fix | Banner, status badge, field check | `information-line` |
| `remove` | Not measured | Coverage strip | `indeterminate-circle-line` |
| `keyboard_arrow_down` | Opens a list, or an open group | Select, button, schedule group | `arrow-down-s-line` |
| `chevron_left` | Earlier period | Icon button | `arrow-left-s-line` |
| `chevron_right` | Forward: later period, opens a record, or a closed group | Icon button, list row, schedule group | `arrow-right-s-line` |
| `arrow_back` | Back one screen on a phone | Icon button, side panel, back link | `arrow-left-line` |
| `arrow_upward` | Sorted lowest first | Table header | `arrow-up-line` |
| `arrow_downward` | Sorted highest first | Table header | `arrow-down-line` |
| `more_vert` | More actions for this item | Icon button, page header | `more-2-fill` |
| `edit` | Edit | Menu, action sheet | `pencil-line` |
| `drive_file_move` | Move to another day or worker | Menu, action sheet | `drag-move-2-line` |
| `content_copy` | Copy | Menu, action sheet, error state | `file-copy-line` |
| `person_add` | Assign to a worker | Menu, action sheet | `user-add-line` |
| `call_split` | Split between workers. Release 2 | Menu, action sheet | `split-cells-horizontal` |
| `person_remove` | Release to open shifts | Menu, action sheet | `user-minus-line` |
| `undo` | Take back the last change | Icon button in the schedule's header | `arrow-go-back-line` |
| `publish` | Publish | Bulk bar | `upload-2-line` |
| `delete` | Delete | Menu, action sheet | `delete-bin-line` |
| `refresh` | Load again, or try again | Button, banner, popover, error state | `refresh-line` |
| `change_circle` | Has changes that aren't published | Shift chip, day header | `draft-line` |
| `cancel` | Will be removed at the next publish | Shift chip | `close-circle-line` |
| `lock` | Locked, can't be changed | Shift chip, text field, locked setting | `lock-line` |
| `sticky_note_2` | Has notes | Shift chip | `sticky-note-line` |
| `person_search` | Cover requested. Release 2 | Shift chip | `user-search-line` |
| `timelapse` | In progress. Release 3 | Shift chip | `progress-4-line` |
| `task_alt` | Completed. Release 3 | Shift chip | `task-line` |
| `verified` | Approved. Release 3 | Shift chip | `verified-badge-line` |
| `visibility` | Show the password. Filled while it shows, with the same name in both states | Text field | `eye-line` |
| `open_in_new` | Opens in a new tab | Link | `external-link-line` |
| `progress_activity` | Working on it. Turns | Button, toast, combobox | `loader-4-line` |
| `wifi_off` | Offline | Banner, offline strip, error state | `wifi-off-line` |
| `person` | A person with no name to show | Person | `user-line` |
| `dashboard` | The dashboard. Release 4 | Navigation item | `dashboard-line` |
| `calendar_month` | The schedule | Navigation item, empty state | `calendar-line` |
| `group` | Workers | Navigation item, empty state | `group-line` |
| `location_on` | Sites | Navigation item | `map-pin-2-line` |
| `badge` | Licences | Navigation item | `id-card-line` |
| `inbox` | Inbox | Navigation item | `inbox-line` |
| `insert_chart` | Reports. Release 2 | Navigation item | `bar-chart-box-line` |
| `event_available` | My shifts: the ones the signed-in person works | Navigation item | `calendar-check-line` |
| `tune` | Options: how a page is shown | Icon button in the page header | `equalizer-line` |
| `assignment` | Requests. Release 2 | Navigation item | `clipboard-line` |
| `punch_clock` | Attendance. Release 3 | Navigation item | `time-line` |
| `unfold_more` | Change company. Release 1 | App shell | `expand-up-down-line` |
| `settings` | Settings | Navigation item | `settings-3-line` |
| `left_panel_close` | Close the navigation to a rail | App shell, page header | `sidebar-fold-line` |
| `left_panel_open` | Open the navigation from a rail | App shell, page header | `sidebar-unfold-line` |
| `account_circle` | Your own account and profile | App shell | `account-circle-line` |
| `logout` | Sign out | App shell | `logout-box-r-line` |
| `lock_person` | Your role can't open this | No permission | `shield-keyhole-line` |
| `link_off` | This page isn't available | Not found | `link-unlink-m` |
| `computer` | A computer: a desktop or laptop browser | Session row | `computer-line` |
| `mobile` | A phone or tablet: its browser, and later the app | Session row | `smartphone-line` |
| `devices` | A device that can't be told apart | Session row | `device-line` |
| `grid_view` | More: the pages that don't fit in the phone's tab bar | Tab bar | `function-line` |
| `mail` | Email | Invite | `mail-line` |
| `sms` | Text message (SMS) | Invite | `message-2-line` |
| `send` | Send an invite | Button, bulk bar | `send-plane-line` |
| `filter_list` | Narrow a list | Button above a list | `filter-3-line` |
| `archive` | Archive | Menu | `archive-line` |
| `person_off` | Deactivate a person | Menu | `user-forbid-line` |
<!-- /icons -->

## 19. Numbers and time

Time format, date format, first day of the week and number format follow the user's settings (PRD 18.7). Times show in the **site's** time zone with its abbreviation (PRD 18.5 NFR-TIME-01), and lengths come from UTC (NFR-TIME-02).

| What | Write | Don't write |
|---|---|---|
| Range in the interface | 22:00–06:00, with an en dash and no spaces | 22:00 - 06:00 |
| Range in a sentence, email or screen reader name | 22:00 to 06:00 | 22:00–06:00 |
| 12-hour time | 10 pm–6 am, 10:30 pm–6 am | 10:00PM |
| 12-hour time on a shift | 10p–6a, 10:30p–6:30a | 10:30 pm on a shift |
| Ends on a later date, on a shift | +1 | (next day) |
| Ends on a later date, elsewhere | 22:00–06:00, next day | 06:00 (+1d) |
| Midnight | 00:00, or 12 am. An end at 00:00 counts as the next day, so it gets +1 | 24:00 |
| Length | 8 h, 7 h 30 min | 7.5 hours, 7:30 |
| Hours against a limit | 37 h 30 min of 40 h | 37.5/40 |
| Time zone | 22:00–06:00 GMT | 22:00 (London time) |
| Day | Mon 14, Mon 14 Dec, Monday 14 December 2026 | 14/12 |
| Today or tomorrow | Today, 22:00 | In 6 hours, alone |
| Count | 3, 1,204, 99+ in a small count | three |
| Nothing | 0 where zero is a fact. Not set where nobody entered a value | A dash for both |

- **Time zone label.** The schedule always shows it in the page header, beside the dates, and in the calendar under them (PRD NFR-TIME-01). Outside the schedule it follows the time. If the viewer's device is in another zone, add a second line: "Your time: 23:00–07:00".
- **Clocks change.** The length is the real one, 7 or 9 hours, with a note: "Clocks go back, so this is 9 h".
- Numbers in tables line up on the right. Text lines up on the left.
- **No-break spaces.** A number and its unit, and a day and its date, are joined by a no-break space (U+00A0): 8 h, 7 h 30 min, 10 May, Mon 14 Dec. The time and number formatters add it, so a line never ends on a bare number.

## 20. Content limits

Fifteen terms can be renamed, up to 30 characters each, with a singular, a plural and a short form (PRD 4, ACC-09): company, client, site, position, worker, manager, shift, open shift, schedule, availability, time off, clock in, clock out, coverage, contract. Specs say "[worker] label" and never fix the word.

| Rule | How |
|---|---|
| Write a label as part of the sentence | "Add site", not "Add Site". Inside a sentence a label takes its lower-case form, and at the start of one, or standing alone, its sentence form, which raises only the first letter (R0-23). Words all in capitals, such as WBS, are never lowered. Agreed by both founders, December 2026; the pictures and prototypes drawn before then keep the capital |
| No "a" or "an" before a label | "Add [shift]", not "Add a [shift]" |
| Plural for any number but 1 | "1 Officer", "3 Officers", "0 Officers" |
| Test every component with | A 3-letter name, **Spa**, and a 30-letter one, **Senior residential care worker** (168 px wide at 12 px medium) |
| Wrap first | Buttons, titles, badges outside the schedule, menu items, list rows |
| Shorten with an ellipsis | Only in the schedule, table cells, the navigation rail and the account button, on one line, at the end |
| When shortened | The full text shows in a tooltip on hover and focus, is in the screen reader name, and is in the panel that opens |
| Short form | Use a label's short form only where a component says so |
| Never shorten | Times, dates, counts, problem words, error messages |
| Right length | Button 1 to 4 words. Toast one sentence. Dialog title one line at 560 px. Help text up to two lines |

## 21. Print

For the PDF calendar (SCH-17, Release 1) and the monthly PDF (COV-08, Release 4).

| Token | Value | Use |
|---|---|---|
| `type-print-heading` | 16/24 bold | Site, week and time zone |
| `type-print-body` | 10/14 medium, tabular | Shifts and tables |
| `color-print-text`, `color-print-line`, `color-print-background` | Slate 950, slate 500, white | Everything |

- No fills, no shadows, no navigation, no buttons.
- Published shifts get a thin solid outline, drafts a dashed one with the word Draft. Problems print as words.
- The position dot prints, and the name is always beside it, so a black and white printer loses nothing.
- Names and times are never shortened on paper. Rows grow.
- A4 landscape, 12 mm margins. Repeat the day header on each page. Footer: site, time zone, "Printed 14 Dec 2026, 09:12", page 1 of 4.
- A PDF with unpublished changes says so under the title: "Includes 12 changes that aren't published".

## 22. Cursors

| Cursor | Where |
|---|---|
| `default` | Everywhere unless listed |
| `pointer` | Links, buttons and anything that opens or acts |
| `text` | Text and time fields, selectable text |
| `grab` | A handle whose only job is dragging. None in the core components. A shift uses `pointer`, because a click opens it |
| `grabbing` | While dragging |
| `copy` | While dragging with Alt or Option held |
| `not-allowed` | Disabled controls, cells that can't take the shift |
| `progress` | A part that is busy while the rest still works |

These are CSS keywords. The token format has no type for them, so they live only here.

## 23. Text at 200%

PRD 18.6 NFR-A11Y-04 asks for text at 200%. There are two ways people get there, and both must work.

| Way | What happens |
|---|---|
| Browser zoom at 200% | The window acts half as wide, so the breakpoints do the work. At 1440 the page behaves like 720, below `breakpoint-grid`, so it gets the phone layout |
| Larger text in the browser or phone settings | Type, letter spacing, control heights and schedule sizes are in rem, so they double. Lines, corners and shadows stay |

- Nothing has a fixed height. Heights in the size tables are minimums.
- In the schedule the day column grows with the text, so fewer days fit and the grid scrolls sideways. Times still fit on one line.
- The name column grows to at most 40% of the window, then names wrap to two lines.
- Buttons and badges wrap. Bars at the top and bottom stop sticking when they would cover more than a third of the window.

## 24. Automatic checks

Run these on every change to a token file. All pass on this version.

1. All three files parse, and every reference resolves to the right tier and type.
2. Names are unique across files, use allowed characters and are 64 characters or fewer.
3. Primitives and aliases end in a step. Semantic names don't.
4. Every token has a type, a value and a description. No hex, no `color-mix()`.
5. Lightness falls at every step of every scale. Every colour is inside sRGB.
6. Every allowed pair meets its pass mark. The two outlines of decision 108 are measured and listed as under it.
7. Position hues keep their distance from each other, cobalt and status colours: no pair below the figures in section 1.
8. No component names a primitive or an alias, and every token it names exists.
9. Every icon named exists as an outline and a filled file.

In code, add a lint rule that fails on a raw colour, a raw pixel value for anything that has a token, or a token name that ends in a number. APCA is an extra check for people reviewing colour. It never decides a pass.

## 25. Changing the system

- The token files change first, then this page, then Figma and code.
- A new semantic token needs a job that no current one does, and a second place that will use it.
- To retire a token, mark it `"$deprecated": "Use color-text-secondary"` for one release, then remove it.
- Versions use three numbers. A renamed or removed token is the first, a new one the second, a changed value the third.
- The designer owns the files. The person who approves the merge checks the list in section 24.

## 26. Decisions

Decided by the designer on 14 December 2026: Manrope, 11 px captions, soft borders on fields and secondary buttons, Material Symbols Rounded, OKLCH, cobalt at 0.5 0.2 262, cool slate, three tiers, the soft look with day lines, the meaning of shift fill, dot and icon, a fixed position palette, and the libraries. Geist and Remix Icon replaced Manrope and Material Symbols Rounded on 29 December 2026 (decisions 111 and 112). Decided by the designer on 19 December 2026, after a study of Vercel's Geist system: the crisp look, hairline button outlines, near-neutral slate, near-black main text, keeping 40 px controls and the four type groups, and the disabled secondary button (decision 54). These are the choices made while writing this version, with the reason for each. Decisions 34 to 39 come from the design-system audit of 18 December 2026, and the designer agreed each of them that day. Decisions 40 to 46 come from the sign-in pass of 18 December 2026 for PRD D34 (in [the sign-in flow spec](flows/r0-sign-in.md)), and the designer agreed them on 18 December 2026. Decisions 47 to 55 come from the Geist study of 19 December 2026, 56 to 59 from the sign-in pages of 20 December 2026, and 60 to 67 from the same pages on 21 December 2026.

| # | Choice | Reason |
|---|---|---|
| 1 | Every full scale uses the same lightness per step | One rule replaces a lookup: 600 and darker is always safe for text on white, 50 and 100. It moved amber and red 600 from the draft 0.52 to 0.50 |
| 2 | Cobalt and slate keep the draft values exactly | Measured, they work |
| 3 | Amber hue 76, not 70 | Further from red, and its pale steps look like amber and not peach |
| 4 | Ten position hues, not twelve | The two dropped were the weakest. Olive came within 3.6 of green with red-green colour blindness. Rosewood sat close to red and, for the same people, to teal (4.3) |
| 5 | Five of the ten are in the purple and pink range | Green, amber, red and blue are taken, so that is where the free space is. They differ in lightness as well as hue |
| 6 | Graphite is a position hue | It measured better than moss or olive. It could be read as "off", so nothing in the system uses a plain grey dot for disabled |
| 7 | Position names use neutral or shift text colours | Coloured names would add a second signal beside published or draft |
| 8 | Focus is near-black with a white gap | Cobalt is already the colour of selection, and would vanish on a cobalt button |
| 9 | A problem adds a third line to a shift | "Licence expired" is 88 px wide, so an icon and a word can't share a line with the position in a 100 px shift. Most rows have no problem, so most rows stay at 48 |
| 10 | Shifts have 8 px corners, not 9 | 12 for the frame less 4 for the inset, so the corners nest. It also lies on the scale |
| 11 | Shift times stay 13 px on touch | The day column can't grow without losing days. The shift gets taller for the finger |
| 12 | "+1" on a shift, "next day" everywhere else | "next day" doesn't fit beside a full time at 120 px. Screen readers always hear "next day" |
| 13 | Lengths as "7 h 30 min" | Decimals get misread as minutes (7.3 h) |
| 14 | An end at 00:00 counts as the next day | One simple rule for the builder: compare the dates |
| 15 | Changed and removed are icons, and problems are words | PRD 18.6 NFR-A11Y-03 accepts a name or an icon. A busy draft week would grow by a third if each change added a line. The words are in the tooltip, the screen reader name and the panel |
| 16 | A locked shift is paler, not grey | It is still published. Grey would read as disabled or removed. Changed by decision 94: it is off-white, with its lock |
| 17 | Side panels have no scrim | The manager needs the week while editing one shift. Changed by decision 97: the page behind is dimmed |
| 18 | Captions are 11 px, the only text under 12 | Chosen by the designer on 14 December 2026. The shift styles, `type-schedule-detail` and `type-schedule-time-compact`, stay at 12, because the change was for captions only. Hints and messages are no longer captions: `type-body-sm-regular`, 13 and 14 on a phone, on the signed-out cards since decisions 67 and 69 and in every form since decision 71 |
| 19 | Nine screen type sizes | More than the usual five, because the product runs from a dense grid to a phone. Display is for dashboards, and for any headline outside a card. Signed-out cards use the page-title style, because at 40 px a title wraps after about 14 characters in the card. Since decision 57 the signed-out form has no card, so from `breakpoint-grid` its title is display |
| 20 | Status badges keep one look, with no filled version | Strong fills would compete with the single primary button |
| 21 | Toasts stay 6 seconds | Time to read one sentence and reach Undo. They pause on hover and focus |
| 22 | Secondary buttons have a 3:1 slate border | Replaced on 19 December 2026 by decision 48. WCAG doesn't need it when there is a label, which is why it could go |
| 23 | No style for visited links | Links here lead to records that change, so "seen" means nothing |
| 24 | "Not scheduled yet" has no icon | The words alone take about 96 of the 104 px in the narrowest day, so an icon and its gap, 20 px more, don't fit. The dashed empty bar is the second cue |
| 25 | A shift without the position says "Override" on a narrow day | "Outside position" is 93 px and needs 80 or less. The full words are in the tooltip, the screen reader name and the panel. "Position override" is the PRD's name for the setting |
| 26 | Grouping by position keeps the dot and name on every shift | SCH-02 asks for both on the chip, and one chip that never changes is quicker to learn |
| 27 | `z-dragged` sits under toasts | A refusal message must stay readable during the next drag |
| 28 | Fields have a soft slate 450 border | Chosen by the designer on 14 December 2026: softer than slate 500, and still 3:1, at 3.36 on white and 3.23 on the page (3.08 until decision 93). Field hover stays `color-field-border-hover`. Secondary buttons had it too until 19 December 2026 (decision 48). Replaced on 29 December 2026 by decision 108 |
| 29 | Read-only fields keep the normal field border | They can be read and copied, so they must not look disabled. The pale fill and the `lock` icon say they can't be changed. Chosen by the designer on 14 December 2026 |
| 30 | The offline strip is the only offline message on a page | Chosen by the designer on 14 December 2026. Saying "You're offline" twice adds nothing. The Banner's Offline variant stays only inside a dialog or phone sheet, where the scrim hides the strip |
| 31 | Not found adds a company line for people in more than one company | Chosen by the designer on 14 December 2026. The line shows on every Not found page for those people, whatever the link, so it never confirms that a record exists |
| 32 | Staff who hold a position get "My [shifts]" | Chosen by the designer on 14 December 2026. In the staff navigation [Schedule] means the site schedule, so a manager's own [shifts] need their own place, after [Schedule] |
| 33 | A role's renamed label shows wherever the role is named | Chosen by the designer on 14 December 2026. [manager] and [worker] use the company's label. Owner and Admin stay fixed, and help content and support tools keep the fixed English names. Settles the clash in PRD 4 |
| 34 | In month view, "4 more" opens the day's full list in a Popover from the cell | Agreed by the designer on 18 December 2026. It uses an existing component on its own rules, and month view is in the MVP (SCH-01), so it isn't a scope change. A Popover keeps the month in view, where a day view would leave it |
| 35 | The one-time code checks itself only where that can't bring the lock sooner | An automatic check of a wrong code counts as one try, the same as a press. If the server allows 5 or more tries before it locks, the 6-digit code is checked as soon as the 6th digit arrives. If it allows fewer, typed codes are checked on Sign in or Enter, and only a code that arrives whole (pasted, autofilled or from the keyboard's suggestion) is checked by itself. The limit isn't set: PRD 18.1 NFR-SEC-05 says only "lockout with back-off", and it is open for the founders or engineering, because it is auth policy |
| 36 | Opacity is never used over text | Measured in the audit: refreshing content at 60% took secondary text from 5.99 to 2.57, and a shift left behind at 40% took its outline from 3.94 to 1.60. Refreshing content now stays at full colour with the thin progress line, and a shift left behind takes the disabled text colour. The busy, drag-origin, 40% and 60% opacity tokens are removed. |
| 37 | Today's date in the schedule header stays solid cobalt | Calendars mark today in the accent colour, so people look for it there. Cobalt's jobs are named as four: published, selected, the next action, and today's date in the schedule header |
| 38 | Selected rows and options stay on primary 50 | Primary 100 is the published fill, kept for shifts. Primary 50 sits almost on the hover fill, so the second cue, a check, a bar or a filled icon, carries selection and never the fill alone. The navigation item and the switched-on icon button keep primary 100, outside the schedule |
| 39 | Buttons and shifts scale to 0.98 while pressed | A lighter press than 0.97 suits a dense grid, where shifts scale too |
| 40 | The emailed code checks itself on the 6th digit, when the code box is the form's only field | R0-10 AC2 sets the try limit at 5, so decision 35's first case holds. Where the form has another field (the email field after a reload lost the address), the person may still be editing, so the check waits for the button or Enter |
| 41 | One end to too many wrong codes | An emailed code stops working after 5 wrong tries, and the way on is a new code, at once (R0-10 AC2). There is no timed lock of our own. Asking for codes too often gets a `429`, and the card shows that wait as decision 42 sets out (R0-10 AC4), so nobody waits for a lock that isn't there. How engineering builds the limit is the flow spec's question 12 |
| 42 | A wait shows its length and the clock time, never a countdown | R0-12 AC5 asks for the wait in words. "In 12 minutes, at 09:17" still holds when the person leaves and comes back, and a ticking number is noise for a screen reader. Whole minutes under an hour, rounded up, then whole hours. The card opens again by itself at that time |
| 43 | A code card says the same thing for every failed code, unless a right password came first | Wrong, expired, replaced, other-purpose and never-sent codes get one message, and a code stops working after 5 wrong tries even when none was sent, so the card never says whether an account exists (R0-10 AC3, AC5). Since decision 62 that means signing up and a forgotten password. The code after a right password may say it has expired |
| 44 | On a phone a signed-out card keeps its main button under its fields, and its fields stay clear of the keyboard | No bar at the foot: it would sit under the on-screen keyboard, and each card holds one short task. With the keyboard up, on a 640-high phone 360 or 320 wide, no field ends below the 340 that can still be seen. The main button may: on a two-field card, on a code step and after an error. The designer accepted that on 20 December 2026: the field being typed in stays in view and the keyboard's Go key submits the card. How the form is placed changed with decision 61: it had sat `space-inset-page` from the top, and from decision 57 the same distance below a band |
| 45 | Plain words for sign-in | "Second step" and "code". Never two-factor, 2FA, OTP, MFA, verification code or recovery code on screen. PRD D34 writes for people with little experience of technology |
| 46 | A pasted code is found in what was pasted | The first group of 6 digits, with one space or hyphen allowed after the third, so the email's whole subject line can be pasted. Nothing is entered when there is no such group |
| 47 | The look is crisp, not soft | The designer chose on 19 December 2026, after studying Vercel's Geist, to move the look towards its crispness: corners 6 on buttons, fields, segmented controls, banners, toasts and field checks, and 12 on cards, menus, dialogs and side panels; surfaces edged by a 1 px hairline ring with faint drops; dialogs and side panels add an even soft layer so their edge holds over the grid, where the side panel has no scrim (decision 17). Shifts keep 8, because the frame stays 12 and the inset 4 |
| 48 | Secondary and bordered icon buttons have a hairline outline | Chosen by the designer on 19 December 2026. `color-button-secondary-border` was slate 200 (1.44 on white) until decision 109. The designer set slate 400 under the pointer and while pressed, so hover shows even where the hover fill matches the page. The label or icon is what shows it is a button, so WCAG 1.4.11 doesn't need the edge at 3:1 (Understanding 1.4.11, Boundaries). The Google and Microsoft buttons keep their owners' borders |
| 49 | Text fields keep a 3:1 outline | Replaced on 29 December 2026 by decision 108. The designer wants Geist's hairline on text fields too. WCAG's Understanding 1.4.11 fails a field whose faint border is what shows the box is there (figure 45), so a hairline weakens PRD 18.6 NFR-A11Y-01, which an independent audit checks. It was a proposed scope change. On 21 December 2026 the designer compared three outlines on the sign-in page and chose a soft one all round, about 1.3:1, so the sign-in prototype opens with it. Until decision 108 the token stayed at 3:1 |
| 50 | Slate is near-neutral | Chosen by the designer on 19 December 2026. Each step keeps its lightness, with a fifth of its earlier chroma. It reads as grey, like Geist's, and still sits with cobalt. Contrast follows lightness, so every pair held |
| 51 | Main text is slate 950 | The designer chose untinted greys with near-black text on 19 December 2026 and moved `color-text-primary`, `color-icon-strong`, `color-button-secondary-text`, `color-shift-draft-text` and `color-tooltip-background` from 900 to 950, so text, strong icons and the tooltip stay one colour. Every contrast only rises |
| 52 | Controls stay 40 high | Chosen by the designer on 19 December 2026 over Geist's 36. The look comes from corners, edges and shadows. The schedule and tables are 32 already, and the sizes tied to 40 (tabs, navigation items, the offline strip) stay as measured |
| 53 | A dragged shift keeps a firm shadow | `shadow-dragged` keeps the earlier deep layers (`shadow-5`). A held shift has to look lifted off the grid, and it is the only place where depth carries meaning |
| 54 | A disabled secondary button takes the disabled fill and no outline | Chosen by the designer on 19 December 2026. With a hairline outline, a disabled secondary button on white differed from a resting one only by its grey label. Now it matches the disabled primary, and the bordered icon button and the Google and Microsoft buttons follow it (their marks keep their colours). Kept on 19 December 2026 with one side effect seen: offline, Session row's disabled "Sign out" has the same grey fill and corner as the "This device" badge. Its grey label and its place at the end of the row tell them apart |
| 55 | Each depth level names its surface, shadow and corner together | The designer's reading of Geist's "materials", 19 December 2026: one preset per depth, so the container that sets a level can't take its shadow with another level's corner. Rows and headers inside it reuse the fill only, and Tooltip keeps its own fill. Written as the table in section 5, not as new composite tokens, because the token format has no type that bundles fill, shadow and corner, and the semantic tokens already exist |
| 56 | The emailed code shows six boxes | Chosen by the designer on 20 December 2026, in place of one text field, because separate boxes "show intentionality". Each box shows how many digits are left without reading the help line, and the two groups of three still help reading the code across. One input still lies under the boxes, so paste, autofill and screen readers treat the code as one field. Six separate inputs would break all three. On a 320 phone the boxes narrow and keep their 44 height. Decision 60 made the row fill the column |
| 57 | The signed-out frame is a split page with a day panel | Chosen by the designer on 20 December 2026 from five directions built on the sign-in page, beside the old centred card, as "Day with Ask's title". From `breakpoint-grid` of the frame's own width, a panel on the start side (2 parts to the form's 3) holds the product's mark, the device's local time, a fixed day of sample shifts in the position colours with a now line, and "See where you’re needed next." The form sits bare on the page: its title in `type-display-lg-semibold` (decision 19 allows display outside a card), its fields, buttons and text 320 wide, the title up to 400. Below `breakpoint-grid` a band on top holds the mark, the time and the day as a strip, and the form sits `space-inset-page` under it with a `type-heading-lg-semibold` title. Every signed-out page uses it except the error before sign-in, which has no panel or band (`plain`). On a phone every card with a field drops the strip (`compact`), except SI-1, whose button sits at 323 with it at rest. With the strip on a 640-high phone, the code boxes sat at 349 with a 70-character address and the one-field cards' main button at 347 to 349, under the keyboard line at 340; without it, at 323 and 319 to 321. On the two-field cards the main button stays under the line even without the strip (359 to 397, where the old card had 310 to 348), and on SI-1, PAC and PW-1 it goes under after an error (343 to 361). The designer accepted both on 20 December 2026 (decision 44). SI-1's heading is a question, "What’s your email?", with the small line "We’ll send you a sign-in code." under it; the browser tab still says "Sign in", and the button says "Send code", so the button no longer says "me" under a title that says "you". The designer's corrections the same day: the line is small text, not a grey second half of the title; one standalone link, with "Create an account" (and "Sign in with a password" on SI-2) in a quieter line; shift colours on a lighter panel; a shorter form; no edge on the shifts. Rejected: the old centred card (plain, and nothing on it says what the product is); Grid, structure as decoration; Board, real pieces around the card, whose invented staff and shifts could read as leaked data; Night, which needs a dark token set, out of scope; Ask on its own, the title as the whole page. Left behind from Ask: its white page, its wide column, the line "We’ll email you a code." and its 32 px phone title, which with the band put the button at 377 on a phone. Copy rejected: "We’ll send you a code to sign in." (three lines on a 320 phone), "Know where you’re needed next." (a feeling; "See" is what the product does) and "Email me a code". The panel puts colour outside the main button, against the designer's usual rule that colour has one job, by the designer's choice. The now line borrows `color-border-selected` and `color-text-selected` until the schedule grid has a now line of its own. Later that day, with the designer's go-ahead on the open items, the other cards follow the same order: on SI-3 "Forgot your password?" is the one standalone link, then two quiet lines `space-gap-close` apart, "Prefer a code? Sign in with a code" and "Don’t have an account? Create an account"; SU-1's "I already have an account" became "Already have an account? Sign in"; and PW-1's "Email me a link" became "Send link", to match "Send code". No link or button on these cards says "me" or "I". Changed by decision 60: the title keeps one height instead of centring the card, and the column is 352, not 320. The phone positions above were measured before it; the flow spec's section 9, question 15, has the current ones. Changed again by decision 61: no band on a phone, no `compact`, the form in the middle, the panel on the lightest blue, and the quiet lines about another way in moved to the corner. Changed again by decision 62: SI-1 is "Sign in" with an email address and a password, and the cards named SI-3 and PAC here are gone. Since decision 65 the panel's top row shows the date only, because the time is on the now line. Since decision 68 the day starts 8 to 11 hours ago instead of at midnight |
| 58 | Avatar initials are drawn by CSS from `data-initials` | The initials stand in for a photo, so they behave like one: they add no text to a control's visible label, and they aren't copied with the name. Written as text, they made the account button fail axe's label-in-name check (WCAG 2.5.3): the visible "NK" isn't in the name "Niamh Kelly, account". Rejected: putting the initials in the name ("NK, Niamh Kelly, account"), which adds noise for screen readers and still failed the check, because the two spans' text runs together. Settled on 20 December 2026 with the designer's go-ahead on the open items |
| 59 | An action inside a sentence is an inline button | Asked for by the designer on 20 December 2026, to make the code cards lighter: their "Didn't get it?" group (a heading, two lines of help and a full-width secondary button) became one quiet line, "Didn't get it? Check your spam folder. Send a new code". "Send a new code" does something, so it stays a `<button>`, drawn as a link in a sentence (Button, Inline). After 5 wrong tries the card's main button becomes "Send a new code", so there is still one primary way on. Rejected: a link (it would go nowhere) and a quiet button on its own line (one more row for a rare action) |
| 60 | The code field answers, and signed-out cards move | Chosen by the designer on 21 December 2026, from a push review of the sign-in prototype that scored the screens 4 of 10 for depth and found that nothing on them responded. Five moves and one direction were kept. **One title height.** From `breakpoint-grid` the title sits at the same height on every signed-out card and through every error. The centred card moved it between 151 and 346 from the top, and an error on SI-1 lifted the field being fixed by 19. **One column.** Fields, code boxes, button and text share a 352 column (`size-dialog-small` less `space-gap-section` twice), where 320 split the code field's help over two lines and left the boxes 32 short of the button. The boxes fill the column, square up to 52 and never lower than `size-control-default`. **The code field answers.** A right code turns green for `duration-code-right`. After a wrong one the boxes stay red although the code is selected, because the blue of a selection inside a red outline reads as two messages. As first kept, the six boxes also joined into one block with a progress line while the code was checked, parted and shook after a wrong one, and each digit landed on its own: decision 63 took all of that out. **Cards move the way the person is going.** Forwards arrives from the end side, back from the start side, over `duration-card-change`; the title, the button and an email field that both cards share slide to their new place, and the rest fades in. **The reset email's card follows decision 59**: one line and one quiet line. One exception to section 7's rule that keyboard actions don't animate: a card change started with Enter. That rule protects things done hundreds of times a day. Cost: a right code opens the next page `duration-code-right` after the answer could have. Offered and not kept: drawing the email's subject line over the field, and dragging the now line through the day. Changed by decision 61, the same day: the form is centred again, so the title is no longer at one height on every card. What decision 60 was protecting stays: once a card is open, an error never moves the title or the field being fixed. Since decision 62 a forgotten password takes a code too, so the reset email's card named here is a code card |
| 61 | Signed-out pages are calmer: the form in the middle, one line in the corner, white with a blue panel | Asked for by the designer on 21 December 2026, "so that whole place is not cramped with a lot of action". **Nothing on top of a phone.** The band went, with the product's mark, the date and time and the strip of the day, and with it the `compact` variant. **The form in the middle**, across and down, on a phone and on a computer. Its place is worked out when the card opens and when the height that can be seen changes, such as when the keyboard comes up, and then held, so an error opens downwards and never lifts the field being fixed. With a keyboard up the form moves to the middle of what is left, or to the top when it doesn't fit. Fields, button and text are exactly in the middle of the column; a display title may run 48 past their end side. **One other way in, in the top end corner:** "Don’t have an account? Create an account" on SI-1 and SI-3, "Owner or admin? Sign in with a password" on SI-2, and "Already have an account? Sign in" on SU-1. SI-2 and SI-3 were asked for; SI-1 and SU-1 follow, so the same line is always in the same place. It comes before the form in the reading order, as it does on the screen. **"Forgot your password?" sits right under the password field,** and "Prefer a code?" stays under the button. Cost: Tab from the password now passes the show-password button and this link before it reaches Sign in; Enter in the field still signs in. **White behind the form, the lightest blue behind the day panel** (`color-surface-signed-out`, `color-surface-signed-out-panel`), chosen after seeing the two the other way round. Cost: with the band gone, nothing on a phone's signed-out page names the product until it has a mark. **A paler panel with a soft edge.** Later the same day the designer asked for the blue behind the calendar at "70% or less", and for the panel's edge to be as soft as the fields'. The blue is cobalt 50 at 60% on white, drawn solid as `color-primary-25` so contrast can be measured: below that it stops reading as blue beside the white. The edge is slate at 8% (`color-border-signed-out-panel`). The drawing keeps its full strength. Tried and put back: fading the drawing, a misreading of the ask. **No underline on the corner's link** at rest, also the designer's ask. It is set a weight heavier than its lead-in, so colour isn't the only thing that marks it, and the underline comes back on hover and focus. **Messages in a banner take two lines, not three,** also the designer's ask, so the words got shorter: "That email and password don't match. Check both.", with "Forgot your password?" right under the field for the other way on. Offered and not kept: the day as three thin lines along the foot of the band. Changed by decision 62, the same day: there is one way to sign in, so the "Owner or admin?" and "Prefer a code?" lines are gone. The corner now holds signing up on SI-1, and signing in on SU-1 and SU-2 |
| 62 | One way to sign in: a password, then a code on a new device | Asked for by the designer on 21 December 2026. Agreed by both founders, December 2026: it changed PRD D34. Everyone signs in with an email address and a password. On a device the product doesn't know, a 6-digit code from an email follows, and the device is then remembered for that person for 30 days. Signing up and a forgotten password end in the same code card, so no email holds a link that signs anyone in. There is no "prefer a code" or "prefer a password" to choose between. Fourteen signed-out pages became eight. Title: "Sign in". The button names on the code card say what the code does: "Sign in", "Finish signing up", "Continue". On signing up the line says "We've sent an email", not "a code", because an address that already has an account gets a different email (decision 43). Offered and not kept: a code every time, and a different rule for owners and admins. Cost: workers now need a password, which PRD D34 had spared them, and owners are asked for a code less often than it says |
| 63 | The code field holds still | Asked for by the designer on 21 December 2026: the field jumped as a code went in, and the six boxes and the one field overlapped as one became the other. Filmed frame by frame, they were right: the outlines of the six boxes showed through the joined block, the digits slid across them, a right code turned green with broken lines, and a wrong one sent the digits back through the boxes while the row shook. So nothing in the field moves any more. A digit is in its box the moment it's typed, pasted or filled, and the outline that marks the next box moves with it at once. **Checking** makes the six boxes read-only where they stand, and the button shows its spinner, whether the sixth digit or the button started it: one look for one thing, and the same wait as every other card. **Right** turns all six green for `duration-code-right`. **Wrong** turns all six red, with the message. Colour changes over `duration-hover`, and a wrong code's at once. The line under the boxes always keeps at least the help line's room, and three messages are shorter, so the button under it never moves either. An error is cleared when the code is checked again, so no answer lands on top of it, and pressing a button leaves the focus in the field, so a phone's keyboard stays up and the card stays where it is. This takes out the joined block, its progress line and tick, the shake, and the four tokens that timed them. It replaces "Boxes join" and "each digit lands", both kept in decision 60. Cost: while the sixth digit's check runs, the wait shows on a button nobody pressed, 40 under the boxes. The same review found that a pointer over a text field or a check box hid its focus or error outline: hover now applies only at rest |
| 64 | Why a code wasn't sent goes under "Send a new code" | Agreed by the designer on 21 December 2026, from the independent motion review of decision 63. The danger Banner for it opened above the boxes and pushed them and the button down about 90, so a second click in the same place landed on "Sign in". Now the line under the button that was pressed says it, in the look of a field's error, whether the request failed or codes were asked for too often. Every other message about the whole card stays a Banner under the title. Cost: the message is smaller than a Banner, but it is beside the thing the person just pressed. **Replaced by decision 87** |
| 65 | The day passes, nothing jumps, and the password rule fills as you type | Kept by the designer on 21 December 2026, from eight moves offered as switches in a second push of the sign-in prototype. **The day passes.** On the first page of a visit the now line runs down from the top of the day to the time, once, over `duration-day-now`, after waiting as long. The hours behind it stay under a wash of the panel's own colour, with the shifts' times at full strength above it (decision 36). The two night shifts are drawn whole, so each carries its times in both pieces and is cut square at midnight (since decision 68, any shift that runs past either end of the day shown). "Your account is ready" shows a day with nothing in it, because no employer has added the person yet. **Nothing jumps.** A message that opens on a card slides the rows under it down over `duration-reveal` and is uncovered as they go. Typing an error away leaves its room until the card changes. Typing never brings a message or changes one, so no key press moves anything or scolds, and Caps Lock has a place that takes no line of its own. The offline strip doesn't move the form either. A press on a button or link keeps the focus in the field until it's let go: before, leaving a field with a bad address opened its error halfway through the press and pushed the button out from under the pointer. A message of two sentences breaks between them. **The password rule.** Beside "At least 12 characters" a ring fills by a twelfth with each character and becomes a green tick at 12. It shows the one rule there is and isn't a strength meter. The eye in "Show password" blinks open for a pointer. Offered and not kept: the address travelling from the field into the next card's line, a Copy button on "Your account is ready", and times in the device's own format. Two independent reviews the same day found what was still jumping, overlapping or missing, and those faults were fixed without changing a choice. Tried and dropped: wiping a password from dots to letters, which only flashed the field empty |
| 66 | On a computer a card opens with the cursor in its first empty field | Kept by the designer on 21 December 2026, from the same eight. Before, the title took the focus on every card but the code cards, so signing in on a computer started with a click. When every field is filled in, the first one takes it. A phone (no hover, or below `breakpoint-grid`) still starts at the title, because a field with focus opens the keyboard over the page. So nothing is lost to a screen reader that lands in a field, the `<form>` is named by the card's title and described by its line |
| 67 | Hints and messages are 14 on a phone's signed-out cards | Kept by the designer on 21 December 2026, from the same eight. It changes decision 18 for these cards only: 11 px is hard to read at arm's length, and these lines say how to make a password or why a code didn't work. From `breakpoint-grid` they stayed at 11 until decision 69. Cost: with a keyboard up on a 640-high phone 360 wide, the main button drops just under it on the new-device code (343) and the new password (354), where both had been in view. The code checks itself, and the keyboard's Go key submits every card (decision 44). At 320 wide, SI-1 with two errors showing puts its password field at 350, 10 past the line decision 44 sets; no field passes it at rest. Since decision 71 every form does the same |
| 68 | The panel's day starts 8 to 11 hours ago, not at midnight | Chosen by the designer on 21 December 2026, after seeing both at 23:30. From midnight to midnight, a late evening put nearly the whole day behind the now line, on a page that says "See where you’re needed next." The 24 hours now start on the last 3-hour label at least 8 hours ago, so the line sits a third to under a half of the way down at any time, and at least two shifts are always still to start. The label at midnight is the date that starts there, "Tue 22", so nobody reads tomorrow's hours as today's. A shift that runs past either end is cut square there, and one with less than 2 hours showing isn't drawn, because its times wouldn't fit. While the page stays open the line walks on down. The hours move up under it only when the page comes back into view, or once the line is two thirds of the way down, so nothing big moves beside someone typing. It changes decision 57's fixed day |
| 69 | Hints and messages on the signed-out cards are 13 on a computer | Chosen by the designer on 21 December 2026, after an independent review put 11 px help and errors below what people meet elsewhere. With decision 67 they are now one style at every width, `type-body-sm-regular`: 13, and 14 on a phone. That covers a field's help and messages, the Caps Lock warning, the reason under a button and a status line under one. Cost: on a computer the help lines on SU-1 and the code cards, and three of the longer errors, take two lines where they took one. None takes three. Other forms followed with decision 71 |
| 70 | "Your account is ready" ends on "Check again" | Chosen by the designer on 21 December 2026. Agreed by both founders, December 2026, for Release 0 only: there, adding a confirmed address puts the person in the company at once (R0-12 AC7). The page's only button used to be "Sign out", which is no next step for someone waiting. Now the main button is "Check again", and the text says when to press it. When nothing has changed, the line under it says "Not yet. Checked at 14:02.", so the press is answered and a later one can be told from an earlier one. When the check doesn't go through, the same line says so (decision 64). Signing out is the quiet line under it, "Wrong account? Sign out", drawn as "Send a new code" is on the code cards, and not in the corner, which is for the other way in (decision 61) |
| 71 | Hints and messages are 13 in every form, and 14 on a phone | Chosen by the designer on 21 December 2026, so every form matches the signed-out cards (decisions 67 and 69). It covers a field's help and messages, a text area's count, the description under a checkbox, radio or switch, an error in a popover, and the reason or status under a button. All of them are `type-body-sm-regular`. The other captions stay at 11: badges, support lines in lists and menus, table headers, headings of groups and coverage words. Cost: a long line of help can take one line more in a narrow form |
| 72 | Every line of the schedule grid is one soft grey | Chosen by the designer on 21 December 2026: the same stroke as the soft field outline they picked that day, slate 150. The lines under the days and beside the names were slate 200, and the lines between cells slate 100, so the first two are softer now and the last a touch firmer. They decorate, and nothing depends on seeing them. Nothing marks the headers off by weight any more: they stick, and the names column gains its shadow when the grid is scrolled sideways. The dashed outline of a draft is not part of this decision. It carries meaning, so it stays at slate 500 (3.95) here, and the designer's softer choice for it, slate 400 at 2.57, was overtaken by decision 94 |
| 73 | A [shift]'s spoken name starts with the words on it | Found while drawing the schedule grid on 21 December 2026. The name used to say the position first and spell the time out, "Door supervisor, 22:00 to 06:00 next day", while the chip shows "22:00–06:00 +1 Door supervisor". WCAG 2.5.3 (Label in Name, level A) asks that a name holds the visible words, unbroken, so that people who work by voice can say what they see. Now the name is the chip's own content, and what the chip leaves out follows it. Cells with several [shifts], and month cells, take their name the same way (components.md sections 16 and 19) |
| 74 | In the month, a day shows first what needs someone, and names only in its full list | Chosen by the designer on 21 December 2026. Places nobody holds come first, with their number, then [shifts] with a problem, then the rest by start time. A site can have ten [shifts] a day and a cell shows three, so they are the three to act on. A line of 120 px can't hold a [position] and a name, so the name shows when the day is opened |
| 75 | An empty cell says when that person is already working | Chosen by the designer on 21 December 2026. Agreed by both founders, December 2026, as an exception to PRD 3 (PRD D40). The cell shows the times and "Another [site]", never its name, or the other [position] when the grid is filtered or grouped. The hours elsewhere follow the hours here: "24 h + 8 h elsewhere". Without it a person looks free until the save is refused |
| 76 | Hours show alone until contracts exist | Chosen by the designer on 21 December 2026: "37 h 30 min", not "of 40 h". Contracts arrive in Release 4, and a target invites managers to fill people up to it. Agreed by both founders, December 2026 (PRD D38), and SCH-14 now says so |
| 77 | The staff menu grows with the releases | Chosen by the designer on 21 December 2026, while mapping every page of the employer side. Requests joins in Release 2 and holds only what [workers] ask for: licence renewals stay in Licences, and timesheets in Attendance. Reports joins in Release 2, not Release 4, because the [shift] change log and the rule breach report arrive then. After signing in, [Schedule] opens until Release 4, then the Dashboard. The order of the menu, and the Dashboard and Attendance items, are proposals until their screens are designed |
| 78 | [Workers] get five tabs from Release 2 | Chosen by the designer on 21 December 2026: [Schedule], [Open shifts], Requests, Inbox and Profile, in that order. Release 1 keeps three: [Schedule], Inbox and Profile. [Open shifts] and requests need an answer in time, so they get a tab. [Availability], licences, hours and the calendar are set now and then, so they sit in Profile. Cost: five is the most the bar holds, and at 320 px each tab is 64 wide, so "[Open shifts]" needs the label's short form (R0-23) |
| 79 | The clock sits at the top of [Schedule], with no tab of its own | Chosen by the designer on 21 December 2026. From the earliest [clock-in] (ATT-02) until [clock-out], the next [shift] is at the top of [Schedule] with one button. [Schedule] is the page that opens first, so nobody has to look for it, and a tab would have nothing to show the rest of the week |
| 80 | Employers create accounts; everyone else joins from an invite | Chosen by the designer on 23 December 2026, before any code. The corner on sign-in asks "Are you an employer?", the create page says who it is for, and both point people who work for an employer to their invite. The invite has its own pages from Release 1. There is still one kind of login: owner and worker are roles in a company, never a kind of account. Agreed by both founders, December 2026 (PRD D36) |
| 81 | No line down one side of a box | Chosen by the designer on 23 December 2026. The current navigation item lost its three px bar: its fill, its filled icon and its semibold label still mark it, so the colour is never the only sign. The colour token for that bar is removed. No component draws a line on one side of a box to mark or decorate it; the bar under the current tab stays, because it sits on the row's own line. |
| 82 | A progress bar gets its own time | Chosen by the designer on 23 December 2026, after an independent motion review of the setup checklist. `duration-progress` is 280 ms: the bar grows from where it is on screen, and with reduced motion it changes at once. |
| 83 | No link is underlined | Chosen by the designer on 23 December 2026, after asking for it on one link, then another. At rest a link is blue; under the pointer it darkens two steps to `color-link-hover`; in focus it has the ring. In a sentence it is medium weight, so colour isn't its only mark (WCAG 1.4.1). A record's name turns blue under the pointer. Every link and inline button follows it. Emails keep the underline, because they are read in other people's apps, where our colours and weights may not survive. Cost: weight is a quieter second mark than a line, so never put a link in a paragraph that is already medium |
| 84 | Help is a tip by the label, never a line under the field | Chosen by the designer on 23 December 2026: lines of help pushed a form's fields to uneven distances. An `info` icon sits by the label and opens a tooltip on hover, focus or tap, and nothing moves. The control still names the words as its description, so a screen reader reads them without finding the icon. Errors, warnings and notes stay under the field. A new password's rule is in the tip too, by the designer's choice: the icon becomes the ring that fills as they type (decision 65). Cost: someone who never opens the tip can meet the rule first as an error, so the error always says the whole rule. This changes decision 56 and 65's help lines |
| 85 | Under a full-width main button, a second choice is centred and information starts at the edge | Chosen by the designer on 23 December 2026. A second choice that starts at the edge looked awkward under a centred label. Quiet lines, status lines, reasons and errors were centred too at first, and the designer put them back the same day: they are read, not pressed, so they share the form's start edge. The second choice is text, not an outlined button, so the main button stays the clear one. There is one action there: another goes by the thing it changes, or in the top corner. What sits above the button, such as "Forgot your password?", stays with its field at the start edge |
| 86 | A choice card turns the palest blue under the pointer | Chosen by the designer on 23 December 2026, in place of grey. `color-control-card-background-hover` is Cobalt 50. The outline stays as it is, and a chosen card still has its own outline and dot, so the fill never says "chosen" |
| 87 | Every alert is one box in one place | Chosen by the designer on 23 December 2026, after seeing two kinds of alert in one flow: loose red text under a button, and a box under the title. The box, Banner, is the one that stays. On a card both its lines are semibold in the status colour, so one with a wait looks like one without. It sits under the card's title and line for anything about the whole card, including a code that wasn't sent, codes asked for too often, and a check that failed on "Your account is ready". It replaces decision 64, and `.ws-reason--error` is gone. A field's own error stays under its field, because it says which field to fix, and a status line such as "New code sent at 09:14" stays quiet under its button, because nothing went wrong. Cost: the box pushes the form down, which is why decision 64 moved it. So for half a second after a code isn't sent, the main button ignores a press, and a second click meant for "Send a new code" can't sign anyone in |
| 88 | The menu sits on an off-white frame, and the page is a white sheet on it | Chosen by the designer on 23 December 2026 from five menus drawn round the real schedule: the grouped one, on the background of another. The navigation and the window's edge are `color-surface-page`. The page is `color-surface-raised`, `radius-card`, `space-gap-close` in from the top, end and bottom, edged by `shadow-raised` and nothing else, and it scrolls by itself. Items are 36 high, in up to two named groups. The current one has a soft grey fill, darker text and a filled icon. It keeps its weight, so nothing shifts, and blue stays for buttons and [shifts]. A number is grey, and red means one thing: someone isn't where they should be right now. The menu's button is first in the page header, so no icon moves when the menu folds. This replaces the blue fill in decisions 38 and 81, and the 40 high item in decision 52. Not chosen: a list with the person's own [sites] under it, a strip of areas with a panel beside it, a menu that says in words what is waiting, and a small calendar over the items. The order, and the group names "Planning" and "Records": agreed by both founders, December 2026 |
| 89 | Icons are outlined, and filled only when selected | Confirmed by the designer on 23 December 2026, after seeing solid and outlined icons side by side in one menu. The rule was already here, but three icons couldn't follow it, because their two drawings are the same solid shape. [Sites] is now `location_on` in place of `apartment`, Reports `insert_chart` in place of `bar_chart`, and Requests, which had none, gets `assignment`. My [shifts] gets `event_available`. All come from Material Symbols Rounded |
| 90 | The [schedule]'s header is one row, with its options behind one icon | Chosen by the designer on 23 December 2026 from five drawn headers, after finding two rows crowded. The row holds the menu's fold button, the [site], previous and next, the dates, then the options button (icon `tune`, tooltip "Options") and Publish. The dates open a small calendar where a week is one press. The options hold View, Rows, [Positions] and Copy last week, with ticks for what is on. Today shows only when today isn't on screen. A filter that is on also stands in the row, with a cross, because a filter nobody notices looks like missing [shifts]. The menu here may hold settings, and more than 8 items when a [site] has many [positions]: it scrolls. Cost: the view, the rows and the [positions] take two presses, and an icon alone is slower to find than a word. The time zone was drawn in the calendar and the dates' tooltip only. **Changed by the founders, December 2026:** it always shows in the row, beside the dates, as PRD NFR-TIME-01 asks (question 10 of the [schedule] spec) |
| 91 | Charts on the web are drawn with Recharts | Chosen by the designer on 23 December 2026: "lets use recharts for all our charts". They take the chart tokens and rules of this file, with no animation. Recharts draws in a web page only, so the phone apps (React Native, PRD D13) need their own answer when Release 5 brings charts to them |
| 92 | The text in a form field is medium | Chosen by the designer on 28 December 2026, in place of regular. It covers what is typed, the placeholder, a chosen value, search, a text area and a prefix or unit, all `type-body-md-medium`; the time boxes were medium already, and a code's digits keep their own larger style. The placeholder still differs from an answer by its colour, `color-text-secondary`. "(optional)", help, messages, the options in a list and the words beside a checkbox or radio keep their styles |
| 93 | The off-white is #FAFAFA | Chosen by the designer on 28 December 2026: "the fafafa is right". Slate 50 goes from lightness 0.970 to 0.985, as they had it in Figma. It is the frame round the page, a row under the pointer, a read-only field and the group rows of the [schedule]. Text and outlines on it gain contrast. The step from white is smaller, so a hover shows less than it did |
| 94 | The week is calmer: lines across only, more room, no dashes | Chosen by the designer on 28 December 2026: "the schedule looks too clustered and cramped". Rows are 60, [shifts] 44 (60 with a problem line), the days' heading 40. Lines run between rows only. A published [shift] is filled with Cobalt 50, a draft is hollow with a solid slate 300 outline, and one that has started is slate 50. Text on all three is the page's own black and grey, so the [position]'s dot is the only colour with a meaning of its own. This replaces the dashed draft of decision 72. Slate 300 on white is under 3 to 1, and that is allowed here because the fill, the key and the spoken state say the same. The cost: ten people at 1440 by 900 where 14 showed |
| 95 | Places nobody holds are one count for each day | Chosen by the designer on 28 December 2026: the [shifts] in the [open shifts] row "just pushed down the other shifts". A day shows "2 to fill" with a dot for each [position], and pressing it lists that day's places. The row is one line high in every week. The month still shows them as [shifts], first in their day (decision 74) |
| 96 | Totals and the key stand at the foot, and never scroll away | Chosen by the designer on 28 December 2026, from a picture they gave: "let the schedule scroll but the footer should be fixed". People on [shift] out of how many are needed, scheduled hours, then Published, Draft and Locked. The days' heading loses its hours and its count of changes, which the Publish button already gives |
| 97 | A panel lies over the page, which is dimmed | Chosen by the designer on 28 December 2026 for the [shift] form, then for the [sites] and [workers] panels too: "so users can focus on the drawer". 480 wide, at the right. The page behind can't be scrolled, pressed or reached by key, and pressing it closes the panel, asking first if something was typed. This replaces the panel beside the list, chosen on 23 December, and the menu that folded to make room for it |
| 98 | On the schedule, a message sits on the key's line | Approved by the designer on 28 December 2026. The usual place, 24 from the corner, covered the last days' hours. It is 36 high, as wide as its words, 16 from the foot of the window. Everywhere else a message stays 360 wide in its usual place |
| 99 | Everyone's initials sit on one blue, and the schedule's lines run under the names | Chosen by the designer on 29 December 2026, who recoloured one tag to show it. Blue 200 with blue 700 initials, 5.64 to 1, in the schedule, lists and the account button. Replaced the same day by decision 106; the lines stay. It is the same for everyone: a colour for each person would be mistaken for the [position] dots. An avatar with an icon, for someone who has left, stays grey. The line between two rows runs from the name to the last day |
| 100 | A long table has pages | Asked for by the designer on 29 December 2026, for the list of [workers]. 25 rows a page. The rows scroll in the table's own frame, and its headings and its foot stay in sight. The foot says "1–25 of 27" and holds the page numbers with an arrow each way. No foot when everything fits one page. On a phone the list grows with "Show 25 more". The designer approved how it looks the same day. |
| 101 | Choosing several is a field with a list | Asked for by the designer on 29 December 2026 for [positions], and recommended for [sites] too, so the two work the same way. It replaces a column of tick boxes, whatever the number of options. The field holds what's chosen, eight at most and then "+6". The list has a tick box in front of each option and "Select all" on top, and a search over ten. The designer approved how it looks the same day. |
| 102 | The check of a chosen option is centred in it | The designer's own correction in Figma on 29 December 2026. It sat beside the first line when an option has two |
| 103 | 40 px of room above a page's title | Asked for by the designer on 29 December 2026: "let's have a top padding of 40px here". `size-layout-page-top`, on every page beside the menu. It scrolls away and leaves the 56 px bar, so a long page loses nothing. The [schedule] and a long table don't scroll as a page, so they show 28 px less. The designer approved how it looks the same day. |
| 104 | The same 40 px above the company's name | Asked for by the designer on 29 December 2026: "and here too". The name and the page's title share one line, 64 px from the top of the window. The designer approved how it looks the same day. |
| 105 | The current item in the menu is blue | Asked for by the designer on 29 December 2026: "instead of gray let's use blue". Cobalt 100 with a cobalt 600 label and a filled icon, 5.18 to 1. This replaces the grey of decision 88. The designer approved how it looks the same day. |
| 106 | Each person has a colour | Asked for by the designer on 29 December 2026: "i like how the colors were used for the names". Seven pastels of one weight, chosen for the person and kept everywhere: the [schedule], the list of [workers], a [site]'s people and the account button. Yellow is a little lighter than the rest, because at their lightness it turns khaki. Someone who has left is grey. It replaces the one blue of decision 99. The cost named there is still true: a colour beside a [position]'s dot could be read as its [position]. A tag is large, pale and has initials, and a dot is small and strong with its name beside it. The designer approved how it looks the same day. |
| 107 | What can be done with the ticked rows sits in a dark bar | Asked for by the designer on 29 December 2026, from a picture they gave. It floats over the middle of the table's foot, so the headings stay readable while rows are ticked. A ticked row is a light grey, `color-surface-row-selected`. The bar holds only what Release 1 allows: inviting several people. Bulk edit of [shifts] is SCH-20, v1.1. The designer approved how it looks the same day. |
| 108 | Fields, checkboxes and radios have a soft outline, under 3:1 | Chosen by the designer on 29 December 2026, for the code as well as Figma, knowing it goes against PRD 18.6 NFR-A11Y-01. It replaces decision 49. `color-field-border-default` is slate 200, 1.44 on white, as the Figma library has it. Under the pointer it is slate 400 (2.57), disabled it is slate 200, and a warning is amber 500. Focus, an open list and errors keep their strong outlines. The cost: WCAG 1.4.11 asks for 3:1 where the outline is what shows the box is there, so people with low vision may miss an empty field or an unticked box, and the audit before launch will very likely list it. Slate 450 stays in the scale as the lightest step that passes, so going back is one line |
| 109 | Secondary buttons and the plain message box have a lighter outline | Chosen by the designer on 29 December 2026: they made both lighter in the Figma library, and the tokens now match. `color-button-secondary-border` is slate 100, 1.21 on white (it was slate 200), for secondary and bordered icon buttons. Under the pointer it stays slate 400. `color-status-neutral-border`, round the offline message in a dialog or sheet, is slate 100 (it was slate 300). Neither needs 3:1: a label or an icon shows it is a button, and the message has its icon, text and fill |
| 110 | While a [shift] is being placed, only the places that can take it stand out | Drawn on 29 December 2026 for SCH-08 and SCH-09, and approved by the designer on 1 January 2027. The days that can take it are blue. The rest stay white, and a person with no such day has a grey name and tag. The hatch and the reason show only under the pointer, so the week stays calm. A place that can't take it refuses it, with the reason; there's no warning to accept. When it lands it settles over `duration-drag-settle` with `ease-enter`, not `ease-move`, because it answers the user letting go. By key, and when Escape stops it, nothing moves. |
| 111 | The typeface is Geist | Chosen by the designer on 29 December 2026, in place of Manrope. Vercel's open typeface (SIL Open Font License 1.1), self-hosted from @fontsource-variable/geist 6.0.1. Sizes, weights and line heights stay the same. Measured before the change: times and headings are within about 1 per cent of Manrope's width, and the tightest shift needs 98.7 of its 100 px. Polish letters are there. The cost: tabular digits get a little wider with weight, where Manrope's didn't (section 2) |
| 112 | Icons are Remix Icon | Chosen by the designer on 29 December 2026, who pasted the set into the Figma library. It replaces Material Symbols Rounded. Decision 89 holds: outlined, and filled only when selected. Our icon names stay, so nothing that uses one had to change. Remix has one line weight, so the heavier drawing at 16 px is gone. Its licence (Remix Icon License 1.0) allows use in a product and in a design system, but not as a logo, and not as an icon pack of its own. Some matches aren't one to one: Move is a four-way arrow in place of a folder, Not measured is a dash in a circle, Has changes is a page with a pencil, Completed is a ticked sheet, and Your role can't open this is a shield |
| 113 | Screens use medium where they used semibold | Asked for by the designer on 29 December 2026, because semibold looked too heavy. Titles, names, times, buttons, badges, table headers and selected labels are medium 500. The schedule's two time styles went from 600 to 500. Size and colour rank the text now, not weight. Selected items keep their other marks: the bar under a tab, the filled icon in the tab bar, the thumb of a segmented control, the check in a list, the dot on an unread row. Semibold and bold stay in the scale, but no screen uses semibold. Two things stay as they were: the Sign in with Microsoft label, which Microsoft sets, and print. The tightest shift now needs 97.3 of its 100 px |
| 114 | Lists and reports fill the page | Asked for by the designer on 30 December 2026, who saw an empty strip at the right of the list of officers on a wide screen. Lists stopped at `size-layout-page-max` (1280) while the page's title bar ran on, so any window wider than about 1570 px had a gap. Now every list, table, dashboard and detail page runs from the page header's left edge to its right edge, like the schedule. Only pages of forms and settings keep a widest size, so a field isn't stretched. |
| 115 | A switch between views shows its choice one way | Asked for by the designer on 30 December 2026. The chosen part is white and raised with dark text. The blue outline and blue text are gone. Blue stays for actions, links, the current menu item and data. In the shared CSS; the Figma library was changed the same way on 1 January 2027 |
| 116 | A card on the white page is `color-neutral-50` | Asked for by the designer on 30 December 2026: "a lighter shade of gray". #FAFAFA, the same as the frame around the page, with no outline. Never darker |
| 117 | A name in a list row takes one line | From the worst-data pass on the dashboard, 30 December 2026. It ends in an ellipsis, and the whole name is in a tooltip and for a screen reader, so every row keeps its height. The [company]'s name in the menu takes two lines at most. Numbers, dates and times are never cut. On a phone or a touch screen, where a finger can't open a tooltip, a name may take a second line, and the rows there may differ by that line |
| 118 | A chart's grid is small dots, not lines | Asked for by the designer on 30 December 2026, from a dashboard they like, because it looks cleaner. Dots are `color-neutral-300`, about 13 px apart. A row runs level with each figure up the side, and no dot is half hidden by a column. There is no line under the columns. The small lines in the figure cards have no grid |
| 119 | A row that opens a page is a link, not a button | From the audit of the dashboard's To do card, 30 December 2026. It can be opened in a new tab, and a screen reader says it's a link. It looks the same as before, with no underline. Offline it stays in the tab order, says it's off and says why. A control that changes something on the same page stays a button |
| 120 | In cover charts, filled and covered are one lighter blue, `color-primary-300` | From the polish pass on the dashboard, 30 December 2026. By day they were `color-primary-600` and by [site] `color-primary-200`, so one meaning had two colours and the dark columns hid the empty places. The blue is 1.76 to 1 on the panel, under the 3 to 1 this file asks of a chart's series. The numbers are also in the tooltip and in the chart's spoken name. `color-chart-series-main` stays for lines |
| 121 | A part's name on a dashboard is `type-heading-sm-medium` | From the same pass. It was the size of the rows under it. A figure's name stays `type-body-md-medium`, because the figure leads there |
| 122 | One person, one [site] and one [client] are cards, with the answer first | Chosen by the designer on 30 December 2026, from five versions, because the old page looked empty. It held only facts, all equal, and nothing about work. Each card answers one question: three figures, then the [shifts] ahead beside contact and work, then the rest across. Cards are the dashboard's: `color-neutral-50` on white, no line. Rejected: *Weeks* looked like the [schedule] again, *Profile* pushed the [shifts] down on a phone, *Beside the list* left too little room, *Now* looked empty |
| 123 | What isn't set is one line, not empty rows | Same day. "Usual days not set. Add" at the end of its card, with one button. A row for each empty field made a new person's page look broken |
| 124 | A day still to fill is an outlined square with the number in it | Same day. On one [site] and one [client], under the week's figure. A day they work is filled `color-primary-300`, a draft is outlined, a free day is a dot. The words beside the marks say the same, so nothing depends on the colour |
| 125 | A [client]'s page counts [shifts], never hours | Same day. A [client]'s hours leave handover out (PRD 5.6) and come with contracts in Release 4. Hours here would be a different number from the one on the invoice |
| 126 | A week at a glance is seven squares, the same on one person, [site] and [client] | From the polish pass on these pages, 30 December 2026. It replaces the marks in decision 124, where a [site] showed only its days to fill and a staffed day looked like an empty one. 22 px each: `color-primary-300` when everyone is in place, an outline when it's all drafts, an outline with the number when places are still to fill ("99+" from a hundred, with the whole number in the tooltip), a dot for nothing. Today's letter has the [schedule]'s marker. Both weeks always show it. The tooltip and the screen reader have the same in words |
| 127 | The next [shifts] are eight rows, and up to three are places to fill later | Same pass. The figure said "2 to fill" and the list ended before those days, so the number led nowhere. They come under "To fill later". A day's name shows once, with a full line above it and shorter lines between its [shifts] |
| 128 | Who is there now is a line each, with when they finish | Same pass. The first to leave is on top, because that's the next change of people. From three people it's name tags and the first names. Under them, places empty at this moment: "3 to fill now" |
| 129 | Pointing at a [shift] rings its day in the week above | Same pass, as on the dashboard. The keyboard does the same. It changes only the ring's colour, and nothing moves |
| 130 | "Next [shifts]" lists only what hasn't started, with places empty now on top | From testing these pages with the worst real data, 30 December 2026. People already at work filled the list and hid what comes next, though "Scheduled now" names them. A place that's empty at this moment is the most urgent row, so it comes first, with a "Now" badge. A [shift] taken off is neither listed nor counted as to fill |
| 131 | A [client]'s first five [sites] are the ones that need someone | Same test. [Sites] with places to fill come first, then those with [shifts] this week, then by name. "See all 500" opens the list of [sites] filtered to that [client], and the chip takes the filter off |
| 132 | A [site]'s page keeps the [site]'s own day | Same test. In Sydney it can be Wednesday while the office is on Tuesday, so the marked day, "Today" and the time there follow the [site], and the time says the weekday when it differs. A person's and a [client]'s page follow the [company]'s day |
| 133 | Long names wrap to a second line in these lists, and the row stays 44 px | Same test. Cut to one line, "Corner Stores, Bachelors Walk 52" and "427" read the same. What still doesn't fit is in a tooltip, with the pointer or the keyboard. A page title is never cut: on a phone a long one goes under the buttons |
| 134 | Two people with the same name show their code | Same test. "Mohammed Ali PE-0040", only where names match |
| 135 | Initials skip Jr, Sr, II, III, IV and letters after a name, and an emoji in front | Same test. They are always capitals |
| 136 | The dashboard's switch always says "By site" | The designer's choice, 30 December 2026. It keeps the rule that a renamed label never goes inside a segmented control. Everywhere else on the dashboard a [company]'s own word for [site] shows |
| 137 | The blue of filled places and the number on amber have names | Approved by the designer on 1 January 2027. `color-chart-filled` is primary 300 and `color-chart-empty-text` is warning 950, 8.98 to 1 on its amber square. Nothing looks different. Both were palette steps used directly, which a component may not do, and Figma could only hold them as plain values |

**Decisions 100 to 107 are in the tokens, components.md, the component CSS, the prototypes and the Figma library since 29 December 2026.** The designer approved them that day.

**Decisions 94 to 98 are in the tokens, components.md, the component CSS and the Figma library since 28 December 2026.** The designer approved them that day. The people's departments aren't in the design system yet: the PRD has none, so it has to change first.

## 27. Later list

Not designed, and no groundwork beyond the naming rule: dark mode, right-to-left layouts, haptics, extra keyboard shortcuts, a density setting for users, the batch assign drawer. A tenant theme for the client portal would need its own decision (COV-08 covers only a logo).
