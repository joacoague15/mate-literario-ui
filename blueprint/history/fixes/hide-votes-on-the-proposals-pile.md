# Fix: Hide votes on the proposals pile

**Type:** Fix
**Status:** verified
**Branch:** fix/hide-votes-on-the-proposals-pile

## The problem

The proposals pile (Feature 5) shows votes on every spine, and the user doesn't
want votes shown for now (2026-12-09). All of it lives in `Spine` in
`src/components/proposals/ProposalPile.tsx`:

- **Vote badge** (`ProposalPile.tsx:32-41`): an `aria-hidden` badge at the
  right of each spine, with a chevron-up icon (a check once I voted) and the
  `vote_count`. When I voted, the badge is a filled pill.
- **Screen-reader text** (`ProposalPile.tsx:31`): an `sr-only` span that says
  ", 3 votos, votaste" after the title. It comes from `votesLabel()`
  (`src/components/proposals/spine-look.ts:44-48`), which nothing else uses.
- **My-vote ring** (`ProposalPile.tsx:25`): `ring-2 ring-ring ring-offset-3
  ring-offset-background` on spines I voted for.
- **Badge room** (`ProposalPile.tsx:21`): `px-12` on each spine keeps the
  centered title clear of the absolutely positioned badge.

## The fix

Remove the vote display from `Spine`. This is a display-only change.

- Delete the badge span, the `sr-only` span, and the `voted &&` ring class.
  Drop the `voted` and `Icon` locals and the `Check` / `ChevronUp` import.
- Delete `votesLabel()` from `spine-look.ts` and its `describe('votesLabel')`
  block (and import) from `spine-look.test.ts`.
- Narrow the spine padding from `px-12` to `px-4`, so titles get the width the
  badge used to take while keeping a margin from the spine's edge.
- Each spine's accessible name becomes just the book title.

It must not break:

- API data and types: `vote_count` and `voted` stay in the generated schema,
  in `src/api/`, and in their tests. Proposing a book still counts as my vote
  on the server.
- The rest of the spine: link to `/proposals/<id>`, color, width, offset,
  height, the 44 px minimum height, focus outline, and press feedback.
- `spineLook()` and its tests, the pile states, and infinite scroll.

Out of scope:

- Changing `build-plan.md`, `project-plan.md`, or the overview. Feature 5
  still says "with vote counts". The plans are user-owned; edit them and rerun
  `/overview` if the wording should change.
- Showing votes anywhere else, or the future voting control.

## Build steps

- [x] **1. Remove the vote badge, its screen-reader text, and the my-vote ring
  from the spines.**
  - `src/components/proposals/ProposalPile.tsx`: the removals above, and
    `px-12` → `px-4`.
  - `src/components/proposals/spine-look.ts`: delete `votesLabel()`.
  - `src/components/proposals/spine-look.test.ts`: delete the `votesLabel`
    tests and import. The `spineLook` tests stay as they are.
  - **Done when:** no spine shows a vote count, icon, or ring;
    `votesLabel` no longer appears in `src/`; and `npm run test`,
    `npm run build`, and `npm run lint` (exit 0) pass.

## Verify

- **Automated:** `npm run test`, `npm run build`, and `npm run lint` pass.
  `grep -rn votesLabel src` finds nothing.
- **In the browser** at `/proposals`, with a pile that has a proposal I voted
  for and one I didn't:
  1. No spine shows a vote count or icon, and no spine has a ring around it.
  2. Titles stay centered and use the extra width; long titles wrap inside the
     spine.
  3. Tapping a spine still opens its proposal page. Tabbing to a spine still
     shows the focus outline.
  4. In the accessibility tree (or a screen reader), each spine link reads
     only the book title, with no "votos".

## Implementation notes

- **Files:**
  - `src/components/proposals/ProposalPile.tsx`: `Spine` lost the badge, the
    `sr-only` vote text, the my-vote ring, and its `voted` / `Icon` locals.
    The `lucide-react` import is gone. Padding is now `px-4`. The `relative`
    class went too, since only the absolutely positioned badge needed it.
  - `src/components/proposals/spine-look.ts`: `votesLabel()` deleted.
  - `src/components/proposals/spine-look.test.ts`: its four `votesLabel` tests
    and the import deleted. The `spineLook` tests are unchanged.
- **Live UI check (2026-12-09):** done in Playwright against the running dev
  server (`:5173`) at 390×844, with every `localhost:8080` call mocked by route
  interception. Nothing was sent to the real API. The mocked pile had Rayuela
  (3 votes, voted), Cien años de soledad (0), and a long title (1). Observed:
  - No spine has an icon, a count, or a ring (`box-shadow: none`), and the
    page has no "voto" text anywhere.
  - Each spine link's text is only the book title. Padding is 16 px. The long
    title wraps to three centered lines inside its spine.
  - Tapping Rayuela opens `/proposals/5`.
  - The only console errors are the mock's own 404s for `/v1/users/me` and
    `/v1/proposals/5`.
- **Not observed:** a real screen reader (the accessible text was read from
  the DOM), and the keyboard focus outline (that code is unchanged).
- **Final gate (2026-12-09, after the last code change):**
  - `npm run test`: 16 files, 197 tests passed (201 before, minus the 4
    deleted `votesLabel` tests).
  - `npm run build`: succeeded.
  - `npm run lint`: exit 0. The only warning is the one already in
    `src/components/ui/button.tsx:66`.
  - `grep -rn votesLabel src`: no matches.
- **Audit (2026-12-09):** `/audit current`, all lenses, found no code issues
  and raised F-08 [P3]: the overview still described vote counts on the pile.
  With the user's approval, `/overview` then reworded `build-plan.md` item 5
  and the Propuestas spine line in `project-plan.md` to "votes hidden for now"
  and regenerated the overview (wording and fingerprint). Those plan and
  overview edits ship in this fix's commit. F-08 stays `open` in the ledger
  until an `/audit` re-reviews it.


<!-- blueprint:completion {"schemaVersion":2,"specBytes":5751,"specSha256":"4ef8e36f9f5958a4c40933a616763b336e5232bedb19dfcf57de9ce51e68789f","branch":"refs/heads/fix/hide-votes-on-the-proposals-pile","head":"9b6f9f8a633da7f49fbc8c0e7744ed7caf4821c4","baseRef":"refs/heads/main","baseCommit":"9b6f9f8a633da7f49fbc8c0e7744ed7caf4821c4","sourceTree":"b790b4fa8ebfb3ad4c42952f0cfb90855904890d","landing":"local-merge","absentOptional":[]} -->

## Try it now

Run or do:

With `npm run dev` running and logged in, open http://localhost:5173/proposals and look at the pile.

Expected:

Each spine shows only its book title, centered, with no arrow or check icon, no number, and no ring around spines you voted for. Tapping a spine still opens its proposal page.

This proves:

The pile no longer shows vote counts, your own vote, or the ring around spines you voted for.
