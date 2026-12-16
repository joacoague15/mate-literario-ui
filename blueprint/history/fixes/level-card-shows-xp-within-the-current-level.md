# Fix: Level card shows XP within the current level

**Type:** Fix
**Status:** verified
**Branch:** fix/level-card-shows-xp-within-the-current-level

## The problem

The level card (feature 9a, shown on Inicio and Perfil) labels the bar with the
member's **total** XP over the total XP where the next level starts. With
`total_xp: 20, level: 2` it shows "20 / 30 puntos" and a bar two-thirds full,
even though the member only just passed level 2's start at 15 XP. The user
wants the XP earned **inside the current level** over the XP that level takes
(2026-12-15): "5 / 15 puntos", a bar one-third full.

The math lives in `levelProgress(totalXp, level)` in
`src/components/home/level-progress.ts:15` (threshold `15 × level`, fraction
`total / threshold`), rendered by `src/components/home/LevelCard.tsx:16-27`,
pinned by `src/components/home/level-progress.test.ts`. The plans say the same
in `blueprint/project-plan.md:44` and `:141`, `blueprint/build-plan.md` 9a, and
the overview's 9a.

## The fix

Count from the start of the member's current level:

- Start of the current level: `XP_PER_LEVEL × (level − 1)`
- First number: `total_xp − start`, kept between 0 and `XP_PER_LEVEL`
- Second number: `XP_PER_LEVEL` (15), always
- Bar: first number ÷ 15

| `total_xp` | `level` | Before | After |
|---|---|---|---|
| 0 | 1 | 0 / 15 | 0 / 15 |
| 14 | 1 | 14 / 15 | 14 / 15 |
| 15 | 2 | 15 / 30 | 0 / 15 |
| 20 | 2 | 20 / 30 | 5 / 15 |
| 29 | 2 | 29 / 30 | 14 / 15 |
| 40 | 3 | 40 / 45 | 10 / 15 |

Must not break:

- **The server keeps owning the level.** The UI uses the API's `level` as is
  and only derives where that level starts; it never computes the level from
  `total_xp`. If the two ever disagree, the clamp keeps the label within
  0-15 and the bar within empty-full.
- **The card's look stays the same:** "Nivel N", the label, the bar, the mate
  icon, the level colors, and the loading skeleton. Only the two numbers and
  the bar fill change.
- **Accessibility:** the progress bar's `aria-valuemax` becomes 15,
  `aria-valuenow` the XP in the level, and `aria-valuetext` reads
  "5 de 15 puntos". Its label "Progreso al nivel N+1" stays.
- No server change, and `XP_PER_LEVEL` stays the UI's single copy of the 15.

## Build steps

- [x] **1. Count XP within the level.** In `level-progress.ts`, make
  `levelProgress` return the XP inside the level and the XP the level takes
  (rename `xp`/`threshold` to say so, for example `xpInLevel` and
  `xpForLevel`), with the fraction from those. Update `LevelCard.tsx`'s label
  and bar values, and replace the `levelProgress` cases in
  `level-progress.test.ts` with the "After" column above, plus values outside
  the range (`total_xp` below the level's start gives 0; past its end gives 15
  and a full bar).
  **Done when:** `npm run test`, `npm run lint`, and `npm run build` pass, and
  the tests assert every row of the table.

- [x] **2. Plan wording.** Change "total XP toward the next level's threshold"
  to "XP earned in the current level, out of 15" in `blueprint/project-plan.md`
  (line 44, and line 141 including its example: "25 / 30 puntos at level 2"
  becomes "10 / 15 puntos at level 2"), the 9a line in
  `blueprint/build-plan.md`, and the overview's 9a line and its Home section's
  "Threshold = 15 × `level`" note. Refresh the overview's
  `blueprint:source-hash` with the overview skill's normalized-hash rule. Do not
  add a build-plan item.
  **Done when:** no plan or overview line still describes the label as total
  XP, and the overview's hash matches the edited plans.

## Verify

- `npm run test`: the `levelProgress` cases match the table.
- In `npm run dev`, signed in as a member with 20 XP at level 2: Inicio and
  Perfil show "Nivel 2", "5 / 15 puntos", and a bar one-third full. A member
  with 0 XP still shows "Nivel 1" and "0 / 15 puntos".


<!-- blueprint:completion {"schemaVersion":2,"specBytes":3933,"specSha256":"df4f614f1a220a351c1b7ac7517b34aa10f1e5f436847730305ba7e07f73af5c","branch":"refs/heads/fix/level-card-shows-xp-within-the-current-level","head":"1a1aff02a876f59e79762714535c363e06f7f570","baseRef":"refs/heads/main","baseCommit":"1a1aff02a876f59e79762714535c363e06f7f570","sourceTree":"1989206614729029dee6c4cad54c8c6ffc750004","landing":"local-merge","absentOptional":[]} -->

## Try it now

Run or do:

Run `npm run dev` yourself, with the local API running. Open http://localhost:5173 and sign in as a member who has 20 XP (level 2). Look at the level card on **Inicio**, then on **Perfil**.

Expected:

"Nivel 2", "5 / 15 puntos" underneath, and the bar one-third full on both tabs. A member with 0 XP shows "Nivel 1" and "0 / 15 puntos" with an empty bar.

This proves:

The level card counts only the XP earned within the current level, out of 15.
