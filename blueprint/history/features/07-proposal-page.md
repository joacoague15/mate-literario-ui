# Feature: Proposal page

**From build-plan:** feature 7
**Build attempt:** 1
**Branch:** feature/proposal-page
**Status:** verified

## Goal

Tapping a spine on the Propuestas pile opens that proposal's page at
`/proposals/:id`. The page has a header with a back arrow, the book's large
cover (or a placeholder), rows for book, author, reading date, and the club's
rating as half-step stars with the average out of 5, and every member's review
with their stars. It follows `single_proposal_screen.png`. The page is read-only;
leaving a review is Feature 8.

## Design reference

- `blueprint/reference/design/single_proposal_screen.png`. The blue outline around
  the cover is a design-tool selection, not part of the design.
- **Header:** the Propuestas header (the 44 px / 1fr / 44 px grid, "Mate Literario"
  centered `text-sm font-medium`, the dashed "Mi perfil" placeholder link at the
  right), plus a 44 px back button at the left with lucide `ArrowLeft`
  (`aria-label="Volver"`).
- **Cover:** centered, about 70% of the column width, 2:3 aspect ratio
  (`aspect-[2/3]`), `object-cover`, small radius (`rounded-xs`), with
  `mt-6 mb-8`.
- **Rows:** full width with `px-6`. Each row is a label at the left and a value
  at the right, `text-sm`, both `uppercase`. Labels are `text-muted-foreground`,
  values `text-foreground` and right-aligned. A 1 px `border-border` line sits
  under each row, with `py-2.5` padding. Labels, in order: "Libro:", "Autor/a:",
  "Fecha de lectura:", "Rating:".
- **Rating value:** five stars about 22 px, filled in a warm yellow, empty in
  near-black, followed by the average in `text-muted-foreground` ("4.0").
- **Reviews:** below the rows (`mt-8`, `px-6`). Each review is the member's name
  (`text-lg`) with their stars (about 16 px) on the same line, then the review
  text (`text-sm`, normal case, `whitespace-pre-line`). Reviews are separated by
  `gap-6`.
- **"Dejar review" button:** shown in the image between the rows and the reviews.
  It's not built here (see Out of scope).
- **Decisions (user, 2026-12-07):** "Dejar review" ships with Feature 8; the
  average shows with a dot ("4.0"), as in the design; the star tokens are
  `#fde68a` and `#141414`.
- **Spine as a link** (from `prototypes/proposals.html` `.spine`):
  - a minimum height of `max(<spine height>, 44px)`;
  - pressed: `brightness(0.92)` and a 6 px shift right (`active:brightness-92
    active:translate-x-1.5`), skipped under `motion-reduce` for the shift;
  - `focus-visible`: a 2 px outline in `outline-foreground` with a 2 px offset.

## In scope

- **Route** `/proposals/:id` under `RequireSession` and `AppShell` in
  `src/App.tsx`. The tab bar stays visible, and the "Propuestas" tab stays
  active (its `NavLink` has no `end`).
- **Spine → link:** each spine in `ProposalPile` becomes a `Link` to
  `/proposals/{proposal.id}`. It keeps its look and its accessible text ("Rayuela,
  2 votos, votaste"), and gains the 44 px minimum height, the pressed state, and
  a visible focus outline.
- **Back button:** if the page was reached inside the app
  (`location.key !== 'default'`), it calls `navigate(-1)` so the pile keeps its
  scroll position. Otherwise it navigates to `/proposals`.
- **Data:** three queries.
  - `['proposal', id]` uses `getProposal`.
  - `['book', bookId]` uses `getBook` and runs once the proposal has loaded.
  - `['rating', bookId]` uses `getBookRating` and also runs once the proposal
    has loaded.
  - All use `getSession()?.token`.
- **Cover:**
  - `book.cover_url` goes only into `<img src>` with `alt="Tapa de {title}"`,
    `referrerPolicy="no-referrer"`, and `decoding="async"`.
  - When `cover_url` is null or the image fails to load (`onError`), a
    placeholder takes the same 2:3 box. It uses the proposal's spine color
    (`spineLook(proposal.id).colorClass`) and shows the title and author
    centered in `text-spine-ink`. It's `aria-hidden`, because the rows carry
    the same text.
- **Rows:**
  - book: `book.title`;
  - author: `book.author`;
  - reading date: "—" with sr-only "sin fecha", because a proposal has no
    reading yet;
  - rating: see below.
- **Rating row** (from `RatingSummary`):
  - five stars from `average` rounded to whole points (half star = 1 point);
  - the visible average out of 5 with one decimal and a dot, as in the design ("4.0");
  - when `average` is null: five empty stars and "Sin rating" instead of the
    number;
  - the stars are `aria-hidden`, and an sr-only text gives the whole value:
    "4.0 de 5, 3 ratings" (singular "1 rating"), or "Sin rating todavía".
- **Reviews** (from `RatingSummary.reviews`, in API order, which is by user id):
  - each shows `display_name`, the stars for `score` (none when `score` is
    null), and `comment.body` when the comment isn't null;
  - an "(editado)" marker in `text-xs text-faint` after the text when
    `comment.edited_at` is set;
  - stars have sr-only text "{n} de 5" (for example "3.5 de 5");
  - names and bodies are member-entered plain text, rendered only as React text;
  - empty list: "Todavía nadie dejó una review." in `text-sm text-muted-foreground`.
- **States:**
  - **Loading** (proposal or book pending): a skeleton cover (the 2:3 box) and
    four skeleton rows inside `role="status"`, with sr-only "Cargando propuesta".
  - **Rating loading:** the rating row value and the reviews area show skeleton
    bars, while the rest of the page is already showing.
  - **Error** (proposal or book failed): the shared `ErrorState` with retry,
    which refetches whichever failed, plus a "Volver a propuestas" link. A
    `404` (bad or unknown id in the URL) shows the shared `not_found` message.
  - **Rating error:** an inline `ErrorState` with retry in place of the rating
    value and reviews, while the book details still show.
  - **`401`:** the global rule ends the session.
- **Page title:** the `h1` is the book title, visually hidden. The header text
  "Mate Literario" stays a `p`, as on Propuestas.

## Out of scope

- The "Dejar review" button and the review screen (Feature 8). Feature 8 adds the
  button together with its route, so no build ever ships a button that leads
  nowhere.
- Voting or unvoting from this page or the pile.
- Proposer name, pitch, vote count on this page (not in the design).
- Real reading dates for read books. A proposal from the proposed pile never has
  a reading, and `getProposal` carries none (Book page, later).
- Deleting or editing a review, files and download, meetings.
- Pre-filling from the pile's cached library entry (an optimization, not
  needed).
- `<ScrollRestoration>` or other router scroll machinery.

## Build loop

- `workflow.stepReview` is `feature`: build all steps, then one feature-level
  review after the last step.
- `workflow.checkpointCommits` is `disabled`: no per-step commits. `/complete`
  creates the feature commit.
- `npm run test`, `npm run build`, and `npm run lint` (exit 0) must pass at the
  end of every step.

## Build steps

- [x] **1. API calls, star math, and star tokens (tested).**
  - `src/api/books.ts`: add `getBook(token, bookId, signal)` (`GET
    /v1/books/{id}`) and `getBookRating(token, bookId, signal)` (`GET
    /v1/books/{id}/rating` → `RatingSummary`).
  - New `src/api/proposals.ts`: `getProposal(token, proposalId, signal)` (`GET
    /v1/proposals/{id}`). Ids go into paths with `encodeURIComponent`.
  - New `src/components/proposals/star-math.ts`:
    - `starFills(points: number | null)` returns five `'full' | 'half' |
      'empty'` values. `points` is 1–10, and null means five empty stars.
      Values are rounded to the nearest whole point first, so an average of
      7.5 gives 8 points, which is four full stars.
    - `formatOutOfFive(points)` returns `points / 2` with one decimal and a dot,
      via `Intl.NumberFormat('en-US', { minimumFractionDigits: 1,
      maximumFractionDigits: 1 })` (8 → "4.0", 7 → "3.5", 7.5 → "3.8").
    - `ratingLabel(summary)` returns "4.0 de 5, 3 ratings", "… 1 rating", or
      "Sin rating todavía".
    - `scoreLabel(score)` returns "3.5 de 5".
  - `src/index.css`: tokens `--star: #fde68a` (the warm yellow, equal to
    `--spine-butter`) and `--star-empty: #141414` (the near-black in the
    image), mapped in `@theme inline` as `--color-star` and
    `--color-star-empty`. Add them to the Styling list in
    `blueprint/context/coding-standards.md`.
  - **Done when:** the new tests pass along with every existing test; build and
    lint pass. No UI change.

- [x] **2. Route, spine links, and the page shell with book details.**
  - `src/App.tsx`: add `{ path: '/proposals/:id', element: <ProposalPage /> }`
    next to `/proposals`.
  - `src/components/proposals/ProposalPile.tsx`: the spine renders as `li >
    Link`. The `Link` carries the spine classes and the inline sizes, using
    `minHeight: max(<h>rem, 2.75rem)`, plus the pressed and focus styles from
    the Design reference.
  - Share the header: move `ProposalsHeader` into
    `src/components/shell/BrandHeader.tsx` with an optional `onBack`. When it's
    set, the left cell shows the back button. Propuestas uses it without
    `onBack`.
  - `src/pages/ProposalPage.tsx` and `src/components/proposals/` components (for
    example `BookCover.tsx` and `ProposalDetails.tsx`, component-only files) hold
    the header with back, the cover or placeholder, the four rows (the rating
    row left as a skeleton in this step), loading, and errors with retry and
    "Volver a propuestas".
  - `useProposalPage(id)` (`src/components/proposals/useProposalPage.ts`)
    holds the three queries. The book and rating queries are `enabled` only
    once `book_id` is known.
  - **Done when:** against the local API (Docker), tapping a spine opens
    `/proposals/{id}` with the cover or placeholder, book, author, and "—".
    - A broken `cover_url` shows the placeholder.
    - Back returns to the pile at the same scroll position.
    - Opening `/proposals/999999` directly shows the not-found error with
      "Volver a propuestas", and back goes to `/proposals`.
    - Spines are at least 44 px tall and show the pressed and focus styles.
    - Build, lint, and test pass.

    Record any state not observed.

- [x] **3. Rating row and reviews.**
  - `src/components/proposals/Stars.tsx`: renders `starFills` as five lucide
    `Star` icons. Each icon is an empty star (`fill-star-empty
    text-star-empty`) with a filled star (`fill-star text-star`) layered on top,
    clipped to half (`[clip-path:inset(0_50%_0_0)]`) or shown whole. The
    component is `aria-hidden`, and its size comes from a prop.
  - The rating row value: stars, the average or "Sin rating", sr-only
    `ratingLabel`, skeleton while loading, and an inline error with retry.
  - The reviews list per In scope, with its own skeleton, empty text, and
    inline error. One rating query feeds both.
  - **Done when:** against the local API, a book with ratings shows the right
    stars and average (for example, scores 8 and 7 give an average of 7.5, which
    shows "3.8" with four full stars), and each review shows name, stars, and
    text.
    - A rating-only review has no text.
    - A commented-only review has no stars.
    - An edited comment shows "(editado)".
    - A book nobody reviewed shows "Sin rating" and the empty text.
    - Build, lint, and test pass.

    Record any state not observed.

## Files / areas

- Changed: `src/api/books.ts` (+ tests), `src/App.tsx`,
  `src/components/proposals/ProposalPile.tsx`, `src/pages/ProposalsPage.tsx`
  (uses the shared header), `src/index.css` (star tokens),
  `blueprint/context/coding-standards.md` (Styling list).
- New: `src/api/proposals.ts` (+ test), `src/components/proposals/star-math.ts` (+
  test), `Stars.tsx`, `useProposalPage.ts`, cover/details/reviews component files,
  `src/components/shell/BrandHeader.tsx`, `src/pages/ProposalPage.tsx`.

## Data / contracts

- `GET /v1/proposals/{id}` returns a `Proposal` in any status. Errors: `404
  not_found` for a malformed or unknown id, and `401`.
- `GET /v1/books/{id}` returns a `Book` (`title` and `author` as plain text;
  `cover_url` is https or null). Errors: `404 not_found`, `401`.
- `GET /v1/books/{id}/rating` returns a `RatingSummary`:
  - `average` is 1–10 with one decimal, or null when nobody rated;
  - `count` is the number of active raters;
  - `your_score` is 1–10 or null;
  - `reviews[]` holds one `RatingReview` per active member who rated,
    commented, or both, ordered by user id and not paginated;
  - each review has `display_name`, `score` (1–10 or null), and `comment`
    (`{ id, body, created_at, edited_at }` or null).

  Errors: `404`, `401`.
- Display math: stars are `round(points)` halved into half steps. The number
  out of 5 is `points / 2` with one decimal and a dot (user decision,
  2026-12-07).
  Nothing is computed from `count` beyond the screen-reader label.
- Cover URL: used only as an image source, never as a link or HTML. A failed load
  falls back to the placeholder.
- Query keys `['proposal', id]`, `['book', bookId]`, and `['rating', bookId]`.
  Feature 8 invalidates `['rating', bookId]` after a review. Nothing is
  persisted.
- Route `/proposals/:id`, using the proposal id (not the book id), because a
  book can have several proposals over time.

## Testing

Test gate on (`npm run test`, Vitest, `node` environment).

- `src/api/books.test.ts` (added) and `src/api/proposals.test.ts`: method, URL
  with an encoded id, bearer token, the result passed through, and an
  `ApiError` on `404`.
- `src/components/proposals/star-math.test.ts`:
  - `starFills` for null, 1, 2, 7, 7.5, 8, 9, and 10;
  - `formatOutOfFive` for 8, 7, 7.5, and 10;
  - `ratingLabel` for null average, `count` 1, and `count` 3;
  - `scoreLabel` for 7 and 10.
- Not unit-tested (UI per coding standards): the page layout, the cover fallback,
  the back behavior, and the spine link styles. Steps 2–3 verify them live (or
  with a mocked API in the browser, as for Feature 6), or record them as not
  observed. There is no Browser tests command.

## Notes for the AI

- The reviews data needs the server change synced in `e30731a` (`reviews` on
  `RatingSummary`). The local Docker API must run that server version; rebuild it
  with `--build` if `reviews` is missing. Production needs it too before this
  ships.
- Proposals can't be deleted through the API. To get live states (ratings,
  edited comments), use existing data or a mocked API in Playwright. Don't seed
  permanent data in the user's database without asking.
- Keep component files component-only (oxlint `only-export-components`).
  `useProposalPage` and the star math live in `.ts` files.
- `spineLook` already gives the placeholder's color. Reuse it, so a book's
  placeholder matches its spine.
- Use `uppercase` CSS for row text instead of changing the strings, so screen
  readers read normal case.

## Implementation notes

- **Files:**
  - `src/api/books.ts` (`getBook`, `getBookRating`) and `src/api/proposals.ts`
    (`getProposal`), with tests;
  - `src/components/proposals/star-math.ts` with tests;
  - `Stars.tsx`, `BookCover.tsx`, `ProposalDetails.tsx` (`ProposalDetails`,
    `ProposalDetailsSkeleton`, `Reviews`), and `useProposalPage.ts`;
  - `src/components/shell/BrandHeader.tsx`;
  - `src/pages/ProposalPage.tsx`;
  - changes in `ProposalPile.tsx`, `ProposalsPage.tsx`, `App.tsx`,
    `src/index.css`, and `coding-standards.md`.
- **Rename:** the spec's `stars.ts` became `star-math.ts`. On Windows' case-
  insensitive file system, TypeScript treated `stars.ts` and `Stars.tsx` as the
  same file and the build failed.
- **Bug fixed during the live check:** in Tailwind v4, `outline-none` sets the
  outline style to `none`, and `focus-visible:outline-2` inherited it, so the
  spine focus outline was invisible. Adding `focus-visible:outline-solid` fixed
  it. Checked with a real Tab: the computed outline is `solid 2px
  rgb(244,244,244)` with a `2px` offset.
- **Rows:** a `dl` with `dt`/`dd` pairs. `uppercase` is CSS only, so the DOM text
  (and what screen readers read) keeps its normal case.
- **Rating error:** the rating row shows "—" with sr-only "no disponible". The
  inline `ErrorState` with retry takes the reviews area. One query feeds both.
- **Live UI check (2026-12-07):** done in Playwright against the running dev
  server (`:5173`) at 390×844, with every `localhost:8080` call and the cover
  host mocked by route interception. Nothing was written to the local API.
  Observed:
  - Spines are links to `/proposals/{id}`, and the shortest is 44 px. The
    keyboard focus outline shows after the fix above.
  - Proposal 1 (cover plus ratings): `img` "Tapa de Sputnik, mi amor", the `h1`
    is the title, the rows are book, author, "—" (sr "sin fecha"), and the
    rating shows 4 stars and "3.8" (sr "3.8 de 5, 3 ratings") for an average of
    7.5.
  - Reviews: Ana shows 4 stars and two lines of text; Bruno shows 3.5 stars,
    text, and "(editado)"; Caro has text and no stars; Dani has 3.5 stars and
    no text. The sr labels "4.0 de 5" and "3.5 de 5" are present.
  - The "Propuestas" tab stays `aria-current="page"` on the proposal page.
  - Back from the pile kept the scroll position (`scrollY` 700 → 700).
  - No cover shows the spine-color placeholder with title and author. A broken
    cover URL (404) also falls back to the placeholder, with no `img` left.
  - Nobody rated: five empty stars, "Sin rating" (sr "Sin rating todavía"),
    and "Todavía nadie dejó una review."
  - Rating `500`: after the query's retries, the inline alert says "Algo salió
    mal… Referencia: req-9", and the book rows stay visible.
  - `/proposals/999999` opened directly shows the `not_found` message plus
    "Volver a propuestas", and Back goes to `/proposals`.
- **Not observed:** the real local API (all calls were mocked), so whether the
  Docker API returns `reviews` is unconfirmed. Not tested on a real iPhone.
- **Final gate (2026-12-07, after the last code change):**
  - `npm run test`: 13 files, 173 tests passed.
  - `npm run build`: succeeded.
  - `npm run lint`: exit 0. The only warning is the one already in
    `src/components/ui/button.tsx:66`.


<!-- blueprint:completion {"schemaVersion":2,"specBytes":18579,"specSha256":"cfc959ab80b1173c7d401129be632a3eb0175e7299854e0f09f3deab4027023b","branch":"refs/heads/feature/proposal-page","head":"d5a66cb22b21202852b28ba22192e4fbd0d54528","baseRef":"refs/heads/main","baseCommit":"d5a66cb22b21202852b28ba22192e4fbd0d54528","sourceTree":"89be9ccfebfcb1d9d267a8a737059d974c906bd2","landing":"local-merge","absentOptional":[]} -->

## Try it now

Run or do:

With `npm run dev` and the local API running (rebuilt with the reviews change), log in at http://localhost:5173, open **Propuestas**, and tap any spine.

Expected:

The address changes to `/proposals/<id>`. You see a back arrow, the book's cover (or a colored card with its title and author), and the rows LIBRO, AUTOR/A, FECHA DE LECTURA ("—"), and RATING. The rating shows five stars and either the average out of 5 (for example "3.8") or "Sin rating". Below are the reviews, or "Todavía nadie dejó una review.". The back arrow returns to the pile where you left it.

This proves:

Tapping a spine opens that proposal's page, which shows the book's details, the club's rating, and the members' reviews.
