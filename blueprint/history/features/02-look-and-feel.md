# Feature: Look and feel

**From build-plan:** feature 2
**Build attempt:** 1
**Branch:** feature/look-and-feel
**Status:** verified

## Goal

Replace the shadcn default theme in `src/index.css` with the Mate Literario look
locked in `/prototype`. That look is a charcoal dark surface, light text, a
periwinkle accent, the sage XP bar, the six pastel book-spine colors, and
Manrope. Every later screen then gets it from Tailwind and shadcn tokens instead
of hard-coded values. This feature builds no new screens. The existing Home and
Not Found pages just pick up the new theme.

## Design reference

- `prototypes/theme.css` holds the approved token values. It is the source for
  this port.
- `prototypes/auth.html` and `prototypes/proposals.html` show the tokens in use.
  They are the screen references for Features 3 and 5, not for this one.
- `blueprint/reference/design/auth_page.png` and `proposal_screen.png` are the
  original references the theme was derived from.

## In scope

- The color tokens in `src/index.css` `:root`, mapped onto the shadcn variables
  plus project tokens (see Data / contracts). They are exposed as Tailwind
  colors through `@theme inline`.
- Dark only. The app has one theme with no light/dark switch. The dark values
  live in `:root`, and the `.dark` block goes away.
- `color-scheme: dark` so native controls, autofill, and scrollbars stay legible
  on charcoal.
- Manrope replaces Geist as `--font-sans`. Swap the dependency from
  `@fontsource-variable/geist` to `@fontsource-variable/manrope`, self-hosted
  and bundled by Vite, with no Google Fonts request.
- Corner radius: the `--radius` base becomes 14 px, the card radius from the
  prototype.
- An app column width token (`max-w-app`, 430 px) and a floating shadow token
  (`shadow-float`).
- An update to the Styling section of `blueprint/context/coding-standards.md`
  describing the real tokens.
- Commit `prototypes/` with this feature. It is untracked today, and Features 3
  and 5 need it as their design reference.

## Out of scope

- Restyling or building screens: Accounts (3), App shell and tab bar (4), the
  proposals pile (5).
- Changing shadcn component variants or sizes in `src/components/ui/button.tsx`.
  The pill shape and 52 px height come with the feature that first needs them
  (Accounts).
- Page layout, safe areas, the centered column on wide screens, and the
  `bg-backdrop` backdrop around it. That is Feature 4. This feature only defines
  the tokens.
- PWA manifest `theme_color` and icons.
- Replacing the favicon or adding illustration or icon images. The user supplies
  those as image files.
- Overriding Tailwind's type or spacing scale. The prototype's scale already
  fits Tailwind's defaults (see Notes).

## Build loop

- Step review: **per feature** (`workflow.stepReview: feature`). Build all steps,
  then stop once for review of the whole feature.
- Checkpoint commits are disabled (`workflow.checkpointCommits: disabled`). No
  commits during `/implement`. `/complete` creates the single feature commit on
  `feature/look-and-feel` and lands it with a local merge.
- Before review: `npm run test`, `npm run lint` (0 errors), and `npm run build`
  all pass, plus a dev-server screenshot of `/` and of an unknown route.

## Build steps

- [x] **1. Port the color, radius, and layout tokens.** In `src/index.css`:
  - Replace the `:root` values with the dark palette in Data / contracts.
  - Delete the `.dark { … }` block. Keep `@custom-variant dark (&:is(.dark *))`:
    nothing gets the `.dark` class, so `dark:` utilities never match. Without
    the line, Tailwind falls back to `prefers-color-scheme: dark` (F-01).
  - Delete the unused `--chart-*` and `--sidebar-*` variables and their
    `@theme inline` mappings. No installed component uses them, and the shadcn
    CLI re-adds them if a chart or sidebar component is ever added.
  - Add the project color tokens and their `--color-*` mappings in
    `@theme inline`. Add `--container-app: 430px` and the `--shadow-float`
    value.
  - Set `--radius: 0.875rem`.
  - Add `color-scheme: dark` on `html`.
  - Keep the existing `@layer base` rules (`bg-background text-foreground`,
    `border-border`).

  **Done when:** `npm run build` passes. In `npm run dev`, `/` shows a #2b2b2b
  background with near-white text and muted grey status text. An unknown route
  shows the "Volver al inicio" button in periwinkle with dark text and a
  periwinkle focus ring on keyboard focus (screenshot of both). With
  `prefers-color-scheme: dark` emulated, the button looks the same.

- [x] **2. Swap Geist for Manrope.**
  - `npm uninstall @fontsource-variable/geist`, then
    `npm install @fontsource-variable/manrope` (latest is 5.3.0).
  - Replace the `@import "@fontsource-variable/geist"` line with
    `@import "@fontsource-variable/manrope"`.
  - Set `--font-sans: 'Manrope Variable', system-ui, sans-serif`.
  - Keep `--font-heading: var(--font-sans)`.

  **Done when:** `npm run build` passes, `dist/assets/` contains
  `manrope-*-wght-normal-*.woff2` files and no `geist-*` file, and
  `package.json` / `package-lock.json` list Manrope and not Geist. The dev
  server shows the headings and body of `/` in Manrope. Accented Spanish text
  ("Página", "conexión") renders in Manrope, not a fallback (screenshot).

- [x] **3. Document the tokens and keep the reference.**
  - Rewrite the Styling bullet in `blueprint/context/coding-standards.md` that
    says the shadcn defaults remain "until Feature 2". It should say the theme
    is the Mate Literario dark palette in `src/index.css` and list the project
    token utilities (`bg-spine-*`, `bg-xp-fill` / `bg-xp-track`,
    `text-faint`, `bg-skeleton`, `bg-backdrop`, `bg-surface-raised`,
    `bg-scrim`, `text-success`, `max-w-app`, `shadow-float`). New UI must use
    tokens, never raw hex values.
  - Add a comment at the top of `prototypes/theme.css`: "Ported to
    src/index.css in Feature 2; src/index.css is the source of truth. Kept only
    so the mockups render." Set its `--text-faint` to `#949494` (F-02).

  **Done when:** the standards text matches the shipped tokens. `npm run test`,
  `npm run lint` (0 errors), and `npm run build` pass, and `prototypes/` is
  part of the feature diff.

## Files / areas

- `src/index.css`: tokens, `@theme inline` mappings, font import, base layer.
- `package.json`, `package-lock.json`: the font dependency swap.
- `blueprint/context/coding-standards.md`: the Styling section.
- `prototypes/theme.css`: header comment and `--text-faint: #949494`. `prototypes/auth.html` and
  `prototypes/proposals.html` are added unchanged.
- Read only: `src/pages/HomePage.tsx`, `src/pages/NotFoundPage.tsx`, and
  `src/components/ui/button.tsx`. They already use tokens (`text-muted-foreground`,
  `bg-primary`, `ring-ring`), so they restyle without edits.

## Data / contracts

No API, persisted data, or runtime logic changes. The contract here is the token
mapping that later features build on. Values are hex, as in the prototype.

**shadcn variables (`:root`)**

| Variable | Value | Prototype source |
|---|---|---|
| `--background` | `#2b2b2b` | `--bg` |
| `--foreground` | `#f4f4f4` | `--text` |
| `--card` / `--card-foreground` | `#2b2b2b` / `#f4f4f4` | outlined cards sit on the page color |
| `--popover` / `--popover-foreground` | `#333333` / `#f4f4f4` | `--surface` |
| `--primary` / `--primary-foreground` | `#a3a9ff` / `#2b2b2b` | `--accent` / `--accent-ink` |
| `--secondary` / `--secondary-foreground` | `#3b3b3b` / `#f4f4f4` | `--surface-raised` |
| `--muted` / `--muted-foreground` | `#333333` / `#bdbdbd` | `--surface` / `--text-muted` |
| `--accent` / `--accent-foreground` | `#3b3b3b` / `#f4f4f4` | shadcn hover surface = `--surface-raised` |
| `--destructive` | `#ff8f85` | `--danger` |
| `--border` | `#6a6a6a` | `--border` (card outlines) |
| `--input` | `#ececec` | `--border-strong` (input pills) |
| `--ring` | `#a3a9ff` | `--accent` (focus) |
| `--radius` | `0.875rem` | `--radius-card` |

**Project tokens** (declared in `:root` and mapped in `@theme inline`; the
Tailwind utility is shown)

| Token → utility | Value |
|---|---|
| `--backdrop` → `bg-backdrop` | `#1f1f1f` (outside the column on wide screens) |
| `--surface-raised` → `bg-surface-raised` | `#3b3b3b` |
| `--faint` → `text-faint` | `#949494` (see Notes: contrast) |
| `--success` → `text-success` / `bg-success` | `#a5cfa8` |
| `--xp-fill` / `--xp-track` → `bg-xp-fill` / `bg-xp-track` | `#a5cfa8` / `#f4f4f4` |
| `--spine-beige`, `--spine-sage`, `--spine-periwinkle`, `--spine-rose`, `--spine-sky`, `--spine-butter` → `bg-spine-*` | `#f1dfbe`, `#a5cfa8`, `#a3a9ff`, `#e8abab`, `#a9c7ef`, `#fde68a` |
| `--spine-ink` → `text-spine-ink` | `#2b2b2b` |
| `--skeleton` / `--skeleton-shine` → `bg-skeleton` / `bg-skeleton-shine` | `#393939` / `#444444` |
| `--scrim` → `bg-scrim` | `rgb(0 0 0 / 0.5)` |
| `--container-app` → `max-w-app` | `430px` |
| `--shadow-float` → `shadow-float` | `0 8px 24px rgb(0 0 0 / 0.35)` |

Prototype tokens not ported, on purpose:
- `--accent-hover` and `--accent-pressed`: shadcn already handles hover with
  opacity (`hover:bg-primary/80`).
- `--danger-soft`: use `bg-destructive/12`.
- `--spine-voted-ring`: use `ring-ring`.
- `--spine-pressed`: a filter value, so it stays a Tailwind `brightness-*`
  class in Feature 5.
- The type, spacing, and size values: they match Tailwind defaults (see Notes).

## Testing

- Test gate: on (`npm run test`). This feature adds no logic-bearing code (CSS
  and a dependency swap only), so it adds no unit tests. The existing 28 tests
  must stay green.
- `npm run lint`: 0 errors. The existing `only-export-components` warning in
  `button.tsx` is pre-existing and out of scope.
- `npm run build`: typecheck plus a bundle. Step 2 checks the font assets in
  `dist/assets/`.
- Visual evidence: dev-server screenshots of `/` and an unknown route, with the
  button focused by keyboard. No Browser tests command is declared, so there is
  no browser automation.
- Baseline observed before this spec: tests 28/28 passed, lint 0 errors and 1
  warning, build passed. This was after reverting a stray uncommitted `/` in
  `src/lib/utils.ts`, at the user's choice.

## Notes for the AI

- **Do not add `class="dark"` to `<html>`.** The installed shadcn components
  carry `dark:` variants tuned for shadcn's own dark palette. For example,
  `dark:bg-input/30` would paint outline buttons light grey, because `--input`
  here is near-white. Putting the dark values in `:root`, with the class-based
  dark variant kept but never triggered, makes the components use their token-driven base styles, which fit
  this palette.
- **Contrast.** The prototype's `--text-faint` (#7d7d7d) is about 3.4:1 on
  #2b2b2b, below WCAG AA for the text it labels (inactive tabs, hints). Ship
  `#949494`, about 4.6:1. Update `prototypes/theme.css` to the same value in
  step 3 so the mockups match. Other text pairs pass AA:
  - `#bdbdbd` muted text on #2b2b2b: about 7.5:1
  - `#2b2b2b` text on `#a3a9ff`: about 6.5:1
  - `#2b2b2b` on the lightest spine: above 9:1
- **Type and spacing scale.** Don't override Tailwind's scale.
  - Type: the prototype's 12/14/16/20/24 px sizes are Tailwind's `text-xs`,
    `text-sm`, `text-base`, `text-xl`, and `text-2xl`.
  - Spacing: its 4 px spacing base is Tailwind's.
  - Sizes: 44 px touch is `min-h-11`, the 52 px input is `h-13`, and the 64 px
    tab bar is `h-16`.
  - Weights: Manrope Variable covers 200–800, so the prototype's 300/400/500/700
    weights work as `font-light`, `font-normal`, `font-medium`, and `font-bold`.
- Use the `@theme inline` pattern the file already uses (`--color-x: var(--x)`),
  so the tokens stay switchable from `:root`.
- Keep every color in `src/index.css`. Pages and components reference
  utilities only.
- **Prototype lifecycle.** Keep `prototypes/` past this feature's `/complete`.
  Feature 3 uses `auth.html` and Feature 5 uses `proposals.html` as their design
  references. Delete the folder in Feature 5's `/complete`, once both screens
  exist.
- **Images.** Illustrations and icons (the welcome art, the mate icon) are PNGs
  the user supplies. Never draw them in CSS or SVG.


<!-- blueprint:completion {"schemaVersion":2,"specBytes":12227,"specSha256":"1284f4f316b281c8bf6dc58d386520b76774ae4189b8a1465ea28a978d2803ff","branch":"refs/heads/feature/look-and-feel","head":"72e7ce8969f65680718a6125bef47a424c1350d7","baseRef":"refs/heads/main","baseCommit":"72e7ce8969f65680718a6125bef47a424c1350d7","sourceTree":"b7453004e42e129eb9267ffda00ce9a0fbe7991c","landing":"local-merge","absentOptional":[]} -->

## Findings

### 2/F-01 [P1] closed - Spec removes the dark custom variant, so `dark:` styles follow the OS theme

**File:** blueprint/context/current-feature.md:76
**Found:** 2026-12-02 by /audit (scope: current; lens: all)
**Why it matters:** Step 1 deletes `@custom-variant dark (&:is(.dark *))` from
`src/index.css`. Without that line, Tailwind v4 falls back to its built-in `dark`
variant, which is `@media (prefers-color-scheme: dark)`. `src/components/ui/button.tsx`
has nine `dark:` utilities, including `dark:bg-input/30`, `dark:border-input` and
`dark:hover:bg-input/50`. With `--input: #ececec`, any phone or laptop in OS dark
mode would paint outline buttons with a light grey fill and near-white borders.
That is the exact defect the spec's Notes say the design avoids.
**Suggested fix:** In step 1, keep the `@custom-variant dark (&:is(.dark *))` line
and delete only the `.dark { … }` block. No element ever gets the `.dark` class,
so `dark:` utilities never match. Reword the Notes bullet ("dropping the dark
variant") to match. Add to step 1's Done-when: with DevTools emulating
`prefers-color-scheme: dark`, the Not Found button looks the same as without it.
**Resolution:** Fixed in /implement 2026-12-02. Spec step 1 now keeps the custom variant, and `src/index.css` keeps `@custom-variant dark (&:is(.dark *))` with a comment. The built CSS has no `prefers-color-scheme` rule. A screenshot with OS dark mode forced matched normal mode. Closed by /audit 2026-12-02 (scope: current): `src/index.css:9` keeps the class-based variant. A fresh build compiles `dark:` utilities to `:is(.dark *)` with zero `prefers-color-scheme` rules. Nothing in `src/` or `index.html` sets a `.dark` class. The repair introduced no new defect.

### 2/F-02 [P3] closed - Spec contradicts itself about editing `prototypes/theme.css`

**File:** blueprint/context/current-feature.md:128
**Found:** 2026-12-02 by /audit (scope: current; lens: all)
**Why it matters:** Files / areas says `prototypes/theme.css` gets a "header
comment only". Step 3 lists only the comment. But Notes (line 209) requires changing
its `--text-faint` to `#949494` in step 3. An implementer following the steps
would leave the mockups on the low-contrast value.
**Suggested fix:** Add "set `--text-faint: #949494`" to step 3's
`prototypes/theme.css` bullet and to the Files / areas line.
**Resolution:** Fixed in /implement 2026-12-02. Step 3 and Files / areas now include the change, and `prototypes/theme.css` has `--text-faint: #949494`. Closed by /audit 2026-12-02 (scope: current): spec step 3 and Files / areas agree with Notes, and `prototypes/theme.css:26` holds `#949494`.

## Try it now

Run or do:

`npm run dev`, then open http://localhost:5173/ and then http://localhost:5173/xyz. Press Tab on the second page.

Expected:

Both pages have a charcoal (#2b2b2b) background with near-white text in Manrope. On `/` the API status line is grey. On `/xyz`, "Página no encontrada" sits above a periwinkle "Volver al inicio" button with dark text. After Tab, the button shows a periwinkle focus ring.

This proves:

The new palette, font, and focus ring reach the real app's existing pages.
