# Design system

The web app's design language, version 0.2: written 14 December 2026, updated 18 December 2026, and reworked 19 December 2026 towards a crisper look after a study of Vercel's Geist (decisions 47 to 55 in design-system.md). It is the designer's work for the Release 0 design track (epic 0.5 in [SCOPE.md](../SCOPE.md)), and R0-17 builds `packages/ui` from it.

| File | What it holds |
|---|---|
| [overview.md](overview.md) | The idea, the principles, voice and copy |
| [design-system.md](design-system.md) | Foundations: colour, type, spacing, corners, shadows, sizes, motion, layout, states, icons, numbers and time, and the decisions with their reasons (section 26) |
| [components.md](components.md) | 45 core components for Releases 0 and 1, plus the coverage strip |
| [tokens/primitives.json](tokens/primitives.json), [tokens/alias.json](tokens/alias.json), [tokens/semantic.json](tokens/semantic.json) | Every value, in the W3C Design Tokens format (2025.10). Where a table in the docs disagrees with a token file, the token file wins |

## For R0-17

- Components use semantic tokens only. The three tiers and the naming rules are in design-system.md, "How tokens work".
- Compact density, touch and reduced motion are modes inside each token (`$extensions.mode`), not separate files.
- The build writes CSS custom properties with `oklch()` for the web and hex for React Native. Type and control sizes are in rem. See "What the build does" in design-system.md.
- The components build on Base UI (`@base-ui/react`), Sonner, input-otp, React Virtuoso, dnd kit and React Aria's TimeField. The type is Manrope, self-hosted, and the icons are Material Symbols Rounded. Each library still needs both founders' approval as a dependency (R0-17, Decisions needed).
- The design system has light values only. R0-17 also asks for dark mode, which is open for the founders.

## Not settled yet

- **Sign-in.** components.md's sign-in parts (sections 1, 5, 36, 39, 44 and 45) and decisions 35 and 40 to 46 were written for sign-in without the optional authenticator app and its backup codes, a scope change proposed on 18 December 2026. Until both founders approve it, PRD D34, R0-11 and R0-12 win where they differ.
- **The sign-in flow spec.** The screens, strings and keys that these files call "the sign-in flow spec" follow in their own pull request, after that decision.
- **Another proposed scope change, of 14 December 2026.** It covers the frame for managers, admins and owners below 768 px, changing an email address, and the approximate place on a session row. It also waits for both founders.
- **Email wording.** Every account email beyond MSG-03's subject and first line is a proposal until NOTIFICATIONS.md words it.

## Changing it

These files are copied from the designer's working files, and the token files are generated. Raise a change with the designer, for example as a comment on a pull request, instead of editing here, so the next update doesn't overwrite it.
