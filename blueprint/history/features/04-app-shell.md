# Feature: App shell

**From build-plan:** feature 4
**Build attempt:** 1
**Branch:** feature/app-shell
**Status:** verified

## Goal

Signed-in screens share one shell: a phone-width column centered on wide
screens, iPhone safe areas respected, and a bottom tab bar with three tabs
(Inicio, Propuestas, Perfil). Shared loading, empty, and error states, with a
friendly Spanish message for every API error code, give later features one
consistent way to show async UI.

## Design reference

- `prototypes/proposals.html` with `prototypes/theme.css` (the approved
  prototype): the tab bar (`.tabbar`, `.tab`), skeletons (`.sk` with the shine
  animation), and the empty state (`.empty`). `blueprint/reference/design/proposal_screen.png`
  is the original image.
- Tab bar from the prototype: 64 px tall (`h-16`), full column width, fixed to
  the bottom, background `#333` (`bg-popover`), 1 px top border in
  `border-surface-raised`. Each tab is an equal-width column with a 22 px icon
  above a `text-xs` label. Inactive: `text-faint`. Active: `text-primary
  font-bold`, marked `aria-current="page"`.
- Tabs and order (decided by the user for this feature): **Inicio** (`/`),
  **Propuestas** (`/proposals`), **Perfil** (`/profile`).
- Icons come from lucide (the stack's icon set): `House`, `LibraryBig`,
  `UserRound`. These are UI icons, not the user-supplied illustrations or the
  mate icon.
- Outside the column on wide screens: `bg-backdrop` (`--bg-deep` #1f1f1f).
  Inside: `bg-background`.
- Skeleton: `bg-skeleton` block with a `bg-skeleton-shine` gradient sweeping
  left to right every 1.4 s, as in the prototype's `.sk::after`.
- Empty state: centered title (`text-xl font-medium`), muted `text-sm` text, and
  an optional action below. The prototype's dashed "empty shelf" drawing is
  Feature 5's and is not part of the shared component.

## In scope

- **App frame** for every route (public and signed in): centered `max-w-app`
  column on `bg-background`, `bg-backdrop` around it, at least the full
  viewport height, and padding for the iPhone safe-area insets (top, left,
  right) in standalone mode. `index.html` gets `viewport-fit=cover` so the
  insets apply.
- **App shell** for signed-in routes: page content plus the fixed bottom tab bar.
  The bar adds the bottom safe-area inset under its 64 px, and content gets
  bottom padding so nothing hides behind the bar.
- **Routes**: `/` (Inicio), `/proposals` (Propuestas), `/profile` (Perfil),
  all under `RequireSession` and the shell. `/login`, `/signup`, and the 404
  page stay outside the shell, without a tab bar.
- **Placeholder pages** until their designs land:
  - Inicio (`/`): today's `HomePage` without the log-out button. The API status
    line now uses the shared states: a skeleton while checking, the shared
    error state with "Reintentar" on failure.
  - Propuestas (`/proposals`): a heading and the shared empty state saying the
    proposals come soon. Feature 5 replaces it.
  - Perfil (`/profile`): heading "Perfil", the member's name, and "Cerrar
    sesión", moved from Inicio with the same behavior.
- **Shared states** in `src/components/states/`: `Skeleton`, `EmptyState`,
  `ErrorState`.
- **Error messages**: `src/lib/error-messages.ts` maps every API error code and
  the two client codes to Spanish. `authErrorMessage` keeps its form-specific
  messages and uses the shared map for everything else, with no change to any
  message it shows today.
- **Route error page**: a React Router `errorElement` on the root route shows
  the shared error state for an unexpected render error, with a way back to
  `/`, instead of React Router's default developer screen.
- **Focus ring (finding F-03, P3)**: switch the shared defaults to the
  full-strength ring: `focus-visible:ring-ring/50` in
  `src/components/ui/button.tsx` and `outline-ring/50` in `src/index.css`.

## Out of scope

- The proposals screen itself: header with "Mate Literario" and the profile
  button, level card, the pile of spines, voting, "Proponer" button, and its
  empty-shelf art (Feature 5).
- Real Inicio ("Now reading") and Perfil (XP, level, members) content. Both are
  undesigned and not in the build plan yet.
- Offline notice, install hint, service worker, and manifest (PWA, later).
- Toasts, bottom sheets, and dialogs (built by the first feature that needs one).
- Hiding the tab bar on scroll, badges on tabs, or admin-only tabs.
- Testing on a real iPhone in installed mode (no device in this loop; see Testing).

## Build loop

- Step review: **per feature** (`workflow.stepReview: feature`). Build all
  steps, then stop once for review of the whole feature.
- Checkpoint commits are disabled (`workflow.checkpointCommits: disabled`). No
  commits during `/implement`. `/complete` creates the single feature commit on
  `feature/app-shell` and lands it with a local merge. If the independent
  review gate is selected (it was for Accounts because of auth), `/implement`
  asks before making its checkpoint commit.
- Before review: `npm run test`, `npm run lint` (0 errors), and `npm run build`
  all pass, plus the manual run described in Testing.

## Build steps

- [x] **1. Error messages and shared states.**
  - `src/lib/error-messages.ts`: `apiErrorMessage(error: unknown): string` and
    `errorReference(error: unknown): string | null`.
    - `apiErrorMessage` maps `ApiError.code` to the Spanish text in Data /
      contracts. Any other code, and any non-`ApiError`, gets the generic
      message.
    - `errorReference` returns `"Referencia: <requestId>"` only for an
      `ApiError` that falls into the generic group and has a request id.
      Otherwise it returns `null`.
  - `src/components/auth/auth-form.ts`: `authErrorMessage` keeps its overrides
    (`invalid_credentials`, `email_taken`, form-specific `validation_failed`)
    and builds every other message from `apiErrorMessage` plus
    `errorReference`. The existing `auth-form.test.ts` cases must pass
    unchanged.
  - `src/components/states/Skeleton.tsx`: an `aria-hidden` block taking
    `className` for its shape. The shine runs only under `motion-safe` (it
    respects reduced motion). Add the `shine` keyframes and an `--animate-shine`
    theme value to `src/index.css`.
  - `src/components/states/EmptyState.tsx`: `title`, `description`, optional
    `action` (a ReactNode). It renders a heading level the caller picks
    (default `h2`).
  - `src/components/states/ErrorState.tsx`: takes `error` and an optional
    `onRetry`. Shows `apiErrorMessage(error)` in a `role="alert"` box (same look
    as the auth form error: `bg-destructive/10 text-destructive`), the
    reference line in `text-xs text-faint` when present, and a "Reintentar"
    button (min 44 px) when `onRetry` is given.
  - F-03: in `src/components/ui/button.tsx` change `focus-visible:ring-ring/50`
    to `focus-visible:ring-ring`. In `src/index.css` change `outline-ring/50` to
    `outline-ring`.
  - Done when: `error-messages.test.ts` passes for every listed code, the
    fallback, and the reference rule; `auth-form.test.ts` passes unchanged; lint
    and build pass.

- [x] **2. App frame, shell, tab bar, and routes.**
  - `index.html`: viewport meta becomes
    `width=device-width, initial-scale=1.0, viewport-fit=cover`.
  - `src/index.css`: `body` gets `bg-backdrop`.
  - `src/components/shell/AppFrame.tsx`: root layout route. It renders a
    `max-w-app mx-auto min-h-svh bg-background` column with safe-area padding
    (`pt-[env(safe-area-inset-top)]` plus left and right insets) around
    `<Outlet />`. `AuthLayout` drops its own `mx-auto max-w-app min-h-svh` so
    it doesn't double up.
  - `src/components/shell/AppShell.tsx`: layout route under `RequireSession`.
    It renders `<Outlet />` with bottom padding of the bar height plus
    `env(safe-area-inset-bottom)` plus `1.5rem`, and the `TabBar`.
  - `src/components/shell/TabBar.tsx`: `<nav aria-label="Secciones">`, fixed to
    the bottom and kept inside the column (`fixed inset-x-0 bottom-0 mx-auto
    max-w-app`), height `h-16` plus `pb-[env(safe-area-inset-bottom)]`. A
    `TABS` constant holds `{ to, label, icon }` for the three tabs, so adding
    one later is one line. Each tab is a React Router `NavLink` (`end` on `/`),
    which sets `aria-current="page"` on the active one. Each tab fills its
    column (well over 44 px) and has a visible `focus-visible` ring. Icons are
    `aria-hidden`; the label is the accessible name.
  - `src/components/shell/RouteErrorPage.tsx`: the root `errorElement`. It
    shows `ErrorState` with the generic message and a "Volver al inicio" link
    to `/`.
  - `src/App.tsx`: root route `{ element: <AppFrame />, errorElement:
    <RouteErrorPage />, children: [...] }`. Inside it: the existing
    `RedirectIfSignedIn` group; `RequireSession` > `AppShell` > `/`,
    `/proposals`, `/profile`; and `*` NotFound.
  - `src/pages/ProposalsPage.tsx`: `h1` "Propuestas" plus `EmptyState` with
    title "Muy pronto" and description "Acá vas a ver los libros propuestos y
    votarlos."
  - `src/pages/ProfilePage.tsx`: `h1` "Perfil", the member's
    `display_name` (React text), and "Cerrar sesión", moved from `HomePage`
    unchanged (the logout mutation with `onSettled: endSession`).
  - `src/pages/HomePage.tsx`: drop the log-out button and its mutation, and
    drop the page's own `mx-auto max-w-md min-h-svh` centering. Show a small
    `Skeleton` line while `health` is pending, keep "API conectada" on
    success, and show `ErrorState` with `onRetry={() => health.refetch()}` on
    error.
  - Done when (against the local API with `npm run dev`):
    - After log in, `/` shows the tab bar with Inicio active (`aria-current`).
    - Tapping Propuestas and Perfil changes the route and the active tab, and
      the browser back button works.
    - Perfil shows the name, and "Cerrar sesión" returns to `/login` with no
      tab bar there.
    - At a desktop width the column is centered on the darker backdrop and the
      tab bar spans only the column.
    - On a short phone viewport, the last line of content scrolls clear of the
      bar.
    - With the local API stopped, a reload of `/` shows the error message and
      "Reintentar". After the API restarts, "Reintentar" shows "API conectada".
    - `/xyz` shows the 404 page without the tab bar.
    - Tests, lint, and build pass.

## Files / areas

- New: `src/lib/error-messages.ts` (+ `error-messages.test.ts`),
  `src/components/states/Skeleton.tsx`, `EmptyState.tsx`, `ErrorState.tsx`,
  `src/components/shell/AppFrame.tsx`, `AppShell.tsx`, `TabBar.tsx`,
  `RouteErrorPage.tsx`, `src/pages/ProposalsPage.tsx`,
  `src/pages/ProfilePage.tsx`.
- Changed: `index.html`, `src/index.css`, `src/App.tsx`,
  `src/pages/HomePage.tsx`, `src/components/auth/auth-form.ts`,
  `src/components/auth/AuthLayout.tsx`, `src/components/ui/button.tsx` (one
  class), `blueprint/context/coding-standards.md`.
- Docs: in `coding-standards.md`, list the signed-in routes and the shell, and
  add the rule that async UI uses `Skeleton` / `EmptyState` / `ErrorState`
  with messages from `apiErrorMessage`. Update the F-03 entry's status
  through the normal finding flow (mark it `fixed` when the class change
  lands).

## Data / contracts

- **No new API calls.** Only `GET /healthz` (existing) on Inicio.
- **Routes**: `/` Inicio, `/proposals` Propuestas, `/profile` Perfil, all signed
  in. Feature 5 builds the proposals screen at `/proposals`. `/login`, `/signup`,
  `*` public and outside the shell. Unknown signed-in paths still hit the 404.
- **Error messages** (`apiErrorMessage`, by `ApiError.code`):

  | Code | Message |
  |---|---|
  | `network_error` | No pudimos conectar con el servidor. Revisá tu conexión y probá de nuevo. |
  | `unauthenticated` | Tu sesión se cerró. Ingresá de nuevo. |
  | `invalid_credentials` | El mail o la contraseña no coinciden. Revisalos y probá de nuevo. |
  | `forbidden` | No tenés permiso para hacer esto. |
  | `not_found` | No encontramos lo que buscabas. Puede que ya no exista. |
  | `email_taken` | Ya hay una cuenta con ese mail. Probá ingresar. |
  | `validation_failed` | Revisá los datos y probá de nuevo. |
  | `last_admin` | El club no puede quedarse sin admins. Nombrá a otra persona admin primero. |
  | `proposal_not_open` | Esa propuesta ya se leyó. |
  | `reading_in_progress` | El club ya está leyendo otro libro. Terminalo antes de empezar uno nuevo. |
  | `reading_finished` | Esa lectura ya terminó y sus juntadas no se pueden cambiar. |
  | `voting_closed` | La votación de esa propuesta ya cerró. |
  | `file_too_large` | El archivo pesa más de 50 MB. |
  | `storage_unavailable` | No pudimos guardar o leer el archivo. Probá de nuevo en un rato. |
  | anything else (`internal`, `not_ready`, `invalid_json`, `invalid_body`, `length_required`, `invalid_response`, unknown codes, non-API errors) | Algo salió mal. Probá de nuevo en un rato. |

  `errorReference` adds "Referencia: <requestId>" only for the last row, when a
  request id exists. Branch on `code`, never on the server's English `message`.
- **Safe areas**: `env(safe-area-inset-*)` with `viewport-fit=cover`; the insets
  are 0 in a normal browser tab, so desktop and Android layouts are unchanged.

## Testing

`npm run test` (Vitest, `node` environment). Logic only; components are checked
in the browser.

- `error-messages.test.ts`: every code in the table maps to its message; an
  unknown code, an `ApiError` with `invalid_response`, and a plain `Error` get
  the generic message; `errorReference` returns the reference for a generic
  `ApiError` with a request id, and `null` without one, for a mapped code such
  as `not_found`, and for a non-`ApiError`.
- `auth-form.test.ts`: unchanged and still green, which proves the refactor kept
  the auth messages identical.
- Manual run (Step 2 done-whens) against the local Docker API with
  `npm run dev`, with dev-server screenshots of `/` (phone and desktop widths),
  `/proposals`, `/profile`, and the API-down error state on `/`.
- Not verified here: real iPhone safe areas in installed mode. The insets are
  0 in desktop browsers, so the browser run only proves the layout doesn't
  break. Record that as remaining risk.

## Notes for the AI

- Port the look from `prototypes/proposals.html` using existing tokens
  (`bg-popover`, `border-surface-raised`, `text-faint`, `text-primary`,
  `bg-skeleton`, `bg-skeleton-shine`, `bg-backdrop`, `max-w-app`, `h-16`). No
  raw hex values. Tailwind arbitrary values with `env()` are fine for the insets.
- `/profile` and `/proposals` only enter routing here. Do not build profile
  data, XP, or proposals content.
- The Accounts behavior must not change: the guard, the redirect back after log
  in, the 401 rule, and logout clearing the device. Re-check log out from its
  new place on Perfil.
- After the F-03 change, the per-component `focus-visible:ring-ring` overrides
  added in Feature 3 become redundant. Leave them; removing them is churn.
- `prototypes/` stays until Feature 5 completes.
- No em dashes or ellipsis characters in copy or docs.


<!-- blueprint:completion {"schemaVersion":2,"specBytes":15144,"specSha256":"660c73db881b8d844754140b7e26831c5a366eaa40e55a8cb405f910ddabd30e","branch":"refs/heads/feature/app-shell","head":"86ee043337935aa94434bf636a5afdc3e2ab5f5e","baseRef":"refs/heads/main","baseCommit":"3d3642ef4496676733f5e3cd80aa505cda43a1e3","sourceTree":"0a8e48f90a333ea1f699e3fff99567f165fb6d01","landing":"local-merge","absentOptional":[]} -->

## Findings

### 04/F-03 [P3] closed - Button focus ring is below 3:1 contrast on the new charcoal background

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
Fixed 2026-12-02 in Feature 4 (App shell): `src/components/ui/button.tsx`
now uses `focus-visible:ring-ring` and `src/index.css` uses `outline-ring`
(both full strength, about 6.5:1 on charcoal). Awaiting `/audit` re-review.
Closed 2026-12-02 by the independent review of `86ee043` (scope: current; all
lenses). `src/components/ui/button.tsx:7` now uses `focus-visible:ring-ring`
and `src/index.css:118` uses `outline-ring`, so the shared defaults draw the
full-strength `#a3a9ff` ring. The change is class-only; it adds no new defect,
and the existing per-component `focus-visible:ring-ring` overrides are now
redundant but harmless, as the spec chose.

## Independent review

**Status:** passed
**Target commit:** 86ee043337935aa94434bf636a5afdc3e2ab5f5e
**Base commit:** 3d3642ef4496676733f5e3cd80aa505cda43a1e3
**Base ref:** main
**Spec hash:** 660c73db881b8d844754140b7e26831c5a366eaa40e55a8cb405f910ddabd30e
**Prepared by:** claude
**Builder model:** claude-opus-5-5
**Requested reviewer:** claude
**Requested model:** claude-opus-5-5
**Requested execution:** automatic
**Requested at:** 2026-12-02T22:27:12Z
**Workflow:** regular
**Check required:** no
**Reviewer adapter:** claude
**Reviewer model:** claude-opus-5-5
**Reviewer context:** fresh subagent
**Actual execution:** automatic
**Reviewed at:** 2026-12-02T22:31:11Z
**Scope:** current
**Lenses:** quality, security, performance, tests
**Verdict:** passed
**Check result:** not-required

### Handoff

Review the active spec and the complete `3d3642ef4496676733f5e3cd80aa505cda43a1e3..86ee043337935aa94434bf636a5afdc3e2ab5f5e` delta in a fresh
session or isolated subagent without the builder conversation. Run all Audit lenses from scratch.
Run Check when required above. Do not edit product code, accept findings, or
reuse the existing findings as the review scope.

### Commands

- `npm run test`: pass (7 files, 107 tests)
- `npm run lint`: pass (0 errors; 1 existing warning, `only-export-components` at `src/components/ui/button.tsx:66`, the shadcn `buttonVariants` export)
- `npm run build`: pass (`tsc -b` and `vite build`)

### Evidence

- Freshness verified before review: `HEAD` = target, `git merge-base main HEAD` = base, raw SHA-256 of tracked `blueprint/context/current-feature.md` matches, and only `blueprint/context/review.md` differed from the target.
- Reviewed the full `3d3642e..86ee043` delta (23 files): `index.html`, `src/App.tsx`, `src/index.css`, `src/components/shell/*`, `src/components/states/*`, `src/lib/error-messages.ts` and its test, `src/components/auth/auth-form.ts` and `AuthLayout.tsx`, `src/components/ui/button.tsx`, `src/pages/{HomePage,ProfilePage,ProposalsPage,NotFoundPage}.tsx`, plus `coding-standards.md`, `project-plan.md`, and the spec; followed callers into `RequireSession`, `RedirectIfSignedIn`, `returnPath`, `query-client.ts`, and `auth-form.test.ts`.
- `auth-form.test.ts` is unchanged in the delta and passes, so the shared-map refactor keeps the tested auth messages, including the "Referencia" format.
- Built CSS confirms the skeleton shine keyframes, `content` on the `::after`, the `prefers-reduced-motion` hide, all four safe-area insets, and `padding-bottom: calc(4rem + env(safe-area-inset-bottom) + 1.5rem)` on the shell.
- Security: no new API calls or trust boundaries; `display_name` and request ids render as React text; `RouteErrorPage` shows only the mapped message, never the raw error; logout still runs `endSession` on settle.
- Contrast computed from the theme tokens (WCAG formula): `text-faint` on `#333333` about 4.17:1, on the error box about 3.90:1; full-strength ring on charcoal about 6.52:1.
- No skipped, focused, or placeholder tests found in `src`.

### Findings

- F-03 [P3] closed (re-reviewed: shared focus ring defaults are full strength)
- F-04 [P3] open (faint 12 px text below 4.5:1 on the tab bar and the error reference line)
- F-05 [P3] open (log out from Perfil makes the next log in land on Perfil)

### Remaining risk

- No browser run in this review (dev server deliberately not started); layout, navigation, active tab, and API-down retry behavior were verified from code and built CSS only, not the Step 2 done-whens in a browser.
- No `Browser tests` command is declared, so no automated browser evidence exists.
- Real iPhone safe areas in installed (standalone) mode are unverified; insets are 0 in desktop browsers.
- No dedicated security or performance command is declared; no dependency vulnerability scan was run.
- The spec's In scope bullet for F-03 names `focus-visible:ring-ring/50` as the full-strength ring; Build step 1 and the code use `focus-visible:ring-ring`. The code is correct; the spec bullet is a doc typo.

## Try it now

Run or do:

With the local API and `npm run dev` running, log in at http://localhost:5173/login, then tap "Perfil" in the bottom tab bar.

Expected:

The address changes to `/profile`, the page shows "Perfil", your display name, and a "Cerrar sesión" button, and in the tab bar Perfil turns periwinkle and bold while Inicio and Propuestas are grey.

This proves:

The shell's tab bar navigation between signed-in pages, the active-tab marking, and log out's new place on Perfil.
