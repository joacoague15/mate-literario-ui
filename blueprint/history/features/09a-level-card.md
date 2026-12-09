# Feature: Level card

**From build-plan:** feature 9a
**Build attempt:** 1
**Branch:** feature/level-card
**Status:** verified

## Goal

The Inicio tab (`/`) stops being the Foundation placeholder and becomes Home.
Its first part is my level card: "Nivel actual: N", "Próximo nivel: N+1", and a
bar showing my total XP toward the next level's threshold, labeled "x / y pt".
The reading pile (9b) comes later, below the card.

## Design reference

- `blueprint/reference/design/level_progress_component.png` (the card), and
  `blueprint/reference/design/proposal_screen.png` (the card's place under the
  header, above a pile).
- **Card:** a rounded box with a thin light border (`rounded-2xl border
  border-border`), `mx-6`, inner padding about `px-5 py-4`, under
  `BrandHeader`.
- **Lines:**
  - "Nivel actual: **N**": label regular, number bold (`font-bold`).
  - "Próximo nivel: N+1": regular.
  - Both `text-sm text-foreground`, stacked with a small gap.
- **Bar:** a full pill (`rounded-full`, about `h-6`). The track is `bg-xp-track`
  (white) and the fill `bg-xp-fill` (green), with the fill's width set to the
  progress. The label "x / y pt" sits to the right of the bar in
  `text-xs text-foreground`.
- Decisions (user, 2026-12-09):
  - levels show as numbers, with no names ("Básico" in the image stands for
    the level);
  - the bar is **total XP toward the next threshold**: threshold = 15 ×
    level, so 10 XP shows "10 / 15 pt" and 25 XP shows "25 / 30 pt";
  - Home drops "Now reading" (current book, next meeting, download).

## In scope

- **`getProfile` client:** `GET /v1/users/{id}/profile` with the session token
  and the id encoded, returning the generated `Profile` type.
- **Level math:** a pure helper that takes `total_xp` and `level` from the
  profile and returns the current level, the next level (level + 1), the XP,
  the threshold (15 × level), and the bar's fill fraction (XP / threshold,
  clamped to 0–1). The level comes from the API (the server owns the rule);
  the UI only derives the threshold from it.
- **Level card** on Home, with its own states:
  - **Loading:** a card-shaped `Skeleton` (same box size: two text lines and
    the bar) inside a `role="status"` region with sr-only "Cargando tu nivel".
    No spinner.
  - **Loaded:** the two lines and the bar as designed.
  - **Error:** `ErrorState` with the error and a "Reintentar" button that
    refetches. The message comes from `apiErrorMessage`. A `404 not_found`
    (my member was removed) shows the existing `not_found` text. A `401
    unauthenticated` ends the session through the existing query cache
    handler, and nothing extra is needed here.
- **Accessibility:** the bar is a `role="progressbar"` element with
  `aria-valuemin={0}`, `aria-valuemax={threshold}`, `aria-valuenow={xp}`,
  `aria-valuetext` "x de y puntos", and an accessible name "Progreso al nivel
  N+1". The visible "x / y pt" label is `aria-hidden` so screen readers don't
  hear it twice.
- **Home page:** `HomePage` becomes `BrandHeader`, a sr-only `<h1>` "Inicio",
  and the level card. The Foundation placeholder ("Hola, …", "La app del club,
  en construcción.", and the `/healthz` "API conectada" check) is removed.
- **Freshness:** the profile query refetches when Home mounts (TanStack's
  default `staleTime` of 0). Proposing a book (+2 XP) and coming back to
  Inicio shows the new XP without extra invalidation.

## Out of scope

- The reading pile (9b) and anything below the card.
- Level names, or any change to the server's level rule.
- The Profile screen (still undesigned): it keeps its current content.
- Other members' profiles, and `meetings_attended`.
- The mate icon in the header (still a placeholder).

## Build loop

`workflow.stepReview` is `feature`: `/implement` builds every step and then
presents one review at the end, with no stop per step.
`workflow.checkpointCommits` is `disabled`, so there are no per-step commits.
`/complete` makes the single feature commit after review.

## Build steps

- [x] **1. Profile client and level math (tested).**
  - `src/api/profiles.ts`: `getProfile(token, userId, signal?)` through
    `apiFetch`, with the id passed through `encodeURIComponent`, following
    `src/api/proposals.ts`.
  - `src/api/profiles.test.ts`: the URL with an encoded id, the bearer token, a
    `200` body passed through, and a `404 not_found` becoming an `ApiError`
    with that code (same pattern as `proposals.test.ts`).
  - `src/components/home/level-progress.ts`: `XP_PER_LEVEL = 15` and
    `levelProgress(totalXp, level)` returning `{ level, nextLevel, xp,
    threshold, fraction }`.
  - `src/components/home/level-progress.test.ts`:
    - 0 XP at level 1 gives 0 / 15 and fraction 0;
    - 10 XP at level 1 gives 10 / 15;
    - 25 XP at level 2 gives 25 / 30;
    - 34 XP at level 3 gives 34 / 45;
    - 14 XP at level 1 gives 14 / 15 (just below the next level);
    - the fraction is clamped to 0–1 if the API's XP and level ever disagree.
  - **Done when:** the new tests pass and `npm run test` is green.
- [x] **2. Level card on Home.**
  - `src/components/home/useMyProfile.ts`: a `useQuery` with key
    `['profile', userId]` that calls `getProfile(getSession()?.token,
    userId, signal)` for the session's user id, enabled only when a session
    exists.
  - `src/components/home/LevelCard.tsx`: the loading, loaded, and error states
    and the progressbar semantics above.
  - `src/pages/HomePage.tsx`: replaced as described under "Home page".
  - **Done when:** `npm run test`, `npm run build`, and `npm run lint` (exit 0)
    pass, and in the browser `/` shows the header and the card: "Nivel actual:
    N", "Próximo nivel: N+1", and the bar filled to XP / (15 × N) with
    "XP / threshold pt". The skeleton shows while loading, and a failed profile
    request shows the error with "Reintentar".

## Files / areas

- New: `src/api/profiles.ts`, `src/api/profiles.test.ts`,
  `src/components/home/level-progress.ts`,
  `src/components/home/level-progress.test.ts`,
  `src/components/home/useMyProfile.ts`, `src/components/home/LevelCard.tsx`.
- Changed: `src/pages/HomePage.tsx`.
- Reused, unchanged: `BrandHeader`, `Skeleton`, `ErrorState`,
  `apiFetch`/`ApiError`, `useSession`/`getSession`, and the `xp-fill`/`xp-track`
  tokens in `src/index.css`.

## Data / contracts

- `GET /v1/users/{id}/profile` (`getProfile`): any member, bearer token.
  - `200` `Profile`: `user_id`, `display_name`, `meetings_attended`,
    `total_xp` (integer ≥ 0), `level` (integer ≥ 1).
  - `401 unauthenticated`: ends the session.
  - `404 not_found`: "member not found".
  - `500`: error state.
- Server rule (from the schema): `level = 1 + floor(total_xp / 15)`, with no
  maximum. The UI uses `level` as sent: threshold = 15 × `level`, next level =
  `level` + 1.
- The user id comes from the stored session (`session.user.id`), the same
  member as the token. No user-controlled text is rendered: the card shows
  only numbers.

## Testing

- Vitest unit tests for `getProfile` and `levelProgress` (step 1). The project
  tests logic, not components, so `LevelCard` has no component test.
- Browser check in `/implement` (UI evidence `when-available`): if the dev
  server is running, Playwright with the API mocked by route interception
  (as in earlier features), covering the loaded card at a few XP values, the
  skeleton, and the error state with retry.

## Notes for the AI

- Keep the level math in `level-progress.ts` (a `.ts` file), so component
  files export only components (oxlint `only-export-components`).
- Set the bar fill with an inline `style={{ width: \`${fraction * 100}%\` }}`.
  That counts as a truly dynamic value under the styling rule.
- Don't add a `staleTime`, cache invalidation, or new tokens. Use `border-border`
  for the card outline unless it visibly fails to match the reference, and say
  so if it doesn't.
- 9b will reuse `ProposalPile` below this card, so leave `HomePage` a simple
  column (`<main className="flex flex-col pb-12">`, like `ProposalsPage`) it
  can add to.

## Implementation notes

- **Files:**
  - `src/api/profiles.ts` and `src/api/profiles.test.ts`: `getProfile` and its
    2 tests (encoded URL, token, 200 body; 404 to `ApiError`).
  - `src/components/home/level-progress.ts` and `level-progress.test.ts`:
    `XP_PER_LEVEL` and `levelProgress`, with 8 tests (0, 10, 14, 25, and 34
    XP, plus clamping in both directions).
  - `src/components/home/useMyProfile.ts`: query key `['profile', userId]`.
  - `src/components/home/LevelCard.tsx`: the card, its skeleton, and its
    error state.
  - `src/pages/HomePage.tsx`: `BrandHeader`, sr-only "Inicio", `LevelCard`.
- **Design choices:** the fill has no radius of its own. The track's
  `overflow-hidden rounded-full` clips its left end and leaves the right edge
  straight, as in the reference. `border-border` matches the reference outline
  closely enough, so no new token was added.
- **Live UI check (2026-12-09):** done in Playwright against the running dev
  server (`:5173`) at 390×844, with every `localhost:8080` call mocked by route
  interception. Nothing was sent to the real API. Observed:
  - 25 XP at level 2: "Nivel actual: 2", "Próximo nivel: 3", "25 / 30 pt",
    fill 83%. The progressbar is named "Progreso al nivel 3", with value text
    "25 de 30 puntos" and now/max 25/30.
  - 0 XP at level 1: "0 / 15 pt", fill 0%. 10 XP at level 1: "10 / 15 pt",
    fill 67%. 34 XP at level 3: "34 / 45 pt", fill 76%.
  - With a 1.5 s delay, the card-shaped skeleton shows ("Cargando tu nivel"
    status).
  - With a `500`, after the default retries: "Algo salió mal. Probá de nuevo en
    un rato." and "Reintentar". Retrying against a `200` shows the card.
  - "API conectada" is gone, and the page's `<h1>` is "Inicio".
  - Console errors are only the mock's own `404`s for `/v1/users/me` and the
    deliberate `500`s.
- **Not observed:** the real API's profile response, and a real screen reader
  (the ARIA attributes were read from the DOM).
- **Final gate (2026-12-09, after the last code change):**
  - `npm run test`: 18 files, 207 tests passed (197 before, plus 10 new).
  - `npm run build`: succeeded.
  - `npm run lint`: exit 0. The only warning is the one already in
    `src/components/ui/button.tsx:66`.
- **Unrelated:** `api/openapi.yaml` has an uncommitted change from outside this
  feature (a new `409 book_not_read` rule for comments). It was left untouched
  and is not part of this feature.


<!-- blueprint:completion {"schemaVersion":2,"specBytes":10508,"specSha256":"aa1d3e12dc3e39ade065e2b9a1225011a31ef9adcc5fa4643ed93b6ccb5f72b8","branch":"refs/heads/feature/level-card","head":"3422334719d24bc00dd4d0b4087470c83dafdd88","baseRef":"refs/heads/main","baseCommit":"3422334719d24bc00dd4d0b4087470c83dafdd88","sourceTree":"753d2bec50b071eade7745f85e92fc2017872dcd","landing":"local-merge","absentOptional":[]} -->

## Findings

### 9a/F-08 [P3] closed - The project overview still says the pile shows vote counts and my vote

**File:** blueprint/context/project-overview.md:163
**Found:** 2026-12-09 by /audit (scope: current; lenses: quality, security, performance, tests)
**Why it matters:** This fix removes every vote indicator from the spines, as
the user decided on 2026-12-09. The overview, which agents load as product
context, still describes the old pile: "the proposed pile of spines (title,
vote count, my vote)" (line 163) and Feature 5 "with vote counts" (line 38,
from `blueprint/build-plan.md` item 5). A later `/feature`, `/check`, or
`/audit` reading it could treat the missing counts as a regression and put
them back. The fix spec deliberately left the plans alone, since they are
user-owned, so the code matches its spec; it is the context that drifted.
**Suggested fix:** Needs the user's call. Either reword `build-plan.md` item 5
and the Propuestas screen line in `project-plan.md` (for example, "votes
hidden for now"), then rerun `/overview`; or accept this finding until voting
is planned. No code change, and no current requirement is lost.
**Resolution:** Repaired by the user-approved plan edits and /overview rerun that shipped in `8c619d5` (fix: hide votes on the proposals pile). Re-examined 2026-12-09 by /audit (scope: current; all lenses) at `3422334`: the overview now says "a pile of book spines (votes hidden for now)" (Features, item 5) and "title only; vote count and my vote hidden for now" (Propuestas screen), matching build-plan item 5 and project-plan; no remaining text describes vote counts on the pile. Closed.

## Try it now

Run or do:

With `npm run dev` running and logged in, open http://localhost:5173/ (the Inicio tab).

Expected:

Under the "Mate Literario" header, a rounded card shows "Nivel actual: **N**", "Próximo nivel: N+1", and a green bar on white with "XP / (15 × N) pt" to its right. For example, at 25 XP it shows "Nivel actual: 2", "Próximo nivel: 3" and "25 / 30 pt", with the bar about 83% full.

This proves:

Home shows your level card from your real profile, with total XP toward the next level's threshold.
