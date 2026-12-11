# Feature: Attendance

**From build-plan:** feature 11
**Build attempt:** 1
**Status:** verified
**Branch:** feature/attendance

## Goal

On Home, an admin can mark who attended each book the club is reading or has
read. An icon button to the right of each spine on the reading pile opens a
bottom sheet with every active member and a checkbox. A tap saves right away.
Fast taps across many members are expected and must settle correctly: one
request in flight per member, the last tap wins, members save in parallel, and
a failure only puts that member back. Regular members see Home unchanged.

## Design reference

- `prototypes/home-admin.html`: the pile with the button. Lucide `UserCheck`,
  muted (`text-muted-foreground`) in a 44 px round ghost button, in its own
  column to the right of each spine. The "Miembro" view shows the unchanged
  pile.
- `prototypes/attendance-sheet.html`: the sheet. Its states are loaded,
  saving ("Guardando…" next to the name), failed, loading (skeleton rows),
  error ("Reintentar"), and empty ("Todavía no hay miembros"). The layout:
  - **Header:** "Asistencia" (`text-xl`), the book title under it, then
    "x de y asistieron" (`text-sm text-muted-foreground`), and a 44 px close X
    (lucide `X`) on the right.
  - **Rows:** at least 52 px tall, name on the left (`text-base`, wraps), a
    24 px checkbox on the right, and thin dividers (`border-surface-raised`).
  - **Checkbox:** checked is a `bg-primary` fill with a `text-primary-foreground`
    check (lucide `Check`). Unchecked is a 2 px `border-muted-foreground` with
    `rounded-md`.
- **Tokens:** the prototype's `--check-on`, `--check-ink`, and
  `--check-border` equal the existing `primary`, `primary-foreground`, and
  `muted-foreground` tokens. Nothing new goes into `src/index.css`.
- **Sheet:** the same bottom sheet as `ProposeSheet`: `max-w-app`,
  `rounded-t-2xl`, `bg-popover`, the safe-area bottom padding, and
  `max-h-[85svh]` with the list scrolling inside.

## In scope

- **API clients:**
  - `listMembers` (`GET /v1/users`, admins only, cursor pages up to 100) and
    `listAllMembers`, which follows `next_cursor` like `listWholeShelf`.
  - `listAttendances` (`GET /v1/proposals/{id}/attendances`, not paginated).
  - `confirmAttendance` (`PUT /v1/proposals/{id}/attendances/{user_id}`, no
    body, `200` `Attendance`).
  - `unconfirmAttendance` (`DELETE …/{user_id}`, `204`).
  - Ids are `encodeURIComponent`-ed. Types come from `schema.d.ts`.
- **Admin button on Home's pile:**
  - `ProposalPile` takes an optional per-entry action. `ReadingPile` passes
    the attendance button only when `useSession()?.user.is_admin`.
  - Without an action the pile markup stays exactly as today, so Propuestas
    and non-admin Home don't change.
  - The button's accessible name is "Asistencia de {título}". Tapping the
    spine still opens `/proposals/:id`.
- **Attendance sheet:**
  - It opens for the tapped entry: the title is "Asistencia", the description
    is the book title, and the count is "x de y asistieron".
  - It closes with the X, the overlay, a swipe, or Escape. Focus returns to the
    button that opened it, using the opener pattern from `ProposeSheet`.
  - **Data:**
    - `['members']`: every page of `listAllMembers`.
    - `['attendances', proposalId]`: `listAttendances`.
    - A member is checked when an attendance has their `user_id`.
- **Reusable member list** (`MemberChecklist`):
  - A presentational list of members with names and checkboxes. It takes the
    members, each one's checked and saving state, and an `onCheckedChange`
    callback. It has no data fetching, so member management can reuse it.
  - Members are sorted by `display_name`, A to Z (`localeCompare` with `'es'`,
    base sensitivity), with ties by id.
  - Each row is a `<label>` tied to its checkbox, so tapping the name toggles
    it too.
- **Saving (last tap wins):**
  - A tap flips the checkbox at once.
  - Each member tracks the server state, the wanted state, and whether a
    request is in flight.
  - When nothing is in flight and the wanted state differs from the server
    state, send one request: `confirmAttendance` to check, `unconfirmAttendance`
    to uncheck.
  - On success, record the server state, then send again only if the wanted
    state changed meanwhile. On failure, set the wanted state back to the
    server state for that member only.
  - Members are independent and run in parallel.
  - "Guardando…" (`text-xs text-faint`) shows next to a member's name while
    their request is in flight.
- **Refreshing:**
  - The first tap cancels any in-flight `['attendances', proposalId]` fetch.
  - When the last pending request of the sheet settles, invalidate
    `['attendances', proposalId]` and `['profile']` once, since XP changed and
    my own level card may show it.
  - While any member is wanted ≠ server or in flight, their checkbox shows the
    wanted state, never the refetched list.
- **Failure message:**
  - The text is "No pudimos guardar la asistencia de {nombre}.
    {apiErrorMessage(error)}", in a `role="alert"` line inside the sheet, above
    the list.
  - A new failure replaces the previous one. Closing the sheet clears it.
  - This doesn't use the app toast, which renders under the sheet and shows a
    success check.
  - On `404 not_found` (a member removed since the list loaded), also
    invalidate `['members']`.
  - `401 unauthenticated` ends the session through the existing
    `MutationCache` handler, so requests go through one `useMutation`'s
    `mutateAsync`.
- **Sheet states:**
  - **Loading:** while either query is pending, show about six skeleton rows
    (name bar plus a 24 px box) and a skeleton count line, in a `role="status"`
    region with sr-only "Cargando miembros". No spinner.
  - **Error:** if either query fails, show `ErrorState` with that error and
    "Reintentar", which refetches the failed queries. `403 forbidden` (no
    longer admin) and `404 not_found` (proposal gone) use the existing
    messages.
  - **Empty:** with no active members, show `EmptyState` (`headingLevel="h3"`),
    "Todavía no hay miembros" / "Cuando alguien se sume al club, va a aparecer
    acá para marcar su asistencia."
  - **Loaded:** the count and the list.
- **Count:** "{x} de {y} asistieron". `y` is the number of listed members, and
  `x` is how many of them are shown checked (wanted state). It sits in an
  `aria-live="polite"` region.

## Out of scope

- Member management (grant or revoke admin, remove), and other members'
  profiles.
- Showing removed members who attended. The list is active members only,
  per the plan. Their attendances stay on the server untouched.
- Attendance anywhere but Home's pile: Propuestas, the proposal page, or
  showing attendees to non-admins.
- The pile animation (feature 12).
- Server changes. The API already guarantees idempotent `PUT`/`DELETE` and at
  most one attendance per member and proposal.

## Build loop

`workflow.stepReview` is `feature`: `/implement` builds every step, checking
each `Done when`, then presents one review at the end. `checkpointCommits` is
`disabled`, so there are no per-step commits. `/complete` makes the single
feature commit on `feature/attendance`.

## Build steps

- [x] **1. API clients for members and attendances.**
  - Add `src/api/members.ts` (`listMembers`, `listAllMembers`) and
    `src/api/attendances.ts` (`listAttendances`, `confirmAttendance`,
    `unconfirmAttendance`), in the style of `library.ts` and `profiles.ts`.
  - Add `members.test.ts` and `attendances.test.ts` with a mocked `fetch`.
  - **Done when:** tests cover the exact path, method, and bearer token for
    each call; id encoding; `listAllMembers` following `next_cursor` until
    `null` with `limit=100`; `unconfirmAttendance` resolving on `204`; and an
    `ApiError` with the code for an error body (for example
    `409 proposal_not_picked`). `npm run test` passes.
- [x] **2. Last-tap-wins logic and member ordering.**
  - Add `src/components/attendance/attendance-sync.ts`. These are pure
    functions over a per-member `{ server, wanted, inFlight }` state: start
    from the server list, apply a tap, pick the next request (or none), and
    apply a success or failure. Add a helper that counts shown-checked
    members.
  - Add `src/components/members/member-order.ts`, which sorts by
    `display_name` (es locale, base sensitivity), then id.
  - **Done when:** `attendance-sync.test.ts` covers these sequences:
    - one tap sends one request;
    - on → off → on while the first request is in flight sends nothing more
      if the final state equals the server state after success, otherwise
      exactly one follow-up;
    - a success with no change since sends nothing;
    - a failure reverts only that member;
    - two members are independent;
    - the count follows the wanted state.
  - `member-order.test.ts` covers accents and case ("Ángela" before "bruno"),
    and the id tie-break. `npm run test` passes.
- [x] **3. Checkbox and the reusable `MemberChecklist`.**
  - Add `src/components/ui/checkbox.tsx` with
    `npx shadcn@latest add checkbox`. It's Radix, from the installed
    `radix-ui`, so no new dependency. Style it to the design reference.
  - Add `src/components/members/MemberChecklist.tsx`: sorted rows, each a
    label tied to its checkbox by id, "Guardando…" while saving, and names
    rendered as React text.
  - **Done when:** `npm run build` and `npm run lint` pass. The component
    isn't mounted anywhere yet.
- [x] **4. Attendance sheet and the admin button on Home.**
  - Add `src/components/attendance/AttendanceSheet.tsx` and a
    `useAttendanceToggles(proposalId)` hook. The hook runs the step 2 logic
    with one `useMutation` (`mutateAsync`), cancels the attendance fetch on
    the first tap, invalidates once when everything settles, and keeps the
    failure message.
  - Give `ProposalPile` an optional per-entry action, and render the
    `UserCheck` button for admins in `ReadingPile`. Wire the sheet with all
    four states, the count, the focus return, and closing.
  - **Done when:**
    - `npm run test`, `npm run lint`, and `npm run build` pass.
    - Signed in as an admin against the local API, opening the sheet for a
      read book lists every active member with the right boxes checked.
    - Rapid taps across several members, and on/off/on on one member, end
      with the server matching the final boxes after closing and reopening
      the sheet.
    - The count follows the boxes.
    - A non-admin sees no buttons. Propuestas is unchanged.

## Files / areas

- New:
  - `src/api/members.ts`, `src/api/members.test.ts`
  - `src/api/attendances.ts`, `src/api/attendances.test.ts`
  - `src/components/attendance/attendance-sync.ts`,
    `src/components/attendance/attendance-sync.test.ts`
  - `src/components/attendance/useAttendanceToggles.ts`,
    `src/components/attendance/AttendanceSheet.tsx`
  - `src/components/members/member-order.ts`,
    `src/components/members/member-order.test.ts`
  - `src/components/members/MemberChecklist.tsx`
  - `src/components/ui/checkbox.tsx` (shadcn CLI)
- Changed:
  - `src/components/proposals/ProposalPile.tsx` (the optional action)
  - `src/components/home/ReadingPile.tsx` (the admin button and the sheet)
- Reused:
  - `src/components/ui/sheet.tsx`, `ErrorState`, `EmptyState`, `Skeleton`
  - `apiErrorMessage` and `useSession`
  - `queryClient`'s `MutationCache` (the `401` handling)

## Data / contracts

- `GET /v1/users?limit=100&cursor=…` -> `MemberPage { users: User[], next_cursor }`.
  Admins only (`403 forbidden` otherwise). Active members, ordered by id.
- `GET /v1/proposals/{id}/attendances` -> `AttendanceList { attendances: Attendance[] }`.
  Any member. It's empty for a `reading_proposal`. `404` if the proposal
  doesn't exist.
- `PUT /v1/proposals/{id}/attendances/{user_id}` -> `200 Attendance`.
  - Admins only. Idempotent: confirming again returns the existing attendance
    and doesn't award XP twice.
  - `404 not_found`: the proposal doesn't exist, or the member was removed.
  - `409 proposal_not_picked`: the proposal is still `reading_proposal`.
- `DELETE /v1/proposals/{id}/attendances/{user_id}` -> `204`. Admins only.
  Idempotent: it reverses the XP award, and un-confirming a member who isn't
  confirmed changes nothing.
- **Trust:** the admin check in the UI only hides the button. The server
  enforces admin rights on every call, and a `403` is shown as the forbidden
  message.
- **Concurrency:** the server's idempotency makes duplicate requests harmless.
  The client's one-in-flight-per-member rule keeps the order, so a `DELETE`
  can never overtake a later `PUT` for the same member.
- **Display names** are member-entered plain text, rendered as React text only.

## Testing

- **Unit (Vitest, `npm run test`):**
  - the API clients (step 1);
  - `attendance-sync` and `member-order` (step 2).
  - These are the logic where a wrong answer is possible: request ordering,
    reverting on failure, pagination, and sorting.
- **Not unit-tested,** per the standards: `MemberChecklist`,
  `AttendanceSheet`, and the pile button. Their evidence is the build, lint,
  and the manual run against the local API in step 4's `Done when`. There is
  no Browser tests command.

## Notes for the AI

- Keep the per-member sync state in the hook: a ref for the map plus a state
  tick to re-render, so in-flight callbacks read current values. The pure
  functions in `attendance-sync.ts` decide everything, and the hook only runs
  requests.
- `mutate`'s per-call callbacks fire only for the latest call. Use
  `mutateAsync` and handle each promise.
- `ApiFetchOptions` has no `PUT` body here: `confirmAttendance` sends no body.
- Closing the sheet mid-save doesn't cancel requests. They're idempotent and
  still settle and invalidate. Reopening shows the server list, refreshed once
  they settle.
- The `ProposalPile` change must not alter the markup when there's no action.
  Wrap a spine and its button in a flex row only when an action exists, with
  the spine's width and offset applying inside the remaining space, as in
  `home-admin.html`.
- Copy is Spanish (rioplatense), exactly as written above.

## Implementation notes

- **Toggle semantics (a change from the spec's wording):** each tap flips the
  member's latest *wanted* state, read from the hook's live state. The value
  the Radix checkbox reports is ignored. Radix computes it from the `checked`
  prop it last rendered, so taps faster than a re-render repeat the same value
  and lose a tap. The live check caught this: on → off on one member ended
  checked. `MemberChecklist` keeps its `onCheckedChange(id, checked)` API for
  reuse, and the comment on `toggle` explains why the sheet ignores the value.
- **Visual fixes from the live check:**
  - Checkboxes use `rounded-[6px]`, because the theme's `rounded-md` made
    24 px boxes look like circles.
  - The list container is `overflow-x-hidden`, because shadcn's checkbox hit
    area (`after:-inset-x-3`) overflowed and showed a horizontal scrollbar.
- **Live check (2026-12-11):** run in Playwright at 430 × 900, against the
  local Docker API and `npm run dev`. It used two test accounts:
  `attendance-admin@example.com` (id 18, made admin with the server's
  documented `psql` update) and `attendance-member@example.com` (id 19).
  - **Admin Home:** the `UserCheck` button shows on all 3 read books. The pile
    order (Smoke B 2026-12-21, Smoke A 2026-12-01, Smoke C undated) also
    confirms the API sync fix against a server on the new contract.
  - **Sheet for Smoke A (proposal 5):** 11 active members, sorted by name,
    "0 de 11 asistieron".
  - **Burst 1** (same tick: 4 checks, Prueba member on/off/on, Smoke Member
    on/off): this found the toggle bug above.
  - **Reopen after the fix:** the sheet showed the 6 attendances the server
    held.
  - **Burst 2:** 4 unchecks, Smoke Member off/on/off, and Prueba member
    off/on, with the fix in place.
    - Requests: 7 for 9 taps. Each member got one `DELETE`, plus one `PUT`
      follow-up for Prueba member.
    - UI and server both ended at "1 de 11", Prueba member only.
    - Prueba member's `total_xp` is 10, so XP was awarded once.
  - **Failure:** with the admin's rights revoked in the database, a tap on Ana
    got `403`. Ana went back to unchecked, the alert read "No pudimos guardar
    la asistencia de Ana. No tenés permiso para hacer esto.", and the session
    was kept. Admin rights were then restored.
  - **Non-admin:** 0 attendance buttons on Home (3 spines) and on Propuestas
    (6 spines). Each `<li>` holds just the spine link, as before.
- **Final gate (after the last change):**
  - `npm run test`: 24 files, 256 tests passed.
  - `npx tsc -b`: clean.
  - `npm run lint`: only the existing `button.tsx` warning.
  - `npm run build`: succeeded.


<!-- blueprint:completion {"schemaVersion":2,"specBytes":16926,"specSha256":"f1dc5535317e4a6e4f5fea480c105247e92129142492f1f993b068437c832185","branch":"refs/heads/feature/attendance","head":"b73e1758271a9d4994a0636faeaa866f2c559409","baseRef":"refs/heads/main","baseCommit":"1776378cb75c0749a0f9549e7410929c393829e4","sourceTree":"8f93ee173eccd4e492a9eabd0340ce6b17ef1b88","landing":"local-merge","absentOptional":[]} -->

## Independent review

**Status:** passed
**Target commit:** b73e1758271a9d4994a0636faeaa866f2c559409
**Base commit:** 1776378cb75c0749a0f9549e7410929c393829e4
**Base ref:** main
**Spec hash:** f1dc5535317e4a6e4f5fea480c105247e92129142492f1f993b068437c832185
**Prepared by:** claude
**Builder model:** claude-opus-5-5
**Requested reviewer:** claude
**Requested model:** claude-opus-5-5
**Requested execution:** automatic
**Requested at:** 2026-12-11T15:55:33.080Z
**Workflow:** regular
**Check required:** no
**Reviewer adapter:** claude
**Reviewer model:** claude-opus-5-5
**Reviewer context:** fresh subagent
**Actual execution:** automatic
**Reviewed at:** 2026-12-11T15:58:01Z
**Scope:** current
**Lenses:** quality, security, performance, tests
**Verdict:** passed
**Check result:** not-required

### Handoff

Review the active spec and the complete `1776378cb75c0749a0f9549e7410929c393829e4..b73e1758271a9d4994a0636faeaa866f2c559409` delta in a fresh
session or isolated subagent without the builder conversation. Run all Audit lenses from scratch.
Run Check when required above. Do not edit product code, accept findings, or
reuse the existing findings as the review scope.

### Commands

- `npm run test`: pass (24 files, 256 tests)
- `npm run lint`: pass (0 errors; only the existing `button.tsx` only-export-components warning)
- `npx tsc -b`: pass
- `npm run build`: pass

### Evidence

- Freshness: `HEAD` = target, `git merge-base main HEAD` = base, SHA-256 of `blueprint/context/current-feature.md` (tracked) = spec hash, and the only dirty path was `blueprint/context/review.md`.
- Reviewed the whole delta (15 files): `src/api/members.ts`, `src/api/attendances.ts` and their tests; `src/components/attendance/` (`attendance-sync.ts` and test, `useAttendanceToggles.ts`, `AttendanceSheet.tsx`); `src/components/members/` (`member-order.ts` and test, `MemberChecklist.tsx`); `src/components/ui/checkbox.tsx`; `src/components/proposals/ProposalPile.tsx`; `src/components/home/ReadingPile.tsx`; and the spec.
- Checked against the spec, `AGENTS.md`, `blueprint/context/coding-standards.md`, and the attendance, data model, and pagination passages of `project-overview.md`. Followed callers into `src/lib/query-client.ts` (401 `MutationCache` handling), `src/lib/error-messages.ts`, and TanStack Query 5.108.4's `invalidateQueries`, `refetchQueries`, and `cancelQueries`.
- Security: ids are `encodeURIComponent`-ed, display names render only as React text, the admin check only hides UI (the server enforces it), and no secrets or new dependencies were added. No issues found.
- `ProposalPile` without an action renders the same `<li>` + link markup as before, so Propuestas and non-admin Home are unchanged.
- Last-tap-wins: one request in flight per member, follow-ups come from the latest wanted state, a failure reverts only that member, and a single `useMutation` with `mutateAsync` keeps the 401 handling. The tests cover every sequence the spec names.
- Tests lens: no skipped, focused, or placeholder tests in the delta. The hook and sheet have no unit tests, as the spec and standards intend.

### Findings

- F-11 [P3] open: an earlier refresh can clear the sync map while a later burst's refetch is still pending, so the checkboxes briefly show a stale list (`src/components/attendance/useAttendanceToggles.ts:75`).
- F-12 [P3] open: `params.size` is undefined before Safari 17, so `listMembers` drops `limit` and `cursor` there, and `listAllMembers` loops if the club has more than 50 members (`src/api/members.ts:16`).
- No P0 or P1 findings. Existing F-04 to F-10 were not re-examined; F-07 (P2, fixed) is outside this delta.

### Remaining risk

- Browser behavior (sheet focus return, swipe close, burst taps, the 403 failure path) was not re-run in this review. It relies on the builder's recorded Playwright live check, and no Browser tests command is declared.
- Check was not required and was not run. No dev server or local API was started.
- F-11's race was found by reading the code path. It was not reproduced at runtime.

## Try it now

Run or do:

With the local API and `npm run dev` running, log in at http://localhost:5173/login as an admin. On Inicio, tap the person-with-check icon next to a book, then tick and untick a few members quickly.

Expected:

A sheet titled "Asistencia" opens with the book's name, "x de y asistieron", and every active member sorted by name. Each box flips at once, with "Guardando…" next to the name while saving, and the count updates. Closing and reopening the sheet shows the same boxes.

This proves:

Admins can confirm and un-confirm attendance from Home's pile, and fast taps end in the state you left them.
