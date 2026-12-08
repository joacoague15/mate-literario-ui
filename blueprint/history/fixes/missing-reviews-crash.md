# Fix: Missing reviews crash

**Type:** Fix
**Status:** verified
**Branch:** fix/missing-reviews-crash

## The problem

When the rating response from `GET /v1/books/{id}/rating` has no `reviews`
array, the proposal page and the review screen crash into React Router's error
screen with `TypeError: summary.reviews is undefined`. API servers built before
the `feat: public reviews` commit (2026-12-07) send no `reviews` array. The
local Docker image built on 2026-12-02 is one of them, and production is too
until the server's `main` is pushed.

- `getBookRating` (`src/api/books.ts:39`) passes the body through unchanged.
  Success bodies aren't shape-checked (see coding standards, Data and API
  Boundaries), so `reviews` arrives as `undefined` even though the generated
  type says it's always present.
- Three places then read it unguarded:
  - `myReview` (`src/components/proposals/review-form.ts:14`), called from
    `ProposalPage.tsx:19` (the crash in the report) and `ReviewPage.tsx:32`;
  - `Reviews` (`src/components/proposals/ProposalDetails.tsx:110-112`,
    Feature 7), which would crash next.

The user's requirement (2026-12-07): the UI must not break when reviews are
missing. It should treat them as an empty list.

## The fix

Normalize at the one boundary where the rating is read for display.
`getBookRating` returns the summary with `reviews: summary.reviews ?? []`, plus a
one-line comment saying why (older API servers omit it). Every reader then gets
an array, with no guard needed in each component.

- `rateBook`'s result stays as it is: `saveReview` ignores it, and the page
  reads the rating again through the invalidated query, which goes through
  `getBookRating`.
- No change to the generated `schema.d.ts`, the types, or any component.
- With a server that sends no `reviews`, the proposal page shows its rating
  row, "Todavía nadie dejó una review.", and the "Dejar review" button. The
  review screen opens with an empty form.
- It must not break: a normal response with `reviews` passes through unchanged
  (the existing `getBookRating` test still checks this), and so do
  `average`, `count`, and `your_score`.

Out of scope:

- Checking the shape of any other success body.
- Handling entries inside `reviews` that are missing fields.
- Prefilling the review screen from an old server. An old server can't report
  my existing review, so the form opens empty. Saving there sends my score, and
  any text becomes a new comment, since old servers allow several.
- Updating or pushing the server.

## Build steps

- [x] **1. Default `reviews` to an empty list in `getBookRating` (tested).**
  - `src/api/books.ts`: `getBookRating` awaits `apiFetch` and returns
    `{ ...summary, reviews: summary.reviews ?? [] }`, with the comment.
  - `src/api/books.test.ts`: a new case where a `200` body without `reviews`
    resolves to the same summary with `reviews: []`. The existing case, a body
    with reviews, still resolves unchanged.
  - **Done when:** the new test passes, and `npm run test`, `npm run build`,
    and `npm run lint` (exit 0) pass.

## Verify

- **Automated:** `npm run test` passes, including the new `getBookRating` case.
- **In the browser**, against an API that sends no `reviews`: either the current
  local Docker image before you rebuild it with `--build`, or a Playwright route
  mock that drops `reviews`.
  1. Open any proposal at `/proposals/<id>`. The page loads with no error
     screen. The rating row shows the stars and the average (or "Sin rating"),
     the reviews area says "Todavía nadie dejó una review.", and the button says
     "Dejar review".
  2. Tap "Dejar review". `/proposals/<id>/review` opens with "Tu review", the
     book title, empty stars ("Sin elegir"), and an empty text box.
- **Regression**, against an API that sends `reviews` (after the Docker
  rebuild, or with a mock): the reviews list and "Editar tu review" behave as in
  Features 7–8.

## Implementation notes

- **Files:** `src/api/books.ts` (`getBookRating` is now `async` and defaults
  `reviews` to `[]`) and `src/api/books.test.ts` (new case: a body without
  `reviews`). No component changed.
- **Live UI check (2026-12-07):** done in Playwright against the running dev
  server (`:5173`) at 390×844, with every `localhost:8080` call mocked by route
  interception. Nothing was written to the local API. The local Docker image
  had already been rebuilt with `reviews`, so a mock was the only way to get an
  old-API response. Observed:
  - Rating without `reviews`: `/proposals/5` loads with no error screen. The
    rating row shows "3.8" (sr "3.8 de 5, 2 ratings"), the reviews area says
    "Todavía nadie dejó una review.", and the button says "Dejar review".
  - Tapping it opens `/proposals/5/review` with "Tu review", "Rayuela",
    "Sin elegir", no radio checked, and an empty text box.
  - Regression, rating with `reviews` including mine: the list shows Joaco
    (3.5 de 5, "Muy bueno") and Bruno (4.0 de 5). The button says "Editar tu
    review", and the review screen opens with score 7 checked and "Muy bueno".
  - No page errors. The console shows only the React DevTools notice.
- **Not observed:** the real old Docker API (it was rebuilt before this check).
- **Final gate (2026-12-07, after the last code change):**
  - `npm run test`: 16 files, 201 tests passed.
  - `npm run build`: succeeded.
  - `npm run lint`: exit 0. The only warning is the one already in
    `src/components/ui/button.tsx:66`.


<!-- blueprint:completion {"schemaVersion":2,"specBytes":5490,"specSha256":"ee939432cf3c539c9f04d59e5ca2ed1c778c81b2a6df4e12deaf661918f2f7b0","branch":"refs/heads/fix/missing-reviews-crash","head":"998a9ade731d59612e15552283139eff170d596d","baseRef":"refs/heads/main","baseCommit":"998a9ade731d59612e15552283139eff170d596d","sourceTree":"23cceb4f8339f0eebdae826713410c8d8c1635e0","landing":"local-merge","absentOptional":[]} -->
