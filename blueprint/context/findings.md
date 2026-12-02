# Findings

> **Generated file.** The findings ledger: review findings raised by `/audit`
> against the work in progress, each with a durable ID, severity (P0-P3), and
> status. `/implement` marks repaired findings `fixed`, a later `/audit` pass
> moves them to `closed`, and `/complete` refuses to land while any P0 or P1
> finding is `open` or `fixed`, then archives resolved findings with the work
> and resets this file.

### F-03 [P3] open - Button focus ring is below 3:1 contrast on the new charcoal background

**File:** src/components/ui/button.tsx:7
**Found:** 2026-12-02 by /audit (scope: current; lens: quality)
**Why it matters:** The shadcn button draws its keyboard focus indicator as
`focus-visible:ring-3 focus-visible:ring-ring/50`. With `--ring: #a3a9ff` at 50%
over `--background: #2b2b2b`, the ring blends to about `#676a95`. That is roughly
2.75:1 against the page, below the 3:1 that WCAG 1.4.11 asks of focus
indicators. The project overview requires readable contrast and visible focus.
The ring is visible (see the /implement screenshots), but weak. The spec left
`button.tsx` out of scope, so this is a follow-up, not a Feature 2 defect.
**Suggested fix:** In Feature 3 (Accounts), when its buttons get the pill and
52 px styling, use the full-strength ring (`focus-visible:ring-ring`, about 6.5:1
on charcoal) instead of `/50`. The same applies to the `outline-ring/50` default in
`src/index.css:104` for elements without their own focus style. No current
requirement is lost.
**Resolution:** Re-examined 2026-12-02 by the independent review of
`de18729` (scope: current; all lenses). Still open. The Feature 3 buttons
(`SubmitButton` in `src/components/auth/AuthFormParts.tsx` and "Cerrar sesión"
in `src/pages/HomePage.tsx`) pass `focus-visible:ring-ring`, which `cn` merges
over the `/50` default, and the new auth inputs and link use the full-strength
ring. The shared default at `src/components/ui/button.tsx:7` and
`outline-ring/50` at `src/index.css:104` are unchanged, so other buttons and
elements still get the weak ring.
