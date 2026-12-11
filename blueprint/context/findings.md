# Findings

> **Generated file.** The findings ledger: review findings raised by `/audit`
> against the work in progress, each with a durable ID, severity (P0-P3), and
> status. `/implement` marks repaired findings `fixed`, a later `/audit` pass
> moves them to `closed`, and `/complete` refuses to land while any P0 or P1
> finding is `open` or `fixed`, then archives resolved findings with the work
> and resets this file.

### F-04 [P3] open - Faint 12 px text is below 4.5:1 on the tab bar and in the error reference line

**File:** src/components/shell/TabBar.tsx:26
**Found:** 2026-12-02 by /audit independent (scope: current; lens: quality)
**Why it matters:** The project overview requires readable contrast. Inactive
tab labels are `text-xs` (12 px) `text-faint` (`#949494`) on the tab bar's
`bg-popover` (`#333333`): about 4.17:1, below the WCAG 1.4.3 minimum of 4.5:1
for normal text. The prototype's 4.6:1 note for `--text-faint` holds only on
`--bg` (`#2b2b2b`), not on the `--surface` tab bar. The same token in
`src/components/states/ErrorState.tsx:15` puts the 12 px "Referencia" line on
`bg-destructive/10` over charcoal (about `#403534`): about 3.90:1. Both uses
follow the approved spec and prototype, so the code matches its design; the
token pairing is what falls short.
**Suggested fix:** Needs a design decision from the user. For the tab bar,
lighten `--faint` slightly (`#9e9e9e` gives about 4.7:1 on `#333333`; check it
still reads as "faint" next to `text-muted-foreground`). For the reference
line, use `text-muted-foreground` (`#bdbdbd`, about 6.3:1 on the error box),
since `#9e9e9e` there is still about 4.4:1. No current requirement is lost.
**Resolution:** Re-examined 2026-12-02 by /audit (scope: current; all lenses)
at `86ee043`. Still open: recomputed with the WCAG formula, `#949494` on
`#333333` is 4.17:1 and on the error box (`#403534`) is 3.90:1. Awaiting the
user's color decision.

### F-05 [P3] open - Logging out from Perfil sends the next log in back to Perfil

**File:** src/pages/ProfilePage.tsx:16
**Found:** 2026-12-02 by /audit independent (scope: current; lens: quality)
**Why it matters:** "Cerrar sesión" moved from `/` to `/profile`. Its
`onSettled: endSession` clears the session while `/profile` is mounted, so
`RequireSession` (`src/components/auth/RequireSession.tsx:13`) redirects to
`/login` with `state.from = '/profile'`, and after the next log in
`RedirectIfSignedIn` sends the member (or whoever logs in next on that device)
to Perfil instead of Inicio. In Feature 3 the button lived on `/`, so a log in
after log out landed on Inicio. The return-after-log-in rule exists for a guard
redirect or a lost session, not an explicit log out. Low impact: the next member
sees only their own profile.
**Suggested fix:** Needs the user's call on whether landing on Perfil is
acceptable. If not, navigate to `/login` without a `from` state when logout
settles (for example `navigate('/login', { replace: true })` alongside
`endSession`), and re-check the log out done-when. No current requirement is
lost.
**Resolution:** Re-examined 2026-12-02 by /audit (scope: current; all lenses)
at `86ee043`. Still open: `ProfilePage` logout settles with `endSession` while
`/profile` is mounted, so `RequireSession` stores `from: "/profile"` and
`returnPath` sends the next log in there. Awaiting the user's call.

### F-06 [P3] open - Scrolling to the pile end during a background refetch cancels the refresh

**File:** src/components/proposals/ProposalPile.tsx:56
**Found:** 2026-12-03 by /audit (scope: current; lens: performance)
**Why it matters:** The observer calls `fetchNextPage()` whenever the sentinel
enters view with `hasNextPage` and no next-page fetch running. It does not check
for a background refetch. When the app returns to the foreground, or the tab
remounts with stale data, TanStack refetches every loaded page. If the member
scrolls the sentinel into view at that moment, `fetchNextPage` uses its default
`cancelRefetch: true` and cancels the refresh, so vote counts and new or closed
proposals stay outdated until the next refetch. TanStack's own
`useInfiniteQuery` docs (`node_modules/@tanstack/react-query/build/modern/useInfiniteQuery.d.ts:16`)
warn about this and recommend the guard `hasNextPage && !isFetching`. The
impact is low: the data is only stale, never wrong or lost, and the spec's
load-more contract still holds.
**Suggested fix:** Pass `isFetching` from `ProposalsPage` into `PileEnd`. Skip
observing while it is true, and add it to the effect's dependencies so
the observer re-arms, firing a fresh initial entry, once the refetch ends. Nothing
needs deleting, and no current requirement is lost.
**Resolution:**

### F-07 [P2] fixed - The review save branches on live rating data, not the data the form was seeded from

**File:** src/components/proposals/ReviewForm.tsx:34
**Found:** 2026-12-07 by /audit (scope: current; lenses: quality, security, performance, tests)
**Why it matters:** `ReviewPage` passes `existing={myReview(rating.data, userId)}`
on every render (`src/pages/ReviewPage.tsx:32`), and the rating query refetches
on window focus (no `staleTime` is set, so the TanStack defaults apply). The
form values are seeded once, but `mutationFn` (line 34) and the empty-text check
(line 61) read the current `existing` prop. The doc comment on the prop (line 20)
says "Read once on mount", which is the opposite of what happens. Two reachable
outcomes: (1) I open my review with text "A", edit it to "B" on another device,
come back and change only the stars here; the refetch makes `existing.body` "B",
the untouched textarea still holds "A", so `saveReview` sends
`PUT /v1/comments/{id}` with "A", reverting the newer edit and marking it
"(editado)". (2) After a `409 already_commented`, the invalidated rating gives
`existing` a comment id, so the next "Guardar" silently overwrites the other
device's comment instead of repeating the "Recargá la pantalla para editarla"
message. Both need the same review edited on two devices at once and only touch
the member's own data, hence P2, not P1.
**Suggested fix:** Capture the seed once in `ReviewForm`, for example
`const [seed] = useState(existing)`, and use `seed` for the initial values,
`hasComment`, and `saveReview`. The spec's note ("Seed the form from the loaded
data exactly once") then holds for the save branching too, and the prop comment
becomes true. Nothing needs deleting, and no current requirement is lost. Recheck
the edit done-whens (stars-only edit sends no comment request) after the change.
**Resolution:** Fixed 2026-12-07 by /implement (spec step 4). `ReviewForm`
captures `const [seed] = useState(existing)` and uses `seed` for the initial
values, `hasComment`, and `saveReview`; `existing` is read only in that
initializer, and the prop comment now describes this. `saveReview` branching is
unchanged, so its unit tests (stars-only edit sends no comment request) still
cover the edit paths. Awaiting `/audit` closure.

### F-08 [P3] open - The level card's skeleton is 2 px taller than the loaded card

**File:** src/components/home/LevelCard.tsx:38
**Found:** 2026-12-10 by /audit (scope: current; all lenses)
**Why it matters:** The spec asks the loading card to keep the loaded card's
height. Both share `CARD` (`py-6`) and a 96 px icon column (`h-24`), so both
inner heights are 144 px, but only the skeleton adds `border border-border`
(1 px top and bottom). When the profile arrives, the card shrinks by 2 px and
the reading pile below shifts up slightly.
**Suggested fix:** Give the loaded `section` a matching transparent border
(`border border-transparent`), or reduce the skeleton's vertical padding by the
border width (`py-[calc(--spacing(6)-1px)]`). The first is simpler. No current
requirement is lost.
**Resolution:**

### F-09 [P3] open - Coding standards' token list omits the level card colors

**File:** blueprint/context/coding-standards.md:64
**Found:** 2026-12-10 by /audit (scope: current; all lenses)
**Why it matters:** The Styling section lists the project tokens and their
uses. This work added `bg-level-gray`, reused the `bg-spine-*` colors for
level card backgrounds, and made `LEVEL_COLOR_CLASSES` in
`src/components/home/level-progress.ts` the single source of truth for level
colors. The list doesn't mention any of this and still describes `spine-*` as
"for book spines", so later work could hard-code a level color or miss the
list.
**Suggested fix:** Add one bullet under the project tokens, for example
"`bg-level-gray` and the `bg-spine-*` colors for level card backgrounds, chosen
only through `LEVEL_COLOR_CLASSES` / `levelColorClass` in
`src/components/home/level-progress.ts`". No current requirement is lost.
**Resolution:**

### F-10 [P2] unverified - The UI must not deploy before the server moves to the new contract

**File:** src/components/home/reading-pile.ts:4
**Found:** 2026-12-10 by /audit (scope: current; all lenses)
**Why it matters:** The sort now reads `entry.proposal.starts_on`. A server
still on the old contract sends no `starts_on` on proposals, so the value is
`undefined`, not `null`. `sortReadingPile` checks undated entries with
`=== null`, so `undefined` falls through to `aDate < bDate`, which is always
`false`. Read books then come out in an arbitrary, unstable order (there's no
crash). That only happens if the UI's `main` is pushed (deploying Render)
while `https://mate-literario-server.onrender.com` still serves the old API.
Not verified: which contract production serves right now.
**Suggested fix:** No code change. Deploy the server's new contract before
pushing this fix to `main`, then check the live Home pile. If production is
already on the new contract, mark this `invalid`.
**Resolution:**

### F-11 [P3] open - An earlier refresh can hand the checkboxes back to a stale attendance list

**File:** src/components/attendance/useAttendanceToggles.ts:75
**Found:** 2026-12-11 by /audit independent (scope: current; lenses: quality, security, performance, tests)
**Why it matters:** `refreshWhenSettled` awaits both invalidations, then clears
the sync map when `allSettled()` holds and the attendance query's `status` is
`success`. It never checks that no tap happened while it waited. Reachable
sequence: burst 1 settles and refresh #1 starts. The admin taps member B while
#1 still waits on the `['profile']` refetch; `toggle` sees `allSettled()` and
cancels the attendance refetch (`revert: true`, so the cached list goes back to
its pre-burst-1 data). B's `PUT` lands before the profile refetch ends, B
settles, and refresh #2 starts its own refetch. Now #1 resumes: everything is
settled and `status` is still `success` (a background refetch keeps it), so it
clears the map. Until #2's refetch lands, burst 1's members and B show the old
list, and the count drops with them. The server is right and the screen
self-corrects after one GET, so this is a flicker, not data loss. The hook glue
has no unit test (the spec keeps tests on the pure `attendance-sync` functions),
so nothing guards this.
**Suggested fix:** Keep a burst counter in a ref, bump it in `toggle`, capture
it at the top of `refreshWhenSettled`, and clear only if it is unchanged after
the await. Nothing needs deleting, and no current requirement is lost.
**Resolution:**

### F-12 [P3] open - `listMembers` drops `limit` and `cursor` on Safari before 17

**File:** src/api/members.ts:16
**Found:** 2026-12-11 by /audit independent (scope: current; lenses: quality, security, performance, tests)
**Why it matters:** `URLSearchParams.prototype.size` exists only from Safari 17
(Chrome 113, Firefox 112). Vite's default build target
(`baseline-widely-available`, no override in `vite.config.ts`) still covers
Safari 16.4, and iPhone 8 and X stop at iOS 16. There `params.size` is
`undefined`, so `search` is always empty: every request is plain `/v1/users`
(server default of 50). With 50 or fewer active members this still works. With
more, `listAllMembers` gets a non-null `next_cursor`, asks for page one again,
and loops without end, so the sheet never leaves its loading state while the
API is hit repeatedly. A friends' club is unlikely to pass 50 members, hence P3.
**Suggested fix:** Test the serialized string instead of `size`, for example
``const search = params.toString() ? `?${params}` : ''``. Nothing needs deleting,
and no current requirement is lost. The existing `listMembers` tests keep
covering it.
**Resolution:**

### F-13 [P3] open - The saving note leaks into the checkbox's accessible name

**File:** src/components/members/MemberChecklist.tsx:33
**Found:** 2026-12-11 by /audit (scope: current; all lenses)
**Why it matters:** Each row's `<label>` names its checkbox, and the
"Guardando…" span sits inside that label. While a save is in flight, the
checkbox's accessible name becomes the label's whole text. The live check at
`b73e175` measured it as "AnaGuardando…", with no space. A screen reader
announces the run-together name, and the name changes again when the save
lands. The project requires labeled inputs (UI/UX → Accessibility).
**Suggested fix:** Add `aria-hidden="true"` to the "Guardando…" span, so the
name stays the member's name. If the saving state should still be announced,
set `aria-busy` on the checkbox while saving. No current requirement is lost.
**Resolution:**
