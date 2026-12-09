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

### F-08 [P3] open - The project overview still says the pile shows vote counts and my vote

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
**Resolution:**
