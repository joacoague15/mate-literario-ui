# Feature: Reading pile

**From build-plan:** feature 9b
**Build attempt:** 1
**Branch:** feature/reading-pile
**Status:** verified

## Goal

Below my level card, Home shows the club's reading pile: the book being read
now and every book already read, as the same spine pile as Propuestas. The
order is: reading now first, then by when the reading started, newest first,
with readings that have no start date last. Tapping a spine opens its proposal
page. With this, feature 9 (Home) is complete.

## Design reference

- `blueprint/reference/design/proposal_screen.png`: the level card with a
  spine pile below it. This is exactly Home's layout, and the spines look like
  the Propuestas pile (title only, votes hidden since the 2026-12-09 fix).
- No design exists for Home's empty state. Build it from the existing
  `EmptyState`, with a pill link styled like the proposal page's "Dejar review"
  button (`inline-flex h-13 items-center justify-center gap-2 rounded-full
  bg-primary px-6 text-base font-medium text-primary-foreground outline-none
  focus-visible:ring-3 focus-visible:ring-ring`).
- Decisions (user, 2026-12-09):
  - sort by reading **start** date, newest first;
  - readings with no start date go last;
  - the book being read now comes first;
  - the pile is put together in the UI (no server change), with no infinite
    scroll.

## In scope

- **Fetch a whole shelf:** a client helper that calls `listLibrary` for one
  status with `limit: 100` (the API maximum), following `next_cursor` until it
  is `null`, and returns every entry in API order. It passes the abort signal
  to each request. Any failed page rejects the whole call with that page's
  `ApiError`.
- **Pile order:** a pure helper that takes the merged entries and returns a new
  array:
  1. entries whose `proposal.status` is `currently_reading` first;
  2. then by `reading.starts_on`, newest first (`YYYY-MM-DD` strings compare
     correctly as text);
  3. entries with no start date (`reading` null or `starts_on` null) last.
  Ties keep their incoming order (`Array.prototype.sort` is stable), so
  currently-reading entries come first and same-day entries keep the API's
  order. The same order applies within the currently-reading group.
- **Reading pile query:** one `useQuery` with key `['library', 'reading-pile']`
  that fetches the `currently_reading` and `already_read` shelves in parallel,
  merges them, and sorts them. It refetches when Home mounts (default
  `staleTime` 0).
- **Reading pile on Home**, below the level card, with its own states,
  independent of the card (if one fails, the other still shows):
  - **Loading:** `PileSkeleton`, announced as "Cargando lecturas".
  - **Loaded:** `ProposalPile` with the sorted entries, labeled "Lecturas del
    club" (instead of "Libros propuestos"). Spines link to
    `/proposals/{id}` as today.
  - **Empty** (both shelves have no entries): `EmptyState` with title
    "Todavía no leímos ningún libro", description "Cuando el club empiece a
    leer, los libros van a aparecer acá. Mientras, mirá las propuestas.", and a
    "Ver propuestas" pill link to `/proposals`.
  - **Error:** `ErrorState` with a "Reintentar" button that refetches, as on
    Propuestas.
- **Small reuse changes:**
  - `ProposalPile` gets an optional `label` prop for its list's
    `aria-label`, defaulting to "Libros propuestos".
  - `PileSkeleton` gets an optional `label` prop for its sr-only text,
    defaulting to "Cargando propuestas".
  - The Propuestas page is unchanged.

## Out of scope

- Infinite scroll or "load more" on Home, and server-side sorting or
  multi-status filtering.
- Showing reading dates, statuses, or covers on the spines (spines stay
  title-only).
- Separating or labeling the "reading now" book differently (no section
  headings); it is simply first.
- The `book_not_read` review handling (a separate `/fix`).
- The Propuestas page, the level card, and other shelves' screens.

## Build loop

`workflow.stepReview` is `feature`: `/implement` builds every step and then
presents one review at the end, with no stop per step.
`workflow.checkpointCommits` is `disabled`, so there are no per-step commits.
`/complete` makes the single feature commit after review.

## Build steps

- [x] **1. Whole-shelf fetch and pile order (tested).**
  - `src/api/library.ts`: add `listWholeShelf(token, status, signal?)`, which
    loops `listLibrary` with `limit: 100` and the previous `next_cursor` and
    returns all entries.
  - `src/api/library.test.ts`, new cases:
    - a single page with `next_cursor: null` is one request with
      `limit=100` and no cursor;
    - two pages: the second request sends the first page's cursor, and the
      entries are concatenated in order;
    - an error on the second page rejects with that `ApiError`.
  - `src/components/home/reading-pile.ts`: `sortReadingPile(entries)`.
  - `src/components/home/reading-pile.test.ts`:
    - currently reading comes before already read even with an older or
      missing start date;
    - already read is sorted by `starts_on`, newest first;
    - `reading: null` and `starts_on: null` both go last;
    - same-date and all-undated entries keep their incoming order;
    - the input array is not mutated.
  - **Done when:** the new tests pass and `npm run test` is green.
- [x] **2. Reading pile on Home.**
  - `src/components/home/useReadingPile.ts`: the query above (both shelves
    through `Promise.all` with `listWholeShelf`, then `sortReadingPile`).
  - `src/components/home/ReadingPile.tsx`: the loading, loaded, empty, and
    error states.
  - `src/components/proposals/ProposalPile.tsx` and `PileStates.tsx`: the
    optional `label` props, with defaults that keep Propuestas unchanged.
  - `src/pages/HomePage.tsx`: render `ReadingPile` after `LevelCard`.
  - **Done when:** `npm run test`, `npm run build`, and `npm run lint` (exit 0)
    pass, and in the browser `/` shows the level card and, below it, the spines
    in the order above. Tapping one opens its proposal. The empty, loading, and
    error states appear in their cases, and Propuestas still reads "Libros
    propuestos" and "Cargando propuestas".

## Files / areas

- New: `src/components/home/reading-pile.ts`,
  `src/components/home/reading-pile.test.ts`,
  `src/components/home/useReadingPile.ts`,
  `src/components/home/ReadingPile.tsx`.
- Changed: `src/api/library.ts`, `src/api/library.test.ts`,
  `src/components/proposals/ProposalPile.tsx`,
  `src/components/proposals/PileStates.tsx`, `src/pages/HomePage.tsx`.
- Reused, unchanged: `listLibrary`, `EmptyState`, `ErrorState`, `getSession`,
  and `LevelCard`.

## Data / contracts

- `GET /v1/library?status=…&limit=…&cursor=…` (`listLibrary`): any member,
  bearer token.
  - `status` is one of `reading_proposal | currently_reading |
    already_read`.
  - `limit` is 1–100.
  - `200` `LibraryPage { entries: LibraryEntry[], next_cursor: string | null }`,
    newest proposal first.
  - `401 unauthenticated` ends the session through the existing query cache
    handler. `422` (bad status or limit) is not reachable with these fixed
    values. A `500` or network error shows the error state.
- `LibraryEntry { book, proposal, reading | null }`. `proposal.status` decides
  "reading now". `reading.starts_on` is a `YYYY-MM-DD` date or `null`.
- A book read more than once has one entry per proposal and can appear more
  than once. Spines are keyed by `proposal.id`, which stays unique.
- Book titles are member-entered text and render as React text only (as
  `ProposalPile` already does).
- Scale assumption (from the plan): the club has tens of books, so loading
  every page of both shelves is a few requests at most.

## Testing

- Vitest unit tests for `listWholeShelf` (mocked `fetch`, same pattern as the
  existing `listLibrary` tests) and `sortReadingPile` (step 1). The project
  tests logic, not components.
- Browser check in `/implement` (UI evidence `when-available`): if the dev
  server is running, Playwright with the API mocked by route interception.
  - Fixtures: a currently-reading entry, several already-read entries with
    mixed dates, one undated, and more than 100 entries on one shelf to
    exercise the cursor loop.
  - Cases: the order on screen, tapping a spine, the empty state and its link,
    the error state with retry, and the level card still showing when the
    pile fails.

## Notes for the AI

- Keep `sortReadingPile` in a `.ts` file and the hook in its own file, so
  component files export only components.
- Don't add a `staleTime`, a cache invalidation, or a new dependency. The query
  key starts with `'library'` alongside the proposed shelf's key. No existing
  code invalidates the bare `['library']` prefix.
- Copy the arrays before sorting (`[...entries].sort(...)`); the query result
  must not be mutated.
- Compare dates as strings: `b.localeCompare(a)` on `starts_on`, which is
  plain ASCII `YYYY-MM-DD`. Don't parse them into `Date` (that would bring in
  time zones).
- Home's `<main>` already ends with `pb-12`, which clears the tab bar. Check the
  last spine isn't hidden behind it.

## Implementation notes

- **Files:**
  - `src/api/library.ts`: `listWholeShelf` and an exported `LibraryEntry`
    type. `src/api/library.test.ts`: 3 new cases (one page, a two-page cursor
    walk, an error on page 2).
  - `src/components/home/reading-pile.ts` and `reading-pile.test.ts`:
    `sortReadingPile`, with 6 tests (reading now first, newest first, both
    undated kinds last, stable ties, no mutation, empty input).
  - `src/components/home/useReadingPile.ts`: query `['library',
    'reading-pile']` with both shelves through `Promise.all`.
  - `src/components/home/ReadingPile.tsx`: the loaded, empty, loading, and
    error states.
  - `src/components/proposals/ProposalPile.tsx` and `PileStates.tsx`: optional
    `label` props, defaulting to "Libros propuestos" and "Cargando propuestas".
  - `src/pages/HomePage.tsx`: `ReadingPile` after `LevelCard`.
- **Deviation from Notes:** dates compare with `<` instead of `localeCompare`.
  It's the same result for ASCII `YYYY-MM-DD`, with no locale rules involved.
- **Live UI check (2026-12-09):** done in Playwright against the running dev
  server (`:5173`) at 390×844, with every `localhost:8080` call mocked by route
  interception. Nothing was sent to the real API.
  - **Dev-server hiccup:** Vite at first served a stale transform of
    `HomePage.tsx`, from between two edits (usage added, import not yet), and
    the page crashed with "ReadingPile is not defined". Touching the file
    fixed it. The file on disk was always correct (`npm run build` passed).
  - **Full pile** (1 currently reading, 105 already read): 106 spines, in
    the order "Leyendo ahora" (started 2025-06-01), "Noviembre 2026",
    "Julio 2026", "Marzo 2026", then the 2024 fillers, and last "Sin fecha"
    and "Sin lectura". `already_read` was fetched as `limit=100`, then
    `limit=100&cursor=100`. The level card shows above the pile, and the last
    spine scrolls clear of the tab bar.
  - Tapping "Leyendo ahora" opens `/proposals/now`.
  - **Empty:** "Todavía no leímos ningún libro" with its description and
    "Ver propuestas", which opens `/proposals`.
  - **Loading** (2 s delay): the "Cargando lecturas" skeleton status shows
    while the level card is already visible.
  - **Error** (`500`, after the default retries): "Algo salió mal. Probá de
    nuevo en un rato." with "Reintentar". The level card stays visible.
    Retrying against good data shows the 106 spines.
  - **Propuestas unchanged:** its list is still named "Libros propuestos",
    and its empty state is unchanged.
  - Console errors are only the mock's own `404`s and the deliberate `500`s.
- **Not observed:** the real API's library responses, and a real screen reader.
- **Final gate (2026-12-09, after the last code change):**
  - `npm run test`: 19 files, 216 tests passed (207 before, plus 9 new).
  - `npm run build`: succeeded.
  - `npm run lint`: exit 0. The only warning is the one already in
    `src/components/ui/button.tsx:66`.


<!-- blueprint:completion {"schemaVersion":2,"specBytes":12117,"specSha256":"e50502710b1de55d1dad567f7897e210e569e794e118ae0e9a48fdbaf2593c57","branch":"refs/heads/feature/reading-pile","head":"c9dd4b46fba1da223ff9386bbefcc190475179a3","baseRef":"refs/heads/main","baseCommit":"c9dd4b46fba1da223ff9386bbefcc190475179a3","sourceTree":"66b04fe8571fc9f2dffd2a30815a7a560dab64b5","landing":"local-merge","absentOptional":[]} -->

## Try it now

Run or do:

With `npm run dev` running and logged in, open http://localhost:5173/ (the Inicio tab) and scroll below the level card.

Expected:

A spine pile labeled for screen readers as "Lecturas del club". The book the club is reading now is the first spine, then the already-read books from the newest reading start date to the oldest, with undated ones at the end. Tapping a spine opens its proposal page. If the club hasn't read anything yet, you'll see "Todavía no leímos ningún libro" and a "Ver propuestas" button instead.

This proves:

Home shows the club's reading-now and already-read books in the agreed order, below the level card.
