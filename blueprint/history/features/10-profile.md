# Feature: Profile

**From build-plan:** feature 10
**Build attempt:** 1
**Branch:** feature/profile
**Status:** verified

## Goal

The Perfil tab (`/profile`) becomes my own profile. From the top it shows the
same level card as Home (9a), then a half-width "Reviews escritas" tile with my
`books_rated`, padded to at least two digits ("06", "00"), then the existing
"Cerrar sesión" button. The display name is no longer shown.

## Design reference

- `blueprint/reference/design/review_count.png` (the tile).
- `prototypes/profile.html`: the whole Perfil screen in its loaded ("06"),
  zero ("00"), loading, and error states, using the existing `theme.css`. It is
  reference only. Discard it at this feature's `/complete`.
- **Tile:** a thin-bordered rounded box in the same style as the level card
  (`rounded-2xl border border-border`, padding about `px-5 py-4`). It has a small
  label at the top left ("Reviews escritas", `text-sm text-foreground`) and below
  it a large, light number (about `text-6xl font-extralight`, left-aligned).
- **Width:** half the content column, aligned left. Use a two-column grid row
  (`mx-6 mt-4 grid grid-cols-2 gap-4`) with the tile in the first column, so its
  width matches half the level card's column.
- **Page layout:** the same as Home: `BrandHeader` at the top, the level card
  under it, then the tile, then "Cerrar sesión". The header was not in the
  overview passage. It is kept for consistency with Inicio and Propuestas, and it
  is a reversible visual choice.

## In scope

- `ProfilePage` rebuilt as: `BrandHeader`, a screen-reader-only `<h1>Perfil</h1>`,
  `<LevelCard />` (reused unchanged), the reviews tile, and the existing "Cerrar
  sesión" button with its current logout behavior (the mutation, `endSession` on
  settle, disabled while pending).
- Remove the visible "Perfil" heading text and the display name line.
- A `ReviewsTile` component that reads `books_rated` from `useMyProfile()`, the
  same query as the level card (`['profile', userId]`). React Query shares one
  request between the two components.
- A small pure formatter that pads a count to at least two digits, with a unit
  test.
- States, on the shared profile query:
  - **Loaded:** the tile shows the padded number.
  - **Loading** (pending or fetching without data): a tile-shaped skeleton with
    `role="status"` and a screen-reader-only "Cargando tus reviews". This
    follows `LevelCardSkeleton`.
  - **Error:** the tile renders nothing. The level card already shows the shared
    `ErrorState` with "Reintentar". Retrying refetches the same query, so the
    tile comes back without a second error box or a second retry button.
  - **Empty:** not a separate state. 0 shows as "00".
  - **Denied (401):** handled by the existing API client and session flow. It
    returns to log in, and nothing changes here.

## Out of scope

- Other members' profiles, the Members entry point, `meetings_attended`, and any
  new tiles. The second grid column stays empty.
- Changes to `LevelCard`, `useMyProfile`, `getProfile`, the API spec, or the
  generated schema. `books_rated` is already in `src/api/schema.d.ts`.
- Renaming the label to match what it counts. "Reviews escritas" is the decided
  label, even though ratings without text count too.
- The mate icon PNG in `BrandHeader` (placeholder stays).

## Build loop

- `workflow.stepReview` is `feature`: build every step, then stop once for
  review of the whole feature.
- `workflow.checkpointCommits` is `disabled`: no per-step commits. `/complete`
  creates the single feature commit.
- `npm run test` must be green, and `npm run lint` and `npm run build` must pass,
  before the feature is handed off for review.

## Build steps

- [x] **1. Two-digit count formatter.** Add `src/components/profile/two-digits.ts`
  exporting `twoDigits(n: number): string`, which pads to at least two digits
  (`String(n).padStart(2, '0')`). Add `two-digits.test.ts` covering 0 → "00",
  6 → "06", 12 → "12", and 123 → "123".
  **Done when:** `npm run test` passes with the new cases.
- [x] **2. Reviews tile.** Add `src/components/profile/ReviewsTile.tsx`. It uses
  `useMyProfile()` and covers:
  - **Loaded:** a `<section aria-label="Reviews escritas">` with the visible label
    and the padded number. The padded number is `aria-hidden`, and a
    screen-reader-only span next to it holds the plain count (for example "6"),
    so assistive tech doesn't read "cero seis".
  - **Loading:** the skeleton described in In scope.
  - **Error:** `null`.

  The data, loading, and error branch order matches `LevelCard`: data first,
  then `isPending || isFetching`, then error.
  **Done when:** the component typechecks (`npm run build`) and lint passes.
- [x] **3. Profile page layout.** Rewrite `src/pages/ProfilePage.tsx`:
  - `<main className="flex flex-col pb-12">` holding, in order: `BrandHeader`,
    `<h1 className="sr-only">Perfil</h1>`, `LevelCard`, the grid row with
    `ReviewsTile` in the first column, and the "Cerrar sesión" button (inside
    `mx-6 mt-8`, same button classes and logout mutation as today).
  - Drop the display-name line and the now-unused `useSession` import.

  **Done when:**
  - `/profile` shows, top to bottom, the header, the level card, the half-width
    tile with my padded `books_rated`, and "Cerrar sesión", which still logs out.
  - `npm run test`, `npm run lint`, and `npm run build` all pass.
  - When the dev server and local API are available, check it by eye against
    `review_count.png`.

## Files / areas

- `src/components/profile/two-digits.ts` (new)
- `src/components/profile/two-digits.test.ts` (new)
- `src/components/profile/ReviewsTile.tsx` (new)
- `src/pages/ProfilePage.tsx` (rewritten layout, logout kept)
- Reused unchanged:
  - `src/components/home/LevelCard.tsx`
  - `src/components/home/useMyProfile.ts`
  - `src/components/shell/BrandHeader.tsx`
  - `src/components/states/Skeleton.tsx`
- Route already wired: `src/App.tsx` maps `/profile` to `ProfilePage` inside the
  session-guarded shell.

## Data / contracts

- `GET /v1/users/{id}/profile` through the existing `getProfile`, for the
  signed-in user's id from the session. The UI reads
  `Profile.books_rated: number` (>= 0 per the API; it never decreases). There
  are no new requests, and nothing is persisted on the client.
- `useMyProfile` refetches whenever a screen using it mounts. Opening Perfil
  after rating a book therefore shows the new count without extra cache
  invalidation.
- No user-controlled text is rendered in this feature. The display name is
  removed, and the number renders as React text.

## Testing

- Unit: `twoDigits` (step 1) under `npm run test`. Vitest is the only harness.
  There is no component-testing setup or Browser tests command, so the tile and
  page states are checked by typecheck, lint, and manual inspection, not
  automated tests.
- Baseline observed while writing this spec: `npm run test` passed 19 files,
  220 tests.
- Visual comparison with `review_count.png` is manual. Report it only if it
  was actually run.

## Notes for the AI

- Reuse `LevelCard` as-is. Do not copy it, and do not add a prop for spacing
  unless the layout actually needs it. Its root already carries `mx-6 mt-4`.
- Keep the error UI single: only the level card shows `ErrorState`. The tile
  hides on error.
- Use existing theme tokens (`border-border`, `text-foreground`). Don't add new
  colors.
- `books_rated` is already a typed field. Do not regenerate API types.


<!-- blueprint:completion {"schemaVersion":2,"specBytes":7513,"specSha256":"fe05b831c1fcc6a91e3d3ba5a52c819b8593dd6b37e7700e3a64beae27ba8316","branch":"refs/heads/feature/profile","head":"1a83570a7575c07fd9802f597bce343e55446cf9","baseRef":"refs/heads/main","baseCommit":"1a83570a7575c07fd9802f597bce343e55446cf9","sourceTree":"4ab10a3e1c994506b696d1f094e8b5054285056c","landing":"local-merge","absentOptional":[]} -->

## Try it now

Run or do:

With the local API running, start the dev server with `npm run dev`, log in with your account at http://localhost:5173, and tap Perfil in the tab bar (or open http://localhost:5173/profile).

Expected:

Under the "Mate Literario" header, you see the level card ("Nivel actual: N" and the "x / y pt" bar). Below it, a bordered tile half the width of the card says "Reviews escritas" with your rated-book count in large light digits, at least two of them ("00" if you haven't rated anything). Below that is the "Cerrar sesión" button. Your display name no longer appears.

This proves:

The Perfil tab shows the reused level card, the two-digit `books_rated` tile at half width, and the logout button, without the display name.
