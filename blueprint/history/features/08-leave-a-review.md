# Feature: Leave a review

**From build-plan:** feature 8
**Build attempt:** 1
**Branch:** feature/leave-a-review
**Status:** verified

## Goal

The proposal page gets its "Dejar review" button. It opens a review screen at
`/proposals/:id/review` where I set my rating with five stars in half steps
(half star = 1 point, the API's score 1–10) and optionally write my review. If I
already left one, the screen opens with my stars and text filled in and saves as
an edit. After saving, I'm back on the proposal page, a short toast confirms the
save, and my rating and review show up there.

## Design reference

- **"Dejar review" button:** from `single_proposal_screen.png`. It's a full-width
  pill below the rows, between them and the reviews (`mx-6 mt-8`), in
  `bg-primary text-primary-foreground`, 52 px tall (`h-13`), `text-base`, with
  the label followed by a lucide `Plus` icon.
- **Review screen:** no design exists. Build it from the theme and existing
  parts:
  - `BrandHeader` with back;
  - a `text-xl font-medium` heading "Tu review", with the book title below it in
    `text-sm text-muted-foreground`;
  - the star picker (large stars, `size-12`, the `Stars` look: `fill-star` and
    `fill-star-empty`) with the current value next to it ("3.5" or "Sin elegir")
    in `text-muted-foreground`;
  - a `textarea` with the pill-input look turned into a rounded box
    (`rounded-2xl border border-input bg-transparent px-5 py-4 text-base`,
    focus ring as in `AuthField`);
  - `FormErrorAlert` and `SubmitButton` from the auth form parts.
- **Toast:** no design exists. It's a pill floating above the tab bar,
  centered in the column (`bottom-[calc(4rem+env(safe-area-inset-bottom)+1rem)]`),
  `bg-popover text-foreground shadow-float rounded-full px-5 py-3 text-sm`, with
  a lucide `Check` in `text-success` before the text.
- Decisions (user, 2026-12-07):
  - half star = 1 point;
  - the button ships with this feature (not Feature 7);
  - averages display with a dot;
  - the label is "Editar tu review" when I already have one;
  - existing review text can't be emptied;
  - a successful save shows a toast.

## In scope

- **Button on the proposal page:** a `Link` to `/proposals/{id}/review` styled as
  the pill above, placed between the rows and the reviews.
  - It shows once the book has loaded.
  - The label is "Dejar review" when I have no review, and "Editar tu review"
    when the rating summary has an entry for me (`reviews[].user_id ===
    session user id`).
  - While the rating is still loading, it says "Dejar review".
- **Route** `/proposals/:id/review` under `RequireSession` and `AppShell`, next to
  `/proposals/:id`. It reuses `useProposalPage(id)`, so the proposal, book, and
  rating come from the cache when you arrive from the proposal page.
- **Prefill:** my entry in `reviews` gives the starting score (`score`, may be
  null) and the starting text (`comment.body`, or empty).
  - The form state starts from the loaded data once, so a background refetch
    never overwrites what I'm typing.
  - The screen waits for the rating to load before showing the form, so the
    prefill is right.
- **Star picker:** a `fieldset` with `legend` "Tu rating" (visually hidden),
  holding ten native radio inputs (`name="score"`, values 1–10), visually hidden.
  - Each radio is the `label` covering one half of a star: the left half of star
    *k* is `2k−1`, the right half `2k`. Each half is at least 24 × 48 px with
    `size-12` stars (WCAG 2.5.8).
  - Each radio's accessible name is `scoreLabel(n)` ("3.5 de 5").
  - The stars show the selected value through `starFills`.
  - Arrow keys move between values (native radio behavior).
  - A visible focus ring (`ring-3 ring-ring`) wraps the picker while any radio
    has focus (`focus-within` / `has-[:focus-visible]`).
  - No hover-only preview.
- **Text:** a `textarea` with the visible label "Tu review (opcional)", `rows={6}`,
  `maxLength={5000}`, kept as typed (the server trims).
- **Client checks before any request** (pure, tested). The first invalid field
  gets focus, and errors clear when their field changes:
  - no score: "Elegí cuántas estrellas le das" (focus the selected radio or the
    first one);
  - I already have a comment and the text is empty or only spaces: "Tu review no
    puede quedar vacía". There's no delete here (see Out of scope).
- **Save flow** (one mutation, `saveReview`):
  1. `rateBook(bookId, { score })`, always sent. It's retry-safe and replaces my
     score.
  2. Then the text, after trimming:
     - empty, and I have no comment: skip;
     - I have no comment: `createComment(bookId, { body })`;
     - I have a comment and the trimmed text differs from its body:
       `updateComment(commentId, { body })`;
     - I have a comment and the text is unchanged: skip. The server sets
       `edited_at` even for an identical body, and skipping avoids a false
       "(editado)".
  3. On success:
     - invalidate `['rating', bookId]`;
     - show the toast: "Guardamos tu review." for a first review (I had no
       review before), "Actualizamos tu review." for an edit;
     - go back: `navigate(-1)` when reached inside the app, otherwise replace
       with `/proposals/{id}`.

  The proposal page then shows the new stars, average, and review, with the
  toast over it.
  - The submit button shows "Guardando" with `aria-busy`, and a second submit is
    ignored while pending.
- **Errors:** the form stays with the values kept, and a `FormErrorAlert`
  (`role="alert"`) appears at the top:
  - `validation_failed`: "Revisá los datos: la review puede tener hasta 5000
    caracteres.";
  - `already_commented` (a comment was created from another device after this
    screen opened): the shared message, newly added to
    `src/lib/error-messages.ts`: "Ya dejaste una review de este libro.
    Recargá la pantalla para editarla." The rating query is invalidated so the
    next visit loads it;
  - others: the shared `apiErrorMessage`, plus `errorReference` for unexpected
    errors;
  - `401`: the global session rule.

  A failure after the rating was saved leaves the new score stored, which is
  harmless. A retry sends both again.
- **Screen states:**
  - **Loading** (proposal, book, or rating pending): skeletons for the heading,
    the stars row, and the text box inside `role="status"` with sr-only
    "Cargando".
  - **Load error:** `ErrorState` with retry (refetches whichever failed), plus a
    "Volver" link to `/proposals/{id}`. A `404` shows the shared `not_found`
    message.
- **Page title:** a visible `h1` "Tu review".
- **Toast (app-wide, minimal):**
  - `src/lib/toast.ts` is a tiny store in the same
    `useSyncExternalStore` style as `src/lib/session.ts`.
    `showToast(message)` replaces the current toast and hides it after 4 s;
    `useToast()` reads it.
  - `src/components/shell/Toaster.tsx` is rendered once in `AppShell`, so the
    toast survives the navigation back. Its `role="status"` wrapper is always
    mounted, so screen readers announce the message.
  - It has no close button and nothing to click, so it can't block the tab bar
    for long. It fades in and out, and the fade is skipped under
    `motion-reduce`.
  - This needs no new dependency. A shadcn/sonner toaster isn't needed for one
    message.

## Out of scope

- Deleting my review or my rating. Ratings can't be removed through the API,
  and deleting a comment belongs to the Book page.
- Confirming before leaving with unsaved changes.
- A toast queue, actions inside the toast, or moving Feature 6's propose banner
  to the toast.
- Showing who else reviewed on this screen, or editing someone else's review.
- Voting, files, meetings.
- Fixing F-04, F-05, F-06.

## Build loop

- `workflow.stepReview` is `feature`: build all steps, then one feature-level
  review after the last step.
- `workflow.checkpointCommits` is `disabled`: no per-step commits. `/complete`
  creates the feature commit.
- `npm run test`, `npm run build`, and `npm run lint` (exit 0) must pass at the
  end of every step.

## Build steps

- [x] **1. API calls, review logic, and the new error message (tested).**
  - `src/api/books.ts`:
    - `rateBook(token, bookId, body)` sends `PUT /v1/books/{id}/rating` and
      returns `RatingSummary`;
    - `createComment(token, bookId, body)` sends `POST /v1/books/{id}/comments`
      and returns `Comment`.
  - New `src/api/comments.ts`: `updateComment(token, commentId, body)` sends
    `PUT /v1/comments/{id}` and returns `Comment`.
  - Ids go into paths with `encodeURIComponent`.
  - New `src/components/proposals/review-form.ts`:
    - `myReview(summary, userId)` returns `{ score, commentId, body }` or null;
    - `reviewFormErrors({ score, text }, { hasComment })`;
    - `reviewErrorMessage(error)`;
    - `saveReview(token, { bookId, score, text, existing })` runs the calls
      and branches as described in In scope.
  - `src/lib/error-messages.ts`: add `already_commented` (and its test case).
  - New `src/lib/toast.ts` with tests: show, replace, and hide after 4 s, using
    `vi.useFakeTimers()`.
  - **Done when:** the new tests (see Testing) and all existing tests pass; build
    and lint pass. No UI change.

- [x] **2. The button, the route, and the review screen with prefill.**
  - `src/App.tsx`: add `{ path: '/proposals/:id/review', element: <ReviewPage /> }`.
  - `ProposalPage`: the "Dejar review" / "Editar tu review" `Link` pill between
    `ProposalDetails` and `Reviews`.
  - `src/components/proposals/StarPicker.tsx`: the radio fieldset over the stars.
    It takes `value`, `onChange`, `error`, and an input ref for focus. It reuses
    `starFills` and the `Stars` look; `Stars.tsx` itself stays unchanged.
  - `src/pages/ReviewPage.tsx` and `src/components/proposals/ReviewForm.tsx`
    (component-only) hold the header with back, the heading and book title, the
    loading and error states, and the form with its prefill. Submitting is
    wired in step 3.
  - **Done when:** against the local API (or a mocked API in the browser):
    - the button reads "Dejar review" with no review of mine, and "Editar tu
      review" with one;
    - tapping it opens `/proposals/{id}/review` with the book title, and with
      my stars and text when I have a review;
    - tapping a half star selects it ("3.5"), and arrow keys change the value;
    - the screen reader names read "N de 5";
    - back returns to the proposal page;
    - build, lint, and test pass.

- [x] **3. Save, errors, and return.**
  - `src/components/shell/Toaster.tsx` goes in `AppShell`.
  - `ReviewForm` runs the client checks and `useMutation(saveReview)`. On
    success it invalidates `['rating', bookId]`, calls `showToast` with the
    first-review or edit text, and goes back. On failure it
    shows the alert, and on `already_commented` it also invalidates the rating
    query.
  - **Done when:** against the local API (or a mocked API):
    - saving 4½ stars with text sends `PUT …/rating {score: 9}` and then
      `POST …/comments`, returns to the proposal page with the toast "Guardamos
      tu review." (gone after about 4 s), and my review there shows 4½ stars and
      the text, with the average updated;
    - an edit shows "Actualizamos tu review.";
    - editing only the stars sends no comment request, and my review shows no
      "(editado)";
    - editing the text sends `PUT /v1/comments/{id}`;
    - no stars shows the error without a request;
    - emptying an existing text shows the error;
    - with the API stopped, the alert shows and the values are kept;
    - build, lint, and test pass.

    Record any state not observed.

- [x] **4. Repair F-07: branch the save on the seeded review, not live data.**
  - `ReviewForm` captures `existing` once (`const [seed] = useState(existing)`)
    and uses `seed` for the initial values, the `hasComment` check, and
    `saveReview`, so a rating refetch on window focus can't change which
    comment the save writes or revert a newer edit from another device.
  - After `409 already_commented`, the next save tries to create again and
    shows the same message, instead of overwriting the other device's comment.
  - **Done when:** `ReviewForm` reads `existing` only in the `useState`
    initializer; the stars-only edit still sends no comment request (same
    `saveReview` branching, covered by its tests); build, lint, and test pass.

## Files / areas

- Changed: `src/api/books.ts` (+ tests), `src/lib/error-messages.ts` (+ test),
  `src/App.tsx`, `src/pages/ProposalPage.tsx`, `src/components/shell/AppShell.tsx`
  (renders the `Toaster`).
- New: `src/api/comments.ts` (+ test), `src/components/proposals/review-form.ts`
  (+ test), `StarPicker.tsx`, `ReviewForm.tsx`, `src/pages/ReviewPage.tsx`,
  `src/lib/toast.ts` (+ test), `src/components/shell/Toaster.tsx`.
- Reused: `useProposalPage`, `BrandHeader`, `Stars` / `star-math`, `AuthFormParts`,
  `ErrorState`, `Skeleton`, `useSession`.

## Data / contracts

- `PUT /v1/books/{id}/rating` with body `{ score }`.
  - `score` is an integer 1–10. A decimal or a string is a `400`; missing,
    `null`, or out of range is a `422`.
  - `200` returns the `RatingSummary` with `reviews`. The call sets or replaces
    my score and is retry-safe. A rating can't be removed.
  - Errors: `404`, `401`.
- `POST /v1/books/{id}/comments` with body `{ body }` (trimmed, 1–5000 code
  points, no NUL).
  - `201` returns a `Comment` with `edited_at: null`.
  - `409 already_commented` means I already have a live comment on the book.
  - Errors: `404`, `422`, `401`.
- `PUT /v1/comments/{id}` with body `{ body }`, author only.
  - `200` returns a `Comment`. It sets `edited_at` even when the body is
    unchanged.
  - `403 forbidden` means another member's comment, `404 not_found` means it's
    missing or deleted.
  - Errors: `422`, `401`.
- Trusted actor: the server takes the rater and author from the token. The UI
  sends no user id. "Mine" in the UI (`reviews[].user_id === session.user.id`)
  only decides the prefill and the label. The server enforces authorship on
  edit.
- Score mapping: half star = 1 point. Stars *k* left/right = `2k−1` / `2k`.
- Rendering: the review text is plain text, rendered only as React text (the
  proposal page already does `whitespace-pre-line`).
- Cache: invalidate `['rating', bookId]` after a save and after
  `already_commented`. Nothing is stored on the device.
- Route `/proposals/:id/review` (the proposal id, like the proposal page).

## Testing

Test gate on (`npm run test`, Vitest, `node` environment).

- `src/api/books.test.ts` (added) and `src/api/comments.test.ts`: method, URL with
  an encoded id, JSON body, bearer token, and the result passed through.
  `createComment` rejects with `ApiError` `already_commented` on `409`.
- `src/components/proposals/review-form.test.ts`:
  - `myReview`: no entry, an entry with score only, comment only, and both;
  - `reviewFormErrors`: no score; the text empty, with and without an existing
    comment; whitespace only;
  - `reviewErrorMessage`: `validation_failed`, `already_commented`, `network_error`,
    and an unknown code with a request id;
  - `saveReview` returns whether this was a first review (no review before), for
    the toast text.
  - `saveReview` (fetch stubbed):
    - rating then create;
    - rating only when the text is blank and there's no comment;
    - rating then update when the text changed;
    - rating only when the text is unchanged (compared trimmed);
    - stops after a failed rating without calling the comment endpoints.
- `src/lib/error-messages.test.ts`: the `already_commented` row.
- `src/lib/toast.test.ts`, with fake timers:
  - `showToast` sets the message;
  - a second call replaces it and restarts the 4 s timer;
  - the toast clears after 4 s;
  - subscribers are notified.
- Not unit-tested (UI per coding standards): the button label, the star picker
  interaction, focus, prefill timing, and navigation. Steps 2–3 verify them live
  or with a mocked API in Playwright, or record them as not observed. There is
  no Browser tests command.

## Notes for the AI

- Seed the form from the loaded data exactly once. Mount `ReviewForm` only after
  the rating has loaded and pass the initial values as props, so later refetches
  don't reset it.
- Ten visually hidden native radios give keyboard, screen reader, and touch
  behavior for free. Don't build a custom slider. Make each `label` cover its
  half star with absolute positioning over a `size-12` star.
- Keep component files component-only. The logic lives in `review-form.ts`.
- Proposals, ratings, and comments can't be cleaned up through the API in a way
  that removes a rating. Check the UI with a mocked API in Playwright, as in
  Features 6–7, unless the user OKs writing to the local database.
- The local Docker API and production must run the server version with
  `reviews` and the one-comment rule (`409 already_commented`).


<!-- blueprint:completion {"schemaVersion":2,"specBytes":16986,"specSha256":"b7bd6cf505e1a63a8acd356b72283e36f754cc6dd01bb2381b62f9755ced7f1f","branch":"refs/heads/feature/leave-a-review","head":"ed07dad438f143a52770612b29f12a042abda16e","baseRef":"refs/heads/main","baseCommit":"ed07dad438f143a52770612b29f12a042abda16e","sourceTree":"827ca2ef8f2340e9ce312dbfafa83edffc4623e7","landing":"local-merge","absentOptional":[]} -->

## Try it now

Run or do:

With the local API running and `npm run dev` started (you start it), log in, open a proposal at `http://localhost:5173/proposals/<id>`, tap "Dejar review", then tap the left half of the fourth star. Don't press Guardar.

Expected:

The page `/proposals/<id>/review` opens with the heading "Tu review" and the book title under it. The first three stars are full, the fourth is half full, and "3.5" appears next to them. If you already reviewed that book, the button says "Editar tu review" and the screen opens with your stars and text filled in.

This proves:

The new button opens the review screen, the half-star picker maps taps to values, and an existing review fills in the form. It saves nothing, so nothing is written to your database.
