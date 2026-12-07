# Feature: Propose a book

**From build-plan:** feature 6
**Build attempt:** 1
**Branch:** feature/propose-a-book
**Status:** verified

## Goal

A member proposes a book from the Propuestas tab. A "Proponer" button (and the
empty pile's "Proponer un libro" action) opens a bottom sheet with the book
name and author, both required. Admins also see an optional cover URL. On
submit the app adds or finds the book, sets its cover when an admin gave one,
and proposes it. The pile refreshes and a short message says what happened:
a new proposal (and the 2 pt it earned) or "already proposed, your vote counts".

## Design reference

- `prototypes/proposals.html`:
  - `.fab` "Proponer": a pill primary button (`.primary`: 52 px tall, `px-6`,
    `text-base font-medium`, `bg-primary text-primary-foreground`, rounded-full)
    with a `Plus` icon. It floats `right-5` and 1 rem above the tab bar, with
    `shadow-float`. Shown with the pile and while loading (`data-only="list
    loading"`), not in the empty state.
  - `.empty` button "Proponer un libro": the same primary pill with `Plus`, as the
    empty state's action. Feature 5 left it out. It comes back now, and the
    empty copy goes back to the prototype's: "Proponé el primer libro y sumás
    2 pt. Los demás lo votan desde acá."
- **The form itself has no design.** Build it from the theme and the existing
  auth form parts:
  - a bottom sheet on `bg-popover` with rounded top corners (`rounded-t-2xl`),
    `bg-scrim` behind it, inside the app column (`max-w-app`, centered);
  - a title "Proponer un libro" and an icon close button (`X`, `aria-label="Cerrar"`);
  - the pill inputs from `AuthField` and the submit pill from `SubmitButton`.
- Decisions (user, 2026-12-07):
  - author is required in the form;
  - only admins see and set the cover URL;
  - no pitch field.

## In scope

- **Opening:** the floating "Proponer" button (pile shown or loading) and the
  empty state's "Proponer un libro" button both open the sheet.
- **Sheet:** a shadcn `Sheet` (Radix Dialog from the installed `radix-ui`) on the
  bottom side. It provides focus trap, `Esc` and the overlay click to close,
  `aria-labelledby` on its title, and focus return to the opener. Initial focus
  goes to the name input.
  - The form resets each time the sheet opens.
  - The sheet scrolls inside itself (`max-h-[85svh] overflow-y-auto`) so the
    phone keyboard can't push fields out of reach.
- **Fields** (`AuthField`: visually hidden label plus placeholder, error under the
  field linked with `aria-describedby`, `aria-invalid`):
  - **Nombre del libro**: required, `maxLength={200}`, `autoComplete="off"`.
  - **Autor/a**: required, `maxLength={200}`, `autoComplete="off"`.
  - **Tapa (dirección https)**: only when `useSession()?.user.is_admin`;
    optional; `type="url"`, `inputMode="url"`, `maxLength={2000}`. Hint: "Opcional.
    La dirección https de la imagen."
- **Client checks before any request** (pure function, tested). The first
  invalid field gets focus, and an error clears when its field changes:
  - name empty or only spaces: "Escribí el nombre del libro";
  - author empty or only spaces: "Escribí el autor o la autora";
  - (admin) cover not blank and not an absolute `https:` URL with a host:
    "La tapa tiene que ser una dirección que empiece con https://".
- **Submit flow** (one mutation; every call is retry-safe on the server):
  1. `createBook({ title, author })`, which returns the new book (`201`) or the
     existing one (`200`);
  2. when an admin gave a cover: `setBookCover(book.id, { cover_url: cover.trim() })`;
  3. `createProposal(book.id, {})`. `201` is a new proposal, `200` means the
     book already had an open proposal and now counts my vote.

  The submit button shows "Proponiendo" with `aria-busy`, and a second submit
  is ignored while pending.
- **Success:**
  - The sheet closes, and `['library', 'reading_proposal']` is invalidated so
    the pile refetches.
  - A `role="status"` banner shows above the pile. It stays until the next
    proposal or until the member leaves the page:
    - `201`: "Propusiste «{title}». Sumaste 2 pt.";
    - `200`: "«{title}» ya estaba propuesto. Sumamos tu voto."

    `{title}` is the book's title as the API returned it, rendered as React
    text.
- **Failure:** the sheet stays open with the values kept, and a `FormErrorAlert`
  (`role="alert"`) appears at the top of the form:
  - `validation_failed`: "Revisá los datos: el nombre y el autor/a pueden tener
    hasta 200 caracteres, y la tapa tiene que ser una dirección https.";
  - anything else: the shared `apiErrorMessage`, plus `errorReference` for
    unexpected errors (same as `authErrorMessage`);
  - `401`: the global rule ends the session and `RequireSession` redirects to
    `/login`;
  - `403` on the cover (admin rights revoked since log in): the shared
    "No tenés permiso" message. The book may exist without the cover, which is
    harmless, because a retry finds the same book.
- **Status codes:** `apiFetch` gains a sibling that also returns the HTTP status,
  because the proposal's `201` and `200` bodies can't be told apart (I may be
  the original proposer of an open proposal).
- **Spacing:** page bottom padding so the last spine and the pile-end text
  scroll clear of the floating button.

## Out of scope

- Pitch field (not in v1 form).
- Voting and unvoting from the pile, and the proposal page (Feature 7).
- Removing a cover, or setting one outside this form (Admin feature).
- Showing the cover anywhere (spines have none; Feature 7 shows it).
- Previewing or loading the cover image to check it exists. The server never
  checks either, and Feature 7 handles a broken image.
- Searching the catalog or suggesting existing books while typing.
- Toasts or a notification system; the banner is page-local.
- Renaming `AuthField` / `FormErrorAlert` / `SubmitButton` to shared names.
- Fixing F-04, F-05, F-06 (open P3 findings from earlier features).

## Build loop

- `workflow.stepReview` is `feature`: build all steps, then one feature-level
  review after the last step.
- `workflow.checkpointCommits` is `disabled`: no per-step commits. `/complete`
  creates the feature commit.
- `npm run test`, `npm run build`, and `npm run lint` (exit 0) must pass at the
  end of every step.

## Build steps

- [x] **1. Status-aware fetch and the three API calls (tested).**
  - `src/api/client.ts`: add `apiFetchWithStatus<T>(path, options): Promise<{
    status: number; data: T }>` with exactly `apiFetch`'s request, error,
    abort, and `204` behavior. `apiFetch` becomes a thin wrapper returning
    `.data`. All existing `client.test.ts` cases must still pass unchanged.
  - `src/api/books.ts`:
    - `createBook(token, body)` sends `POST /v1/books` and returns `Book`;
    - `setBookCover(token, bookId, body)` sends `PUT /v1/books/{id}/cover` and
      returns `Book`;
    - `createProposal(token, bookId, body)` sends `POST /v1/books/{id}/proposals`
      through `apiFetchWithStatus` and returns `{ proposal, created: status === 201 }`.

    Bodies and results use the generated `components['schemas']` types. Ids
    go into the path with `encodeURIComponent`.
  - **Done when:** the new tests (see Testing) and all existing tests pass;
    build and lint pass. No UI change.

- [x] **2. Proposal form logic (tested).**
  - `src/components/proposals/propose-form.ts`:
    - `proposeFormErrors(values, { withCover })` returns field errors per In
      scope. `values` holds `title`, `author`, and `coverUrl`. The cover is
      checked only when `withCover`.
    - `isHttpsUrl(text)` returns true when `new URL(text.trim())` parses with
      the `https:` protocol and a non-empty host.
    - `proposeErrorMessage(error)` maps `validation_failed` to the form message
      and falls back to the shared message plus reference.
    - `proposeSuccessMessage({ title, created })` returns the two banner texts.
    - `proposeBook(token, values, { withCover })` runs the three calls in order:
      it skips the cover when `!withCover` or the cover is blank, and resolves
      `{ title: book.title, created }`.
  - **Done when:** the logic tests pass, including request order and the
    skipped cover call; build and lint pass. No UI change.

- [x] **3. Sheet, form, buttons, and success banner.**
  - `npx shadcn@latest add sheet` generates `src/components/ui/sheet.tsx`. Keep
    it as generated. If the CLI can't reach its registry, stop and report it
    rather than hand-writing a replacement.
  - `src/components/proposals/ProposeSheet.tsx`: the sheet and form, built on
    `AuthField`, `FormErrorAlert`, and `SubmitButton`. Local field state, refs
    for focus, and the mutation via `useMutation(proposeBook)`. On success it
    invalidates the library query, closes, and reports the result to the page.
  - `ProposalsPage`:
    - holds `open` and the success message;
    - renders the floating "Proponer" button when the pile or the skeleton is
      showing. It's a fixed wrapper the width of the column
      (`inset-x-0 mx-auto max-w-app`, `pointer-events-none`), with the button
      `pointer-events-auto` at the right, above the tab bar and the bottom
      safe area;
    - passes an `action` to `EmptyPile` with the "Proponer un libro" button and
      the prototype copy;
    - shows the `role="status"` banner above the pile.
  - **Done when**, against the local API (Docker):
    - a member proposes "name + author" and the sheet closes, the new spine
      appears at the top of the pile, and the banner says "Sumaste 2 pt.";
    - proposing the same book again shows "ya estaba propuesto";
    - empty fields show their errors without a request, and focus goes to the
      first invalid field;
    - an admin sees the cover field, a member doesn't; a non-https cover shows
      the client error;
    - with the API stopped, the alert shows inside the open sheet;
    - `Esc` closes the sheet and focus returns to the button;
    - build, lint, and test pass.

    Record any state not observed.

## Files / areas

- Changed: `src/api/client.ts` (+ `client.test.ts` cases for the new function).
- New: `src/api/books.ts`, `src/api/books.test.ts`.
- New: `src/components/proposals/propose-form.ts`, `propose-form.test.ts`,
  `ProposeSheet.tsx`.
- New (generated): `src/components/ui/sheet.tsx`.
- Changed: `src/pages/ProposalsPage.tsx` (button, sheet, banner, padding),
  `src/components/proposals/PileStates.tsx` (`EmptyPile` takes an action and
  uses the prototype copy).
- Reused unchanged: `src/components/auth/AuthField.tsx`, `AuthFormParts.tsx`,
  `src/lib/error-messages.ts`, `src/lib/session.ts`.

## Data / contracts

- `POST /v1/books` with body `{ title, author }` (each trimmed by the server,
  1–200 chars, no NUL). `201` returns a new `Book`, `200` the existing book
  matched by title + author (case-insensitive), unchanged.
- `PUT /v1/books/{id}/cover` with body `{ cover_url }` (absolute `https`, 1–2000
  chars after trimming). Admins only, otherwise `403 forbidden`. `200` returns
  the `Book`. It replaces an existing cover.
- `POST /v1/books/{id}/proposals` with body `{}`.
  - `201`: a new `reading_proposal`. The caller is the proposer with one vote,
    and the server records 2 XP.
  - `200`: the open proposal already existed. It's returned with the caller's
    vote added (once), and earns no XP.
  - `404 not_found` if the book is missing. `422` is not expected with an
    empty body.
- Every request carries `Authorization: Bearer <token>` from `getSession()`.
- Error codes the form can meet: `validation_failed`, `forbidden`,
  `not_found`, `unauthenticated`, `network_error`, `invalid_response`, and `500`
  (`internal`, which falls to the generic message plus reference).
- Trust boundary: hiding the cover field from members is only a UI choice.
  The server enforces the admin rule.
- Rendering: `book.title` in the banner is member-entered plain text, rendered
  only as React text.
- Cache: invalidate `['library', 'reading_proposal']` on success. Nothing is
  stored on the device.

## Testing

Test gate on (`npm run test`, Vitest, `node` environment).

- `src/api/client.test.ts` (added cases):
  - `apiFetchWithStatus` resolves `{ status: 201, data }` and `{ status: 200, data }`;
  - it throws the same `ApiError` as `apiFetch` on an error body.
- `src/api/books.test.ts` (fetch stubbed as in `accounts.test.ts`):
  - each call's method, URL, JSON body, and bearer token;
  - `createProposal` returns `created: true` for `201` and `false` for `200`.
- `src/components/proposals/propose-form.test.ts`:
  - `proposeFormErrors` covers empty and whitespace-only name and author, the
    cover ignored without `withCover`, and blank, invalid, `http:`, and valid
    `https:` covers;
  - `isHttpsUrl` handles surrounding spaces, `https://` without a host, and a
    relative path;
  - `proposeErrorMessage` maps `validation_failed` and falls back for
    `network_error` and an unknown code with a request id;
  - `proposeSuccessMessage` returns both texts;
  - `proposeBook` (fetch stubbed) makes the calls in order, skips the cover
    when not admin or blank, sends the cover trimmed, and stops at the first
    failure without calling later steps.
- Not unit-tested (UI per coding standards): the sheet, the focus behavior, the
  floating button, and the banner. Step 3 verifies them live, or records them as
  not observed. There is no Browser tests command.

## Notes for the AI

- Follow `useAuthForm`'s pattern for field state, error clearing, and focusing
  the first invalid field. Don't generalize it into a shared hook, because the
  fields and the result differ.
- `ProposeSheet.tsx` exports only components. Logic stays in `propose-form.ts`.
- `radix-ui` is already installed (`@radix-ui/react-dialog` 1.3.1 in the
  lockfile), so the generated sheet adds no dependency. Check `package.json`
  after the CLI runs, and remove anything else it adds.
- Keep `apiFetch`'s signature and behavior identical. Its existing callers and
  tests must not change.
- Send `title` and `author` as typed (the server trims them). Send the cover
  trimmed, because the client check trims it too.
- **Uncommitted work on `main`** (the API contract sync and the plan and
  overview updates) will ride along into this branch. Commit it on `main`
  before `/implement` so this feature's diff stays its own.

## Implementation notes

- **Files:** `src/api/client.ts` (`apiFetchWithStatus`; `apiFetch` wraps it),
  `src/api/books.ts`, `src/components/proposals/propose-form.ts`,
  `ProposeSheet.tsx` (`ProposeButton`, `ProposeSheet`, inner `ProposeForm`),
  `src/components/ui/sheet.tsx` (generated), `PileStates.tsx`, and
  `ProposalsPage.tsx`. Tests: `client.test.ts` (3 added), `books.test.ts`, and
  `propose-form.test.ts`.
- **Generated sheet:** `npx shadcn@latest add sheet` asked whether to overwrite
  `button.tsx`, and the answer was no, so `button.tsx` is unchanged.
  `package.json` is unchanged. One deliberate edit: the overlay uses `bg-scrim`
  (the project token for sheets) instead of `bg-black/10`. The built-in close
  button is turned off (`showCloseButton={false}`) because its label is English
  and it is under 44 px. The sheet uses its own "Cerrar" 44 px button instead.
- **Focus return:** Radix only restores focus to its own `Trigger`, and the sheet
  opens from two different buttons. So `ProposeSheet` remembers the opener in
  `onOpenAutoFocus` and focuses it in `onCloseAutoFocus` while it is still
  connected. After a first proposal from the empty state, that button is gone,
  so focus falls back to Radix's default (the body).
- **Form state:** the form lives inside `SheetContent`, which unmounts on close,
  so every opening starts empty. The mutation's `onSuccess` is an option on
  `useMutation`, so it still invalidates the pile and shows the banner if the
  sheet was closed mid-request.
- **Banner:** the `role="status"` wrapper is always mounted, so screen readers
  announce the message when it appears.
- **Live UI check (2026-12-07):** done in Playwright against the running dev
  server (`:5173`) at 390×844, with every `localhost:8080` call mocked by route
  interception. No data was written to the local API, because proposals can't
  be deleted through it. Observed:
  - The floating button shows with the pile and not in the empty state. The
    empty state's "Proponer un libro" opens the sheet, and the floating button
    appears after the first proposal.
  - Focus starts on the name input. An empty submit shows both field errors,
    makes no request, and focuses the name input; with only the author missing,
    it focuses the author. An error clears when its field changes.
  - Member: no cover field. The calls are `POST /v1/books` and then
    `POST /v1/books/{id}/proposals {}`. The sheet closes, the new spine is first
    in the pile, and the banner says "Propusiste «…». Sumaste 2 pt."
  - Duplicate (`200`): "«Rayuela» ya estaba propuesto. Sumamos tu voto."
  - Admin: the cover field shows with its hint. `http://…` shows the client
    error and focuses the cover field. A valid cover is sent trimmed, in the
    order book, then cover, then proposal.
  - Network failure: the alert shows inside the open sheet, with the values kept.
  - `Esc` closes the sheet and returns focus to "Proponer". So does a
    successful propose from the floating button. The form is empty on reopen.
- **Not observed:** the real server responses, because every call was mocked.
  `403` on the cover and `validation_failed` from the server are covered by unit
  tests only. Not tested on a real iPhone (keyboard and the sheet).
- **Final gate (2026-12-07, after the last code change):**
  - `npm run test`: 11 files, 150 tests passed.
  - `npm run build`: succeeded.
  - `npm run lint`: exit 0. The only warning is the one already in
    `src/components/ui/button.tsx:66`.


<!-- blueprint:completion {"schemaVersion":2,"specBytes":18256,"specSha256":"cd340efd5d7ffdcd905a97c4c45e88eb121cd11ea077fba7246dd549022443b7","branch":"refs/heads/feature/propose-a-book","head":"6b72322ae46d0b59c2be7d89788c1902a484ea92","baseRef":"refs/heads/main","baseCommit":"6b72322ae46d0b59c2be7d89788c1902a484ea92","sourceTree":"644a7a71b3586ae64873d97803fc8b698c4043a2","landing":"local-merge","absentOptional":[]} -->

## Try it now

Run or do:

With `npm run dev` and the local API running, log in at http://localhost:5173, open **Propuestas**, tap **Proponer**, enter a book name and author, and tap **Proponer** in the sheet.

Expected:

The sheet closes. A message appears above the pile: "Propusiste «‹nombre›». Sumaste 2 pt." The new book is the first spine, with "1" and a check mark. Proposing the same name and author again shows "«‹nombre›» ya estaba propuesto. Sumamos tu voto."

This proves:

A member can propose a book from the Propuestas tab, and the app tells a new proposal apart from an existing one.

Note: this writes a real book and proposal to the local database; the API cannot delete them.
