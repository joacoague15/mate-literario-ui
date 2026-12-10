# Fix: Redesign the level card

**Type:** Fix
**Status:** verified
**Branch:** fix/redesign-the-level-card

## The problem

The level card (feature 9a, shown on Home and Profile) has a new design:
`blueprint/reference/design/level_progrss_component_level_1.png` and
`level_progrss_component_level_2.png`. These replace the deleted
`level_progress_component.png`. The current card is
`src/components/home/LevelCard.tsx`: a dark box with a thin border,
"Nivel actual: **N**", and a full-width green bar with "x / y pt" on its right.

The new design:

- **Card:** solid light background, no border, rounded corners, dark text. The
  background depends on the level: level 1 is light gray (`#d9d9d9` in the
  image), level 2 is beige (`#efdebb`, which is the existing `spine-beige`).
- **Left column:** "Nivel N" (about `text-lg`), then "x / y puntos" in small
  text (`text-xs`), then the bar. The bar is a thin pill (about `h-3.5`) about
  half the card's width. The fill is dark (`#292929`) and the track is white.
- **Right:** the mate drawing (`src/mate-level-icon.svg`, 75 × 112), about
  96 px tall, vertically centered.

Decisions (user, 2026-12-10):

- **Numbers:** keep the current math (total XP toward 15 × level). The mockup
  numbers ("2 / 4", "4 / 20") are placeholders. Only the label changes, from
  "pt" to "puntos".
- **Level colors:** one ordered list in code is the source of truth for each
  level's background. For now: gray, beige, sage, periwinkle, rose, sky,
  butter, then repeat from gray (level 8 is gray again).
- **Icon location:** `src/assets/` (the coding standards' place for static
  assets imported by code).

## The fix

- **Icon:** `git mv src/mate-level-icon.svg src/assets/mate-level-icon.svg`.
  Import it as a URL (`import mateLevelIcon from '@/assets/mate-level-icon.svg'`,
  covered by `vite/client` types) and render it as
  `<img src={mateLevelIcon} alt="" />`. It's decorative, so screen readers skip it.
- **Tokens (`src/index.css`):**
  - Add `--level-gray: #d9d9d9` and its `--color-level-gray` theme mapping for
    the level 1 background. The other level colors reuse the `spine-*` tokens.
  - Change `--xp-fill` from green `#a5cfa8` to `#2b2b2b` (the ink, matching
    the mockup's dark fill). `bg-xp-fill` is used only by this card. Keep
    `--xp-track` (`#f4f4f4`), which reads as white on these backgrounds.
- **Level colors:** in `src/components/home/level-progress.ts`, add
  `LEVEL_COLOR_CLASSES` (literal class names so Tailwind generates them:
  `bg-level-gray`, `bg-spine-beige`, `bg-spine-sage`, `bg-spine-periwinkle`,
  `bg-spine-rose`, `bg-spine-sky`, `bg-spine-butter`) and
  `levelColorClass(level)`, which returns entry `(level - 1) mod length`.
  A level below 1, which the API never sends, uses the first entry. Changing
  the colors later means editing only this list.
- **`LevelCardView`:** a `section` (still `aria-label="Tu nivel"`, `mx-6 mt-4`,
  `rounded-2xl`, no border) with the level's color class and `text-spine-ink`.
  It's a row: on the left "Nivel N", then "x / y puntos" (`aria-hidden`), then
  the bar; on the right the icon. Size the padding and gaps from the mockup
  (about `px-5 py-6`).
- **Progressbar semantics stay the same:** `role="progressbar"`, value min,
  max, and now, the value text "x de y puntos", and the name "Progreso al
  nivel N+1".
- **`LevelCardSkeleton`:** the loading card can't know the level's color, so
  it keeps the current bordered dark box. Inside, it matches the new layout
  and height: a heading bar, a small text bar, a half-width pill on the left,
  and an icon-sized block on the right. It stays in a `role="status"` region
  with sr-only "Cargando tu nivel".

It must not break:

- the level math (`levelProgress` and its tests are unchanged);
- the error state (`ErrorState` with "Reintentar") and the `401` session
  handling;
- the card's place on Home (above the reading pile) and on Profile (above
  "Reviews escritas").

Out of scope:

- **Plan wording:** `project-overview.md` (9a and the Home section) and the
  plans still describe "Nivel actual", "x / y pt", the green fill, and
  `level_progress_component.png`. The plans are user-owned: reword them and
  rerun `/overview` if they should match.
- **Image file names:** the new references are spelled `level_progrss_…`.
  This spec uses them as they are.

## Build steps

- [x] **1. Level color list, tokens, and icon move.**
  - Add `LEVEL_COLOR_CLASSES` and `levelColorClass` to `level-progress.ts`,
    with tests in `level-progress.test.ts`: level 1 is `bg-level-gray`, level 2
    is `bg-spine-beige`, level 7 is `bg-spine-butter`, level 8 wraps to
    `bg-level-gray`, and level 0 falls back to `bg-level-gray`.
  - Add the `level-gray` token, recolor `--xp-fill`, and move the SVG to
    `src/assets/`.
  - **Done when:** `npm run test` passes with the new cases and
    `src/mate-level-icon.svg` no longer exists.
- [x] **2. Redesign `LevelCardView` and `LevelCardSkeleton`.**
  - Make the layout, colors, label, and icon match the mockups, as described above.
  - **Done when:** Home and Profile show the new card for my level, and
    `npm run build` and `npm run lint` pass.

## Verify

- `npm run test`, `npm run lint`, and `npm run build` pass.
- With the local API, open `/` as a level 1 member: a gray card shows
  "Nivel 1", "x / 15 puntos", a dark fill on a white pill, and the mate on the
  right. It looks like `level_progrss_component_level_1.png`.
- Earn enough XP to reach level 2 (for example, confirm a meeting attendance,
  worth 10 XP, plus proposals at 2 XP each). The card turns beige, as in
  `level_progrss_component_level_2.png`.
- `/profile` shows the same card at the top.
- Throttle the network: the skeleton has the same height as the loaded card.
- A screen reader announces "Progreso al nivel N+1, x de y puntos" and skips
  the icon and the visible "x / y puntos" text.


<!-- blueprint:completion {"schemaVersion":2,"specBytes":5896,"specSha256":"f730a124e72a48edf9a6edd2f9c093ef5b505d8144acb0d475fd2ab2e02c6b42","branch":"refs/heads/fix/redesign-the-level-card","head":"c5bb3147120d31ef25b289658ef4cae1ff49fa66","baseRef":"refs/heads/main","baseCommit":"c5bb3147120d31ef25b289658ef4cae1ff49fa66","sourceTree":"e767dd612f71c55474805fe2281018bee8aca2f1","landing":"local-merge","absentOptional":[]} -->

## Try it now

Run or do:

Start the local API, run `npm run dev`, and open http://localhost:5173/ logged in as a level 1 member.

Expected:

The top of Inicio shows a light gray card with no border: "Nivel 1", then "x / 15 puntos", then a dark fill on a white pill, with the mate drawing on the right, like `level_progrss_component_level_1.png`. `/profile` shows the same card at the top.

This proves:

The redesigned layout and the level 1 color render with the existing XP math.
