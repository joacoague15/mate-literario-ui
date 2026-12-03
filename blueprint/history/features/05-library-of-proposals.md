# Feature: Library of proposals

**From build-plan:** feature 5
**Build attempt:** 1
**Branch:** feature/library-of-proposals
**Status:** verified

## Goal

The Propuestas tab (`/proposals`) shows the club's open proposals as the pile of
pastel book spines from the approved prototype. Each spine shows the title, the
vote count, and whether I voted. More proposals load as the member scrolls down.
Loading, empty, and error states are covered. This replaces the "Muy pronto"
placeholder from Feature 4. The pile is read-only in this feature.

## Design reference

- `prototypes/proposals.html` with `prototypes/theme.css` is the approved
  design. `blueprint/reference/design/proposal_screen.png` is the original image.
- **Layout decision (user, 2026-12-03):** build the vertical pile of spines from
  the prototype, not a "horizontal scroll with covers" as the build-plan line
  says. Spines carry no cover image. Covers stay for the future Book page.
- **Scope decision (user, 2026-12-03):** pile only. The level/XP card, tapping to
  vote, and the "Proponer" button and form are left out. They become their own
  build-plan items.
- Parts of the prototype used here:
  - **Header** (`.topbar`): a three-column grid of 44 px / 1fr / 44 px, padded
    `px-4 pt-4 pb-2`. "Mate Literario" is centered (`text-sm font-medium`). On the
    right is a 44 px round icon button for "Mi perfil" holding a 24 px dashed
    circle placeholder (`border-faint`, 1.5 px dashed). The mate icon PNG comes
    later from the user. Do not draw it.
  - **Pile** (`.pile`): `ol`, column, `gap-1`, `px-2`. Each spine is centered
    text in `text-lg` regular weight, `leading-tight`, `text-spine-ink` on a
    `bg-spine-*` color, with a 2 px radius (`rounded-xs`). Spines vary in width,
    left offset, and height.
  - **Vote badge** (`.votes`): absolute at `right-3`, `text-xs font-bold`, a
    14 px `ChevronUp` (lucide) plus the count. When I voted: a 14 px `Check`, the
    badge as a pill (`bg-spine-ink text-primary rounded-full px-2`), and the
    spine gets a 2 px `ring-ring` outline offset by 3 px.
  - **Skeleton** (`.pile-sk`): seven `Skeleton` spines with the prototype's fixed
    shapes (`w-[86%] ml-[6%] h-10`, `w-[88%] ml-[9%] h-14`, `w-[87%] ml-[4%] h-13`,
    `w-[76%] ml-[12%] h-10`, `w-[88%] ml-0 h-8`, `w-[84%] ml-[15%] h-[70px]`,
    `w-[87%] ml-[2%] h-10`), with `rounded-xs`.
  - **Empty** (`.empty`, `.empty-shelf`): a decorative shelf 160 px wide and
    72 px tall with a 2 px bottom border in `border-border`. Inside it are three
    dashed outlines, 14 px wide and 48 / 60 / 40 px tall, in `border-faint`, with
    rounded tops. The shared `EmptyState` sits below it.
  - **Pile end** (`.pile-end`): centered `text-xs text-faint` below the pile.
- Not used: `.level` card, `.fab` "Proponer", the spine's `button` /
  `aria-pressed` / `:active` pressed shift, and the empty state's "Proponer un
  libro" button.

## In scope

- `listLibrary` call for the `reading_proposal` shelf, cursor-paginated through
  TanStack Query `useInfiniteQuery`.
- Replace `src/pages/ProposalsPage.tsx` with the header, the pile, and its states:
  - **Loading** (first page): the skeleton pile inside `role="status"` with
    sr-only "Cargando propuestas".
  - **Empty** (first page has no entries): empty-shelf art plus `EmptyState`
    with the title "Todavía no hay propuestas" and the description "Cuando
    alguien proponga un libro, va a aparecer en esta pila." It has no action,
    because proposing is not built yet.
  - **Error** (first page failed): `ErrorState` with "Reintentar" (refetch).
    While that retry runs, show the skeleton again (same pattern as
    `HomePage`).
  - **Data**: one spine per entry in API order (newest proposal first).
- **Load more:** a sentinel after the pile. When it comes within 300 px of
  the viewport, the next page loads. Pile-end text:
  - while the next page loads: "Cargando más propuestas…" in `role="status"`;
  - if the next page fails: an inline `ErrorState` whose "Reintentar" calls
    `fetchNextPage`. The loaded spines stay, and the sentinel does not retry
    on its own;
  - when `next_cursor` is `null` and the pile has entries: "No hay más
    propuestas."
- Spine look (color, width, offset, height) derived deterministically from the
  proposal id, so a spine keeps its look across refetches and page loads.
- Accessible spine text: visible title, then sr-only vote text ("1 voto",
  "3 votos", "3 votos, votaste"). The visible badge is `aria-hidden`.
- Page heading: sr-only `h1` "Propuestas". The visible "Mate Literario" in the
  header is a `p`, not a heading. The `ol` has `aria-label="Libros propuestos"`.

## Out of scope

- Level/XP card and `getProfile` (Profile is not in the build plan yet).
- Voting and unvoting, optimistic updates, and spine press feedback.
- "Proponer" floating button, the "Proponer un libro" empty-state action, and the
  propose form.
- Showing author, proposer, pitch, or cover on a spine. They go to the Book
  page, which is not designed yet.
- Tapping a spine. There is no Book page yet, so spines are not interactive.
- Reading now and Already read shelves.
- The mate icon artwork (user-supplied PNG later) and any change to the tab bar.
- New dependencies (IntersectionObserver is native) and React Testing Library.

## Build loop

- `workflow.stepReview` is `feature`: build all steps, then one feature-level
  review after the last step.
- `workflow.checkpointCommits` is `disabled`: no per-step commits. `/complete`
  creates the feature commit.
- `npm run test`, `npm run build`, and `npm run lint` (exit 0) must pass at the
  end of every step.

## Build steps

- [x] **1. Library call and spine logic (tested).**
  - `src/api/library.ts`:
    - `PROPOSALS_PAGE_SIZE = 20`.
    - `listLibrary(token, { status, cursor, limit }, signal)` calls
      `apiFetch<LibraryPage>` on `/v1/library` with the query built by
      `URLSearchParams`. `status` is always sent. `limit` and `cursor` are
      sent only when given. The token goes in the `token` option.
    - `nextLibraryCursor(page)` returns `page.next_cursor ?? undefined` for
      `getNextPageParam`.
    - Types come from `components['schemas']` and
      `operations['listLibrary']['parameters']['query']`.
  - `src/components/proposals/spine-look.ts`:
    - `spineLook(id)` returns `{ colorClass, widthPct, offsetPct, heightRem }`
      from a 32-bit string hash of the id (FNV-1a). Rules:
      - `colorClass` is one of the six literal classes `bg-spine-beige`,
        `bg-spine-sage`, `bg-spine-periwinkle`, `bg-spine-rose`,
        `bg-spine-sky`, `bg-spine-butter`, kept in a constant array so Tailwind
        sees them;
      - `widthPct` is an integer from 76 to 88;
      - `offsetPct` is an integer from 0 to 15 with `widthPct + offsetPct <= 99`;
      - `heightRem` is the prototype heights 32–74 px expressed in rem.
    - `votesLabel(count, voted)` returns `"1 voto"`, `"N votos"` (0 included),
      plus `", votaste"` when `voted`.
  - Tests next to each file (see Testing).
  - **Done when:** the new tests pass in `npm run test`, and build and lint pass.
    No UI changes yet.

- [x] **2. Proposals page: header, first page, and states.**
  - `src/components/proposals/useProposedShelf.ts`: `useInfiniteQuery` with:
    - `queryKey: ['library', 'reading_proposal']`;
    - `initialPageParam: undefined`;
    - a `queryFn` calling `listLibrary(getSession()?.token, { status:
      'reading_proposal', cursor: pageParam, limit: PROPOSALS_PAGE_SIZE },
      signal)`;
    - `getNextPageParam: nextLibraryCursor`.
  - Spine component: an `li` holding the title, the sr-only `votesLabel`, and
    the `aria-hidden` badge.
    - Width, margin-left, and min-height come from `spineLook` as inline
      `style`. These are dynamic values, which the coding standards allow.
    - Horizontal padding leaves room for the badge (about `px-12`), so long
      titles wrap and the spine grows. Use `wrap-break-word` for long words.
  - Skeleton pile and empty-shelf art as components under
    `src/components/proposals/` (component-only files).
  - `ProposalsPage`: header (brand plus a `Link` to `/profile` with
    `aria-label="Mi perfil"`, 44 px, visible focus ring), sr-only `h1`, then:
    - data present: the pile;
    - pending, or error while refetching: the skeleton;
    - error: `ErrorState` with retry;
    - zero entries: the empty state.
    - A background refetch failure with data already shown keeps the pile.
  - **Done when:** against the local API (Docker), `/proposals` shows:
    - the skeleton, then spines with titles, counts, and the voted marker;
    - the empty state when there are no open proposals;
    - `ErrorState` with "Reintentar" when the API is stopped.

    The header's profile button opens `/profile`. Build, lint, and test pass.
    Record any state not observed.

- [x] **3. Load more as you scroll.**
  - A sentinel `div` after the `ol` is watched by an `IntersectionObserver`
    (`rootMargin: '0px 0px 300px 0px'`) in an effect.
    - The effect depends on `hasNextPage`, `isFetchingNextPage`,
      `isFetchNextPageError`, and the page count. Re-observing fires an
      initial entry, so a short first page that doesn't fill the screen still
      loads the next one.
    - It calls `fetchNextPage()` only when intersecting, `hasNextPage`, not
      fetching, and not in a next-page error.
    - It disconnects on cleanup.
  - Pile-end states as listed under In scope.
  - **Done when:** with more than 20 open proposals on the local API (create
    them through the API if needed), scrolling to the end loads the next page
    once. It shows "Cargando más propuestas…" while loading, then the next
    spines, with no duplicates and earlier spines keeping their look. The end
    shows "No hay más propuestas." Build, lint, and test pass. Record anything
    not observed.

## Files / areas

- New: `src/api/library.ts`, `src/api/library.test.ts`.
- New: `src/components/proposals/spine-look.ts`, `spine-look.test.ts`,
  `useProposedShelf.ts`, and component files for the spine/pile, the skeleton
  pile, and the empty shelf.
- Changed: `src/pages/ProposalsPage.tsx` (placeholder replaced). The route
  `/proposals` in `src/App.tsx` stays as is.
- Unchanged: `src/api/client.ts`, `src/lib/query-client.ts` (its 401 handling
  already ends the session), the shared states, and `TabBar`.

## Data / contracts

- `GET /v1/library?status=reading_proposal&limit=20[&cursor=<next_cursor>]`
  with `Authorization: Bearer <token>`.
  - `200` returns `LibraryPage { entries: LibraryEntry[], next_cursor: string |
    null }`, newest proposal first. `entries` is always an array.
  - Errors: `401` (global handler ends the session and `RequireSession` sends
    the member to `/login`), `422` (only on a bad parameter, which the app never
    sends; shows the generic message), `500` and network failures
    (`ErrorState`; retried by the query client's default rule).
- Fields used: `proposal.id` (React key and look seed), `book.title`,
  `proposal.vote_count`, `proposal.voted`. `book.title` is member-entered
  plain text, rendered only as React text. `cover_url` is not used.
- Query key `['library', 'reading_proposal']`. Later voting and propose
  features invalidate or update it.
- Nothing is persisted on the device beyond the in-memory query cache.

## Testing

Test gate on (`npm run test`, Vitest, `node` environment).

- `src/api/library.test.ts` (fetch stubbed as in `accounts.test.ts`):
  - the first page requests `/v1/library?status=reading_proposal&limit=20` with
    the bearer token and no cursor;
  - a cursor is sent when given;
  - a `LibraryPage` resolves as returned;
  - an error body rejects with `ApiError`;
  - `nextLibraryCursor` returns the cursor for a string and `undefined` for
    `null`.
- `src/components/proposals/spine-look.test.ts`:
  - `spineLook` is deterministic for the same id;
  - every field stays in range for ids `"1"` to `"500"`, including
    `widthPct + offsetPct <= 99`;
  - all six color classes appear across those ids;
  - `votesLabel` covers 0, 1, many, and voted.
- Not unit-tested (UI per coding standards): the page, the spine rendering, and
  the IntersectionObserver wiring. Steps 2 and 3 verify them live against the
  local API, or record them as not observed. There is no Browser tests command.

## Notes for the AI

- Read `prototypes/proposals.html` for exact spacing. Map its tokens to the
  existing Tailwind tokens (`space-7` = 3 rem, `--radius-spine` = `rounded-xs`).
  No raw hex values.
- Keep component files component-only (oxlint `only-export-components`). Logic
  lives in `.ts` files.
- `getSession()?.token` is the token source, following the coding standards.
  Leave the token out of the query key, because `endSession()` clears the cache.
- Adjacent spines can share a color because the look is hash-based. This is
  accepted, since `gap-1` keeps them apart.
- The AppShell content scrolls with the document, so the observer uses the
  viewport (`root: null`).
- The local API runs in Docker. Rebuild it with `--build` after server changes.
  Seeding proposals for step 3 goes through the public API (`createBook`, then
  `createProposal`) with a member token. Never change server code from this
  repository.
- The build-plan line still says "horizontal scroll with covers". Leave the
  user-owned plan as is unless the user asks to reword it.

## Implementation notes

- **Files:** `src/api/library.ts` (+ test), `src/components/proposals/`
  (`spine-look.ts` + test, `useProposedShelf.ts`, `ProposalPile.tsx` with
  `Spine` and `PileEnd`, `PileStates.tsx` with `PileSkeleton` and `EmptyPile`),
  and `src/pages/ProposalsPage.tsx` (with the header inline).
- **Spine heights** come from the prototype's values (32, 38, 40, 52, 54, 56,
  and 74 px; 40 is weighted). `spineLook` uses separate hash bits for color,
  width, offset, and height.
- **Pile end:** "Cargando más propuestas…" wins over the next-page error while
  a retry is running, because TanStack keeps `isFetchNextPageError` true until
  the retry succeeds. `fetchNextPage` is a bound observer method, so the
  `useCallback` wrapper stays stable and the observer is not recreated on
  every render.
- **Final gate (2026-12-03, after the last code change):**
  - `npm run test`: 9 files, 120 tests passed (13 new).
  - `npm run build`: `tsc -b` plus `vite build` succeeded.
  - `npm run lint`: exit 0. The only warning is the one already in
    `src/components/ui/button.tsx:66`.
  - The built CSS contains `wrap-break-word`, `ring-offset-3`, `gap-0.75`,
    `h-13`, `h-15`, `h-18`, and all six `bg-spine-*` classes.
- **Not observed:** none of the live done-whens in steps 2 and 3 (skeleton,
  spines, empty state, `ErrorState` with the API stopped, the profile link,
  scroll load-more with more than 20 proposals). No dev server was running, and
  this skill does not start one. The local API answered `/healthz` 200. Covered
  by Try it now.


<!-- blueprint:completion {"schemaVersion":2,"specBytes":15293,"specSha256":"7178c870b6b5a2b586e6ad8e729d6883c33daf1d7a793414e78fef159ec36b40","branch":"refs/heads/feature/library-of-proposals","head":"f6e8b6628c45fbd9dee24bb8691838e511817f01","baseRef":"refs/heads/main","baseCommit":"f6e8b6628c45fbd9dee24bb8691838e511817f01","sourceTree":"b59e1b26f7d2e5b09b715590ddf274d0d7bf98f4","landing":"local-merge","absentOptional":[]} -->

## Try it now

Run or do:

Start the dev server yourself with `npm run dev` (with the local API running), log in at http://localhost:5173, and tap the **Propuestas** tab (`/proposals`).

Expected:

- "Mate Literario" at the top with a dashed round button on the right that opens Perfil.
- Briefly, grey pile-shaped placeholders.
- Then one pastel spine per open proposal, newest first, each showing its title and a vote count on the right. Spines you voted for have a ring and a dark pill with a check mark.
- With no open proposals: the empty shelf drawing and "Todavía no hay propuestas".
- With more than 20 open proposals: scrolling to the bottom shows "Cargando más propuestas…", then more spines, and finally "No hay más propuestas."

This proves:

The Propuestas tab reads the open proposals from the API and shows them as the spine pile, page by page as you scroll.
