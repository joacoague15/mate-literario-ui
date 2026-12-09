# Fix: Block reviews on proposed books

**Type:** Fix
**Status:** verified
**Branch:** fix/block-reviews-on-proposed-books

## The problem

The server now refuses ratings and reviews on a book the club isn't reading and
hasn't read. The API spec committed in `c9dd4b4` documents it:
- `rateBook` and `createComment` answer `409 book_not_read` ("this book can be
  reviewed only once the club is reading it or has read it");
- existing comments on such a book stay and can still be edited or deleted;
- existing ratings can't be changed until the club reads the book.

The UI doesn't know this rule yet:

- **Proposal page** (`src/pages/ProposalPage.tsx:39-45`): "Dejar review" /
  "Editar tu review" shows on every proposal, including ones that are only
  proposed (`proposal.status === 'reading_proposal'`).
- **Review screen** (`src/pages/ReviewPage.tsx`): it opens the form for any
  proposal. `saveReview` always calls `rateBook` first, so saving on a proposed
  book fails, even when only editing an existing review.
- **Error text** (`src/lib/error-messages.ts`): `book_not_read` has no message,
  so the member sees the generic "Algo salió mal. Probá de nuevo en un rato."
  with a "Referencia: …" line, as if it were a bug.

## The fix

- **Message:** add `book_not_read: 'Vas a poder dejar tu review cuando el club
  lea este libro.'` to `MESSAGES`. Known codes get no "Referencia" line, so the
  review form's error alert and any other caller show this text.
- **Rule helper:** add `canReview(status)` to
  `src/components/proposals/review-form.ts`. It is `true` for
  `currently_reading` and `already_read`, and `false` for `reading_proposal`.
- **Proposal page:** when `canReview(proposal.status)` is false, show a short
  note in place of the button: the same sentence, `text-sm
  text-muted-foreground`, centered, in the button's spot (`mx-6 mt-8`). The
  reviews list below stays, so old reviews on a proposed book are still
  visible. Read books keep the button exactly as today.
- **Review screen:** when the proposal loads with `canReview` false, show the
  same sentence and the existing "Volver" link instead of the form. This covers
  a direct visit or a stale link. The heading "Tu review" stays.
- If the server still answers `409 book_not_read` (for example, the status
  changed while the form was open), the form shows the new message through
  `reviewErrorMessage` as it does for any API error. No other handling is needed.

It must not break:
- reviews on currently-reading and already-read books, including "Editar tu
  review", the prefill, and the toast;
- the `already_commented` handling;
- the proposal page's loading and error states;
- the reviews list on every proposal.

Known limitation, kept on purpose: the server's rule is per **book** (any of
its proposals reading or read), while the UI checks this **proposal**'s
status. If a book the club already read is proposed again, its new open
proposal hides the button even though the server would accept a review. The
older proposal's page still has it. Covering that would need extra data the
proposal page doesn't load. The plan treats it as a later concern.

Out of scope:
- deleting comments;
- showing reviews or ratings differently on proposed books;
- any other API change in `c9dd4b4`.

## Build steps

- [x] **1. Hide reviewing on proposed books and explain why.**
  - `src/lib/error-messages.ts`: the `book_not_read` message.
  - `src/lib/error-messages.test.ts`: add `book_not_read` to the known-codes
    table.
  - `src/components/proposals/review-form.ts`: `canReview(status)`.
  - `src/components/proposals/review-form.test.ts`:
    - `canReview` is true for both read statuses and false for
      `reading_proposal`;
    - `reviewErrorMessage` for a `409 book_not_read` is the new sentence with
      no "Referencia".
  - `src/pages/ProposalPage.tsx` and `src/pages/ReviewPage.tsx`: the note in
    place of the button and the form when `canReview` is false.
  - **Done when:** `npm run test`, `npm run build`, and `npm run lint` (exit 0)
    pass. In the browser:
    - a proposed book's page shows the note and no review button;
    - its `/review` URL shows the note and "Volver", with no form;
    - a read book still shows "Dejar review" / "Editar tu review" and saves.

## Verify

- **Automated:** `npm run test` passes, including the new `canReview`,
  `book_not_read` message, and `reviewErrorMessage` cases. `npm run build` and
  `npm run lint` pass.
- **In the browser** (Playwright with the API mocked, as before, or the local
  Docker API rebuilt with `--build`):
  1. Open a proposal with status `reading_proposal`. There's no "Dejar review";
     the note "Vas a poder dejar tu review cuando el club lea este libro." is
     there, and the reviews list still shows below it.
  2. Go to that proposal's `/review` directly. "Tu review", the note, and
     "Volver" show, with no stars or text box.
  3. Open a proposal with status `already_read`. "Dejar review" shows, the
     review screen opens, and saving shows the toast.
  4. Force a `409 book_not_read` on save (mock). The form's alert shows the new
     sentence with no "Referencia".

## Implementation notes

- **Files:**
  - `src/lib/error-messages.ts`: an exported `BOOK_NOT_READ_MESSAGE` and
    `book_not_read` in `MESSAGES`. The constant keeps the one sentence shared
    by the error map and both pages instead of three copies. This was added
    beyond the spec, with no behavior change.
  - `src/lib/error-messages.test.ts`: `book_not_read` in the known-codes table.
  - `src/components/proposals/review-form.ts`: `canReview(status)`.
    `src/components/proposals/review-form.test.ts`: 2 `canReview` cases and 1
    `reviewErrorMessage` case for `409 book_not_read` (no "Referencia").
  - `src/pages/ProposalPage.tsx`: the note in place of the review link when
    `canReview` is false.
  - `src/pages/ReviewPage.tsx`: the note and "Volver" instead of the form when
    the loaded proposal can't be reviewed.
- **Live UI check (2026-12-09):** done in Playwright against the running dev
  server (`:5173`) at 390×844, with every `localhost:8080` call mocked by route
  interception. Nothing was sent to the real API. Observed:
  - **Proposed** (`reading_proposal`, `/proposals/p1`): there's no review link,
    and the note "Vas a poder dejar tu review cuando el club lea este libro."
    sits under the rating row. Another member's old review ("Reseña vieja")
    still shows.
  - **Direct `/proposals/p1/review`:** "Tu review", the note, and "Volver" →
    `/proposals/p1`. There are no radios or text box.
  - **Already read** (`/proposals/p2`): "Dejar review" opens the form. Saving
    4 stars sent `PUT /v1/books/b2/rating`, returned to the proposal page, and
    showed the toast "Guardamos tu review.".
  - **Currently reading** (`/proposals/p3`): "Dejar review" shows.
  - **Forced `409 book_not_read`** on save: the form's alert reads "Vas a
    poder dejar tu review cuando el club lea este libro." with no
    "Referencia".
  - Console errors are only the mock's `404`s for `/v1/users/me` and the
    deliberate `409`.
- **Not observed:** the real server's `book_not_read` response (the local
  Docker API wasn't used).
- **Final gate (2026-12-09, after the last code change):**
  - `npm run test`: 19 files, 220 tests passed (216 before, plus 4 new).
  - `npm run build`: succeeded.
  - `npm run lint`: exit 0. The only warning is the one already in
    `src/components/ui/button.tsx:66`.


<!-- blueprint:completion {"schemaVersion":2,"specBytes":7494,"specSha256":"8fb6a715552bd770c99adf3e4fb09498b254f82807c51bcb43e0702996adfe1e","branch":"refs/heads/fix/block-reviews-on-proposed-books","head":"c691be5e76939f9d9598c3845f9ea7cca3fc19f6","baseRef":"refs/heads/main","baseCommit":"c691be5e76939f9d9598c3845f9ea7cca3fc19f6","sourceTree":"a08c4786b1fc3c3a6416b39868000819ab9127ed","landing":"local-merge","absentOptional":[]} -->

## Try it now

Run or do:

With `npm run dev` running and logged in, open a proposal that is only proposed (from the Propuestas pile), then one the club is reading or has read (from the Inicio pile).

Expected:

The proposed one shows "Vas a poder dejar tu review cuando el club lea este libro." where the "Dejar review" button used to be. The read one still shows "Dejar review" or "Editar tu review" and saves normally.

This proves:

Reviewing is offered only on books the club is reading or has read, and members see why when it isn't.
