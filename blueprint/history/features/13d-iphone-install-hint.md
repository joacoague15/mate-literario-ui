# Feature: iPhone install hint

**From build-plan:** feature 13d
**Build attempt:** 1
**Status:** verified
**Branch:** feature/iphone-install-hint

## Goal

iPhone Safari never offers to install a web app, so members don't know they
can. Show a short "Add to Home Screen" explanation on iPhone and iPad Safari
while the app is not installed, until the member taps "Entendido". It never
shows again on that device after that.

## In scope

- **When it shows** (pure function `shouldShowInstallHint` in
  `src/lib/install-hint.ts`, tested):
  - iOS or iPadOS: the user agent has `iPhone`, `iPad`, or `iPod`, or it has
    `Macintosh` with `maxTouchPoints > 1` (iPadOS Safari reports itself as a
    Mac).
  - Safari, not another iOS browser: the user agent has `Safari/` (in-app
    browsers such as Instagram's usually lack it) and none of `CriOS`,
    `FxiOS`, `EdgiOS`, `OPiOS`, or `GSA`. This follows the plan's "on iPhone
    Safari".
  - Not already installed: `navigator.standalone !== true` and
    `matchMedia('(display-mode: standalone)')` does not match.
  - Not seen before on this device.
- **Shown on every screen, including log in and sign up.** An installed iPhone
  app keeps its own storage, separate from Safari, so installing before logging
  in saves a second log in.
- **"Seen" flag**: `localStorage` key `mate-literario:install-hint-seen`
  (value `'1'`), the overview's "Install hint seen" boolean, following
  `SESSION_STORAGE_KEY`'s naming. Set only when the member taps "Entendido";
  until then the hint shows on each visit. Storage that is missing or throws is
  treated as not seen, and a failed write keeps the hint hidden for the rest of
  the session only (same try/catch pattern as `session.ts`). Logging out does
  not clear it.
- **Look**: a third bar in the shared top area from 13c, after the offline and
  update bars, in the same style (`bg-popover` area, `text-sm`):
  - Title **"Instalá Mate Literario."**
  - Text: "Tocá Compartir <Share icon> (o “⋯” y después Compartir) y elegí
    “Agregar a inicio” <SquarePlus icon>." The lucide icons are inline and
    `aria-hidden`, so the text reads on its own. The "⋯" path covers Safari
    layouts where Share sits in the "⋯" menu.
  - **"Entendido"** button: at least 44 px tall, visible focus ring. It hides
    the hint and sets the flag.
  - It uses `data-top-bar`, so the top area's safe-area and background rules
    apply. It is not a live `role="status"` region: it is there from the first
    paint, not a change to announce. It is a labeled region
    (`aria-label="Instalar la app"`).
- **State**: `useInstallHint()` reads the detection once on mount (lazy
  `useState`) and returns `{ visible, dismiss }`.

## Out of scope

- Android or desktop install UI (Chrome offers its own prompt).
- Showing the hint in iOS browsers other than Safari.
- Re-showing the hint after "Entendido", or a setting to bring it back.
- Images or screenshots of the Share sheet.

## Build loop

`workflow.stepReview` is `feature`: `/implement` builds every step, checking
each `Done when`, then presents one review at the end. `checkpointCommits` is
`disabled`, so there are no per-step commits. `/complete` makes the single
feature commit on `feature/iphone-install-hint`.

## Build steps

- [x] **1. Detection and the seen flag, with tests.** Add
  `src/lib/install-hint.ts` (`shouldShowInstallHint`, `readInstallHintSeen`,
  `markInstallHintSeen`, the key) and `src/lib/install-hint.test.ts`.
  **Done when:** `npm run test` passes with cases for iPhone Safari (shows),
  iPad on iPadOS reporting `Macintosh` with touch (shows), a Mac with no touch
  (hidden), Android Chrome (hidden), iPhone Chrome `CriOS` and Firefox `FxiOS`
  (hidden), installed via `standalone` or display mode (hidden), and already
  seen (hidden).

- [x] **2. The hint in the top area.** Add `useInstallHint` and
  `src/components/shell/InstallHint.tsx`, mounted third in `AppFrame`'s top
  area.
  **Done when:** `npm run lint`, `npm run test`, and `npm run build` pass. In
  `npm run dev` with Chrome DevTools emulating an iPhone (Safari user agent),
  the hint shows on log in and on the tabs; "Entendido" hides it and it stays
  hidden after a reload; a desktop user agent never shows it (manual, reported
  only if run).

## Files / areas

- New: `src/lib/install-hint.ts`, `src/lib/install-hint.test.ts`,
  `src/lib/useInstallHint.ts`, `src/components/shell/InstallHint.tsx`.
- `src/components/shell/AppFrame.tsx` (mount it in the top area).

## Data / contracts

One device-only `localStorage` key, `mate-literario:install-hint-seen` = `'1'`,
already planned in the overview's data model. No API or route change.

## Testing

- Vitest (node): `shouldShowInstallHint` with real user-agent strings, passed
  in as plain inputs (user agent, `maxTouchPoints`, installed flag, seen flag),
  so no DOM is needed.
- The component and storage glue are checked manually. Real iPhone behavior
  needs the deployed site and is not claimed here.

## Notes for the AI

- Keep detection inputs injectable so the function stays pure; the hook reads
  `navigator.userAgent`, `navigator.maxTouchPoints`, `navigator.standalone`
  (typed via a narrow cast, as it is non-standard), `matchMedia`, and storage.
- Copy is Spanish with voseo, like the rest of the app.
- Do not touch `prototypes/`.


<!-- blueprint:completion {"schemaVersion":2,"specBytes":5354,"specSha256":"7ea2924454cf0ce03bff52285c0ada12af920d1944515dfba1a59f670b97e49f","branch":"refs/heads/feature/iphone-install-hint","head":"857d659501a5213a296fe7258818a0389aa26326","baseRef":"refs/heads/main","baseCommit":"857d659501a5213a296fe7258818a0389aa26326","sourceTree":"78eb83c4891066c437cc0af4c7bea3d1a7a61a43","landing":"local-merge","absentOptional":[]} -->

## Try it now

Run or do:

Run `npm run dev` yourself and open http://localhost:5173/login in Chrome. In DevTools, turn on device emulation and pick an iPhone, then reload. Tap "Entendido", then reload again.

Expected:

Before tapping, a bar at the top reads "Instalá Mate Literario. Tocá Compartir (o “⋯” y después Compartir) y elegí “Agregar a inicio”." with an "Entendido" button. After tapping, the bar disappears and stays gone after the reload. With device emulation off, the bar never shows.

This proves:

The hint shows only on iPhone Safari, and dismissing it is remembered on the device.
