# Fix: Remove the next level line from the level card

**Type:** Fix
**Status:** verified
**Branch:** fix/remove-the-next-level-line-from-the-level-card

## The problem

The level card on Home (feature 9a) shows two lines above the XP bar:
"Nivel actual: **N**" and "Próximo nivel: N+1". The user doesn't need the
second line (2026-12-09). It's rendered in
`src/components/home/LevelCard.tsx:15`, and the loading skeleton has a matching
second text bar (`LevelCard.tsx`, `LevelCardSkeleton`).

## The fix

- Delete the `<p>Próximo nivel: …</p>` line from `LevelCardView`.
- Delete the second text `Skeleton` (`h-4 w-28`) from `LevelCardSkeleton`, so
  the loading card keeps the loaded card's shape: one text line and the bar.
- Keep `nextLevel` in `levelProgress` and the progressbar's accessible name
  "Progreso al nivel N+1". The next level is still how a screen reader
  describes the bar's goal, and the "x / y pt" label still shows the threshold.
  `level-progress.ts` and its tests are unchanged.

It must not break:
- "Nivel actual: **N**";
- the bar's fill, its "x / y pt" label, and its progressbar semantics (value
  text "x de y puntos");
- the card's loading and error states;
- the reading pile below.

Out of scope:
- **Plan wording:** `build-plan.md` item 9a, the Home section of
  `project-plan.md`, and the overview still mention "Próximo nivel". The plans
  are user-owned; reword them and rerun `/overview` if they should match.

## Build steps

- [x] **1. Remove the "Próximo nivel" line and its skeleton bar.**
  - `src/components/home/LevelCard.tsx`: the two deletions above.
  - **Done when:** `npm run test`, `npm run build`, and `npm run lint` (exit 0)
    pass. In the browser, Home's card shows "Nivel actual: N" and the bar with
    "x / y pt", and no "Próximo nivel". The loading card shows one text bar
    above the bar placeholder.

## Verify

- **Automated:** `npm run test`, `npm run build`, and `npm run lint` pass. The
  `levelProgress` tests are unchanged and still pass.
- **In the browser** (Playwright with the API mocked, or the real API) at `/`:
  1. The card reads "Nivel actual: 2" and "25 / 30 pt" for 25 XP, with no
     "Próximo nivel" text anywhere on the page.
  2. The progressbar is still named "Progreso al nivel 3", with value text
     "25 de 30 puntos".
  3. While the profile loads, the skeleton card has one text bar and the bar
     placeholder.

## Implementation notes

- **Files:** `src/components/home/LevelCard.tsx` only. It removes the "Próximo
  nivel" `<p>` and the skeleton's second text bar, and the component's doc
  comment now reads "My level and my total XP toward the next one."
  `level-progress.ts` and its tests are unchanged.
- **Live UI check (2026-12-09):** done in Playwright against the running dev
  server (`:5173`) at 390×844, with every `localhost:8080` call mocked by route
  interception. Observed at 25 XP, level 2:
  - The card text is "Nivel actual: 2 | 25 / 30 pt", and the page has no
    "Próximo nivel".
  - The progressbar is named "Progreso al nivel 3", with value text "25 de 30
    puntos".
  - With a 2 s delay, the "Cargando tu nivel" skeleton has 2 blocks: one text
    bar and the bar placeholder.
  - The only console error is the mock's `404` for `/v1/users/me`.
- **Final gate (2026-12-09, after the last code change):**
  - `npm run test`: 19 files, 220 tests passed.
  - `npm run build`: succeeded.
  - `npm run lint`: exit 0. The only warning is the one already in
    `src/components/ui/button.tsx:66`.


<!-- blueprint:completion {"schemaVersion":2,"specBytes":3525,"specSha256":"a53646b93da95d5eebe0cd01010eefc5b995ad7336e94fc69f74737f8d8e6cfa","branch":"refs/heads/fix/remove-the-next-level-line-from-the-level-card","head":"b237291e604dd62631751055046d844e9f900b63","baseRef":"refs/heads/main","baseCommit":"b237291e604dd62631751055046d844e9f900b63","sourceTree":"f5065208a421616d4008d726e570d3556a131487","landing":"local-merge","absentOptional":[]} -->

## Try it now

Run or do:

With `npm run dev` running and logged in, open http://localhost:5173/.

Expected:

The level card shows only "Nivel actual: **N**" above the green bar and its "x / y pt" label. There's no "Próximo nivel" line.

This proves:

The next-level line is gone from the level card, and the rest of the card is unchanged.
