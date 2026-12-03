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
