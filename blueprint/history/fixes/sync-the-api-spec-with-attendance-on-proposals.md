# Fix: Sync the API spec with attendance on proposals

**Type:** Fix
**Status:** verified
**Branch:** fix/sync-the-api-spec-with-attendance-on-proposals

## The problem

`api/openapi.yaml` was replaced with the server's new contract (uncommitted),
but `src/api/schema.d.ts` wasn't regenerated. The new contract:

- **Removes readings and meetings:** `getReading`, `/v1/readings/*`,
  `createMeeting`, `listMeetings`, `getMeeting`, `updateMeeting`, and the
  `Reading`, `Meeting`, and `MeetingRequest` schemas.
- **Moves a reading onto its proposal:** `Proposal` gains the required
  nullable fields `picked_by`, `picked_at`, `starts_on`, and `ends_on`.
  `LibraryEntry` drops `reading` and is now `{ book, proposal }`.
  `finishReading` is now `PUT /v1/proposals/{id}/finished`.
- **Moves attendance onto the proposal:** `listAttendances`,
  `confirmAttendance`, and `unconfirmAttendance` are now under
  `/v1/proposals/{id}/attendances[/{user_id}]`. `Attendance` has
  `proposal_id` instead of `meeting_id`.
- **Renames a profile field:** `Profile.meetings_attended` becomes
  `books_attended`.
- **Changes the error codes:** `409 reading_finished` is gone, and
  `409 proposal_not_picked` is new (confirming attendance for, or finishing, a
  proposal the club hasn't picked).

Once the types are regenerated, the app no longer matches them:

- `src/components/home/reading-pile.ts:4` sorts Home's pile by
  `entry.reading?.starts_on`. That field no longer exists, which breaks the
  build. Against a server already on this contract, every book counts as
  undated, so the pile loses its date order.
- The test fixtures build `Proposal`, `LibraryEntry`, and `Profile` objects
  in the old shape: `src/api/library.test.ts`, `src/api/proposals.test.ts`,
  `src/api/books.test.ts`, `src/components/home/reading-pile.test.ts`,
  `src/components/proposals/propose-form.test.ts`, and
  `src/api/profiles.test.ts` (`meetings_attended`). `tsc -b` type-checks
  `src/`, tests included.
- `src/lib/error-messages.ts` still has a message for `reading_finished`, and
  none for `proposal_not_picked`.

The app calls no reading, meeting, or attendance endpoint yet, so nothing
else uses the removed operations.

## The fix

- **Regenerate the types:** run `npm run api:types`. Never edit
  `schema.d.ts` by hand. Commit it together with `api/openapi.yaml`, as
  `AGENTS.md` requires.
- **Home pile order:** `startsOn(entry)` in `reading-pile.ts` reads
  `entry.proposal.starts_on`. The rule stays the same: reading now first, then
  by start date (newest first), with undated readings last, and ties keeping
  their incoming order. Update the doc comment wording if it mentions the
  reading object.
- **Fixtures:**
  - Update the test fixtures to the new shapes: add the four new `Proposal`
    fields, and drop `reading` from library entries.
  - `reading-pile.test.ts` puts the start date on the proposal. Its case "the
    date or the whole reading is missing" becomes one case: `starts_on` is
    `null`.
  - `profiles.test.ts` uses `books_attended`.
  - The expected values stay the same.
- **Error messages:**
  - In `src/lib/error-messages.ts` and its test, remove `reading_finished`.
  - Add `proposal_not_picked: 'El club todavía no empezó a leer este libro.'`.
    Feature 11 (attendance) will meet that code.

It must not break:

- Home's pile order (reading now first, newest start date first, undated
  last);
- the proposals pile, the proposal page, proposing a book, reviews, the level
  card, and Profile, none of which change behavior;
- `npm run test`, `npm run lint`, and `npm run build`.

Out of scope:

- **Showing the reading date on the proposal page:** "Fecha de lectura"
  stays "—" (`ProposalDetails.tsx:57`). `starts_on` and `ends_on` now make it
  possible, but that's a product change.
- **Attendance UI:** that's build-plan feature 11.
- **Plans and overview:** `project-plan.md` (its "Meetings" section and the
  admin meeting lines) and `project-overview.md` (its data model: Reading,
  Meeting, Attendance by meeting, `meetings_attended`) still describe the old
  API. They're user-owned: edit the plans and rerun `/overview`.
- **Uncommitted plan edits:** the feature 11 edits to `build-plan.md` and
  `project-plan.md` aren't part of this fix. Commit them separately before
  `/complete`, or leave them out of the fix commit.

## Build steps

- [x] **1. Regenerate the types and repair the code and tests.**
  - Run `npm run api:types`, update `reading-pile.ts`, the six test files,
    and `error-messages.ts` and its test, as described above.
  - **Done when:** `npm run build` (including `tsc -b`), `npm run test`, and
    `npm run lint` pass, `git grep -n "\.reading\b\|meetings_attended\|reading_finished" -- src ':!src/api/schema.d.ts'`
    finds nothing, and `schema.d.ts` has `/v1/proposals/{id}/attendances` and
    no `/v1/meetings`.

## Verify

- `npm run test`, `npm run lint`, and `npm run build` pass.
- `reading-pile.test.ts` still covers: reading now first, newest start date
  first, undated last, and stable ties. The dates now come from
  `proposal.starts_on`.
- Against a server on the new contract (local Docker, rebuilt with
  `--build`), open `/`: the pile shows the current book first, then books by
  start date, newest first. The proposals pile and a proposal page load as
  before.


<!-- blueprint:completion {"schemaVersion":2,"specBytes":5337,"specSha256":"673f533bba41c86188579196f0a3aa8d7a039025dd3031dbd0d689864eb890d9","branch":"refs/heads/fix/sync-the-api-spec-with-attendance-on-proposals","head":"28da547c59474d3415a421fb6dc65a0825c27c8a","baseRef":"refs/heads/main","baseCommit":"28da547c59474d3415a421fb6dc65a0825c27c8a","sourceTree":"502d8354b997ad74dad920820babbfcd2700131d","landing":"local-merge","absentOptional":[]} -->

## Try it now

Run or do:

Rebuild and start the local API on the new contract (`docker compose up --build`), run `npm run dev` yourself, and open http://localhost:5173/ while logged in.

Expected:

The reading pile shows the book being read now first, then read books by start date, newest first, with undated books last. The proposals pile and a proposal page load as before.

This proves:

Home's pile order works with start dates coming from `proposal.starts_on` under the new API.
