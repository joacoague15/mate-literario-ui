# Feature: Pile animation

**From build-plan:** feature 12
**Build attempt:** 1
**Status:** verified
**Branch:** feature/pile-animation

## Goal

Both spine piles (Home's reading pile and Propuestas) animate in. Books visible
when the pile first shows slide in by themselves, top to bottom, each from a
random side at its own speed, slightly staggered. Books further down wait
0.2 s after they come on screen, then slide in on their own timer. Each book's
side and speed are fixed by its proposal id. All motion values live in one
constants file. With "Reduce motion" on, books appear in place.

## Design reference

`prototypes/pile-animation.html`, **"Con demora" (timed) mode with "Entra una
vez"**. Port its `PILE_MOTION` values, `slide-in` keyframes, intro/waiting
classification, and row-level IntersectionObserver. Do not port the "Sigue el
scroll" mode, the `scrollLandPct` values, or the prototype chrome (mode buttons,
replay, shuffle, support badge).

## In scope

- **Constants file** `src/components/proposals/pile-motion.ts` exporting
  `PILE_MOTION`, the single source of truth:
  - `sides: ['left', 'right']`
  - `distancePct: 115` (start offset as a share of the spine's own width)
  - `timed: { delayMs: 200, durationMs: { min: 380, max: 720 } }`
  - `intro: { durationMs: { min: 380, max: 720 }, staggerMs: 70 }`
  - `fromOpacity: 0.2`
  - `easing: 'cubic-bezier(0.22, 0.9, 0.3, 1)'`
  No component, CSS rule, or hook hard-codes any of these values.
- **Per-book motion fixed by id**: a pure `spineMotion(id)` next to `spineLook`
  in `spine-look.ts`, reusing its FNV-1a hash on a derived key (the prototype's
  `id + ':motion'` idea, without the shuffle seed). It returns the side, the
  intro duration, and the timed duration, each duration an integer number of ms
  in its `PILE_MOTION` range. Nothing reshuffles on refetch or when pages load.
- **Intro (first screen)**: when a pile first renders with data, every row whose
  top is above the bottom of the viewport plays the slide-in, with delay
  `index * intro.staggerMs` in top-to-bottom order among those rows and its
  intro duration.
- **Timed (further down)**: every other row starts off to its side at
  `fromOpacity`. When the row (the `li`, not the offset spine) intersects the
  viewport, the spine slides in after `timed.delayMs` with its timed duration.
  It then stays in place: it does not slide again when it leaves and re-enters
  the screen (settles the overview's open TODO, matching the prototype's
  `once: true` default).
- **New rows after first render** (Propuestas' next pages, a newly proposed
  book after the pile refetches) take the timed path, including when they are
  already on screen when they mount.
- **Already-shown rows never replay** on re-render, refetch, or when more pages
  load, because rows are keyed by proposal id and stay mounted.
- **Each visit replays the intro**: the animation is per mount of the pile, so
  opening the tab or coming back from a proposal page plays it again for the
  rows then on screen.
- **No flash**: rows are classified before the browser paints, so an on-screen
  book never shows at rest and then jumps off to its side.
- **Reduce motion**: every animated or offset style sits inside
  `@media (prefers-reduced-motion: no-preference)` (Tailwind `motion-safe:` or
  a plain CSS block). With "Reduce motion" on, books render in place at full
  opacity with no animation, and toggling the setting mid-session takes effect
  through CSS alone.
- **Tapping keeps working**: spines stay links at every stage. The existing
  `motion-safe:active:translate-x-1.5` tap nudge must still work after a book
  has landed, so the animation must not hold the final `translate` after it
  ends (use `animation-fill-mode: backwards`, which holds the starting frame
  through the delay and releases at the end, or an equivalent).
- **No horizontal scrollbar**: spines parked off to the side or sliding are
  clipped by the pile (`overflow-x: clip` on the `ol`, which keeps the window as
  the only scroll container). The `px-2` pile padding keeps the spine focus
  outline (2 px wide, 2 px offset) visible.
- **Home with admin action column**: the spine slides inside its own
  `flex-1` cell; the attendance button never moves or animates.

## Out of scope

- The prototype's scroll-linked mode (`animation-timeline: view()`) and any
  "again on every re-entry" behavior or flag.
- Animating the skeleton, empty state, error state, `PileEnd` messages, level
  card, or the attendance button.
- Any change to spine look, pile order, data fetching, or infinite-scroll
  loading.
- A user setting for motion beyond the OS "Reduce motion" preference.
- Browser test harness (no `Browser tests` command exists).

## Build loop

`workflow.stepReview` is `feature`: `/implement` builds every step, checking
each `Done when`, then presents one review at the end. `checkpointCommits` is
`disabled`, so there are no per-step commits. `/complete` makes the single
feature commit on `feature/pile-animation`.

## Build steps

- [x] **1. Motion constants and per-book motion.** Add
  `src/components/proposals/pile-motion.ts` with `PILE_MOTION` (values above, as
  `const`). Export the existing hash from `spine-look.ts` internally or add
  `spineMotion(id)` in the same file so the hash stays in one place, returning
  `{ side, introDurationMs, timedDurationMs }` derived only from the id and
  `PILE_MOTION`. Add tests to `spine-look.test.ts`.
  **Done when:** `npm run test` passes with tests that `spineMotion` is
  deterministic per id, uses both sides across ids, keeps both durations as
  integers within their ranges, and leaves `spineLook` output unchanged;
  `npm run lint` and `npm run build` pass.

- [x] **2. Intro slide-in on both piles.** Add the `slide-in` keyframes to
  `src/index.css`, reading per-spine custom properties (start offset, start
  opacity, duration, delay, easing) set as inline CSS variables from
  `spineMotion` and `PILE_MOTION`. Add a pile motion hook (for example
  `src/components/proposals/usePileMotion.ts`) used by `ProposalPile`: on the
  first render with entries, before paint, mark rows on the first screen as
  intro with their stagger delay. Rows classified once keep their state across
  re-renders. Add `overflow-x: clip` to the pile. Keep all motion styles under
  `prefers-reduced-motion: no-preference`.
  **Done when:** in `npm run dev`, Home and Propuestas show the visible books
  sliding in from mixed sides top to bottom with no flash and no horizontal
  scroll; tapping a spine during and after the slide opens the proposal and the
  tap nudge still shows; with OS "Reduce motion" on (or DevTools rendering
  emulation), books appear in place; `npm run test`, `npm run lint`, and
  `npm run build` pass.

- [x] **3. Timed slide-in for books further down.** In the same hook, mark every
  other row, and every row that mounts after the first render, as waiting (off
  to its side at `fromOpacity`, motion-safe only). Observe rows with one
  IntersectionObserver per pile (viewport root). On intersection, switch the row
  to sliding with delay `timed.delayMs` and its timed duration, then unobserve
  it. Disconnect on unmount.
  **Done when:** in `npm run dev`, scrolling Propuestas down brings each book in
  0.2 s after it appears, once; scrolling back up and down again does not replay
  it; books from the next page slide in when reached; the Home pile behaves the
  same on a tall enough list; refetching (window focus, or proposing a book)
  does not replay books already shown; Reduce motion shows every book in place;
  `npm run test`, `npm run lint`, and `npm run build` pass.

## Files / areas

- New: `src/components/proposals/pile-motion.ts` (constants only).
- New: `src/components/proposals/usePileMotion.ts` (hook; file exports only the
  hook, per `only-export-components`).
- `src/components/proposals/spine-look.ts` and `spine-look.test.ts`
  (`spineMotion`).
- `src/components/proposals/ProposalPile.tsx` (`ProposalPile`, `Spine`,
  `SpineLink`: pile ref, per-row classification, per-spine CSS variables,
  `overflow-x: clip`).
- `src/index.css` (`slide-in` keyframes and the motion-safe intro/waiting
  rules, if not expressed as Tailwind arbitrary utilities).
- `src/components/home/ReadingPile.tsx` and `src/pages/ProposalsPage.tsx`
  should need no change, since both render `ProposalPile`; touch them only if
  a step proves otherwise.

## Data / contracts

No API, persisted data, or route change. The only input is
`LibraryEntry.proposal.id` (already used by `spineLook`). `PILE_MOTION` is a
client-side `as const` object; its shape is internal and drops the prototype's
`mode`, `scrollLandPct`, and `timed.once` because only timed, once is built.

## Testing

- Vitest (node environment, no DOM library installed): pure tests for
  `spineMotion` as listed in step 1. Keep the existing `spineLook` tests green.
- DOM, IntersectionObserver, layout, and reduced-motion behavior cannot be
  unit-tested without adding a DOM environment, which is not proportionate
  here. They are verified manually in `npm run dev` per each step's
  `Done when`, and reported as manual evidence only.

## Notes for the AI

- The window is the scroll container (`AppFrame` uses `min-h-svh`, no inner
  scroller), so the "first screen" test compares a row's top to
  `window.innerHeight`, and the IntersectionObserver uses the default root.
- Classify rows in a layout effect so the decision happens before paint. Store
  the per-row state where React re-renders cannot reset it (React state keyed by
  proposal id, or data attributes React does not manage). Do not make the
  existing `className` strings depend on DOM mutations React will overwrite.
- One observer per pile, not per spine. Use the CSS `animation-delay` for the
  0.2 s wait (as the prototype does) rather than JS timers, so there is nothing
  to clear on unmount besides the observer.
- On Home the pile mounts only after data loads (skeleton first), so "on load"
  means the first render with entries, not route entry.
- Inline `style` is allowed here only for the per-spine dynamic CSS variables,
  matching the existing width/offset/height inline styles.
- A waiting spine is still a focusable link; focusing it scrolls its row into
  view, which triggers its slide-in. That is acceptable.
- Keep `PileEnd`'s sentinel and its `rootMargin` untouched.


<!-- blueprint:completion {"schemaVersion":2,"specBytes":10404,"specSha256":"50783583b0187dfe0b1a6284e60a38c7abf9feab910e09f8b1d96e7c4a2c1f6d","branch":"refs/heads/feature/pile-animation","head":"cf363807f54418a66caef31e591cf613df9df2bc","baseRef":"refs/heads/main","baseCommit":"cf363807f54418a66caef31e591cf613df9df2bc","sourceTree":"abc86ea5222604f0c85fd555027d182de0508872","landing":"local-merge","absentOptional":[]} -->

## Try it now

Run or do:

Run `npm run dev` yourself, with the local API running. Open http://localhost:5173, sign in, and open **Propuestas**. Then scroll slowly down the pile.

Expected:

The books visible on load slide in one after another from the top, some from the left and some from the right, fading up from faint. Each book further down appears a moment (0.2 s) after it scrolls into view, then slides in. Scrolling back up and down again does not replay books already shown. With the system "Reduce motion" setting on, all books appear in place without moving.

This proves:

The opening slide-in, the delayed slide-in for books further down, slide-in only once, and the Reduce motion fallback on the Propuestas pile.
