# Fix: Level card icon per level

**Type:** Fix
**Status:** verified
**Branch:** fix/level-card-icon-per-level

## The problem

The Home/Profile level card (`src/components/home/LevelCard.tsx`) shows the same
mate icon, `src/assets/mate-level-icon.svg`, at every level. A level 2 icon now
exists (`src/assets/mate-level-2-icon.svg`, already staged), and the level 1
file should be named to match it.

## The fix

- Rename `src/assets/mate-level-icon.svg` to `src/assets/mate-level-1-icon.svg`
  (`git mv`, contents unchanged) and update its import.
- Pick the icon by level, next to the per-level colors in
  `src/components/home/level-progress.ts`: one ordered list of icons
  (`LEVEL_ICONS`: level 1, level 2) and a `levelIcon(level)` that returns the
  level's entry. Levels past the end of the list get the last icon, so level 3
  and up show the level 2 icon until more icons exist. A level below 1, which
  the API never sends, gets the level 1 icon. Unlike colors, icons do not start
  over.
- `LevelCard` uses `levelIcon(progress.level)`. Size, position, and `alt=""`
  (decorative) stay as they are. The skeleton is unchanged.
- Must not break: level colors, the XP bar, and the card on Profile (it reuses
  `LevelCard`).
- No new dependency or config. Adding a future icon is one import and one list
  entry.

## Build steps

1. [x] **Rename the asset and pick the icon by level.** Rename the file, add
   `LEVEL_ICONS` and `levelIcon` with tests in `level-progress.test.ts`, and use
   it in `LevelCard`.
   _Done when:_ `levelIcon` returns the level 1 icon for levels 0 and 1, and the
   level 2 icon for levels 2, 3, and 10 (tested); nothing references
   `mate-level-icon.svg`; `npm run test`, `npm run lint`, and `npm run build`
   pass.

## Verify

- `npm run test` covers `levelIcon` for levels 0, 1, 2, 3, and 10.
- In the app (`npm run dev`), a level 1 member sees the original mate icon on
  Home and Profile, and a member at level 2 or higher sees the level 2 icon.
- `grep -rn "mate-level-icon" src` finds nothing.


<!-- blueprint:completion {"schemaVersion":2,"specBytes":2037,"specSha256":"b3671211fd082e926c1f745bcb420c3c1f9cd15eb5f5e1a4f9517d10c32999c4","branch":"refs/heads/fix/level-card-icon-per-level","head":"8d66bc906cd96ed089fe494ef5a1f682d169ce9c","baseRef":"refs/heads/main","baseCommit":"8d66bc906cd96ed089fe494ef5a1f682d169ce9c","sourceTree":"9010cc779a42cb9680869adcf97430f4cd379179","landing":"local-merge","absentOptional":[]} -->

## Try it now

Run or do:

Run `npm run dev`, open http://localhost:5173, sign in as a member at level 2 or higher, and open the Inicio tab.

Expected:

The level card shows "Nivel N" with the new level 2 mate icon on the right. A level 1 member still sees the original mate icon. Perfil shows the same card with the same icon.

This proves:

The level card picks its icon from the member's level, and levels past 2 reuse the level 2 icon.
