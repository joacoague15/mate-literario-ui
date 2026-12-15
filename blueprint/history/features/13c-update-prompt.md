# Feature: Update prompt

**From build-plan:** feature 13c
**Build attempt:** 1
**Status:** verified
**Branch:** feature/update-prompt

## Goal

When a new version of the app is deployed, the installed app picks it up on the
next open and shows a small "update available - reload" prompt. One tap
reloads into the new version. Nothing swaps in by itself mid-session, so a
review being written is never lost to an automatic reload.

## In scope

- **Update state**: `src/lib/app-update.ts`, a tiny external store in the
  pattern of `src/lib/toast.ts`:
  - `markUpdateReady()`, `isUpdateReady()`, `subscribeToUpdate(listener)`
    (returns an unsubscribe), and `useUpdateReady()` via
    `useSyncExternalStore`, kept in the lib file like `toast.ts`'s hook.
  - `setApplyUpdate(fn)` and `applyUpdate()`: the reload action provided by
    the service worker registration.
  - `checkForUpdatesWhenVisible(registration, target = document)`: calls
    `registration.update()` each time `target` fires `visibilitychange` with
    `visibilityState === 'visible'`, and returns an unsubscribe. This is what
    makes "next open" work for an installed app resumed from the background,
    which does not reload the page or re-check the service worker.
- **Registration** in `src/main.tsx` (replaces 13b's plain `registerSW` call):
  `registerSW({ immediate: true, onNeedRefresh: markUpdateReady,
  onRegisteredSW: (_url, registration) => registration &&
  checkForUpdatesWhenVisible(registration) })`, and
  `setApplyUpdate(() => updateSW(true))` with the returned `updateSW`, which
  activates the waiting worker and reloads. `registerType: 'prompt'` stays.
- **Update prompt** `src/components/shell/UpdatePrompt.tsx`: a top bar in the
  same style as the offline notice (`bg-popover`, `text-sm`), with a lucide
  `RefreshCw` icon (`aria-hidden`), the text **"Hay una versión nueva."** and an
  **"Actualizar"** button (at least 44 px tall, visible focus ring) that calls
  `applyUpdate()`. No dismiss button; it stays until the member updates or
  closes the app. Wrapped in an always-mounted `role="status"` region so it is
  announced when it appears.
- **One sticky top area for both bars**: move the `sticky top-0 z-30` and the
  safe-area handling out of `OfflineNotice` into a wrapper in `AppFrame` that
  holds `OfflineNotice` then `UpdatePrompt`. The wrapper pulls up by
  `env(safe-area-inset-top)`, pads it back, and takes the `bg-popover`
  background only while at least one bar is shown (`:has()`, Tailwind
  `has-[...]`). The bars no longer pad the safe area themselves. With both
  shown, they stack: offline first, then update.

## Out of scope

- Updating automatically without asking, or a dismiss/"later" option.
- An "app ready to work offline" message (`onOfflineReady`).
- Periodic update polling on a timer; checks happen on open and on return to
  the foreground only.
- The iPhone install hint (13d).

## Build loop

`workflow.stepReview` is `feature`: `/implement` builds every step, checking
each `Done when`, then presents one review at the end. `checkpointCommits` is
`disabled`, so there are no per-step commits. `/complete` makes the single
feature commit on `feature/update-prompt`.

## Build steps

- [x] **1. Update state with tests.** Add `src/lib/app-update.ts` and
  `src/lib/app-update.test.ts`.
  **Done when:** `npm run test` passes with tests that listeners hear
  `markUpdateReady` and stop after unsubscribe, `applyUpdate` calls the
  function given to `setApplyUpdate`, and `checkForUpdatesWhenVisible` calls
  `update()` on a `visibilitychange` to `visible`, not to `hidden`, and not
  after unsubscribe (using a plain `EventTarget` with a `visibilityState`
  field and a fake registration).

- [x] **2. Registration, prompt, and the shared top area.** Wire `main.tsx`,
  add `UpdatePrompt`, and move the sticky and safe-area styles from
  `OfflineNotice` to the `AppFrame` wrapper.
  **Done when:** `npm run lint`, `npm run test`, and `npm run build` pass, and
  the built JS has the `onNeedRefresh` wiring. With `npm run preview`: after
  changing a visible string, rebuilding, and reloading, the "Hay una versión
  nueva." bar appears and "Actualizar" reloads into the new version; the
  offline bar still shows with network Offline (manual, reported only if run).

## Files / areas

- New: `src/lib/app-update.ts`, `src/lib/app-update.test.ts`,
  `src/components/shell/UpdatePrompt.tsx`.
- `src/main.tsx` (registration callbacks).
- `src/components/shell/AppFrame.tsx` (shared sticky top area).
- `src/components/shell/OfflineNotice.tsx` (drop its own sticky and safe-area
  styles).

## Data / contracts

No API, route, or persisted-data change. The service worker, its precache, and
`registerType: 'prompt'` from 13b stay as they are.

## Testing

- Vitest (node, no DOM library): the update store and
  `checkForUpdatesWhenVisible`, as in step 1.
- `UpdatePrompt` and the top area are thin glue, checked manually with
  `npm run preview`. Real-phone update behavior needs two deploys and is not
  claimed here.

## Notes for the AI

- `RouteErrorPage` also renders `AppFrame`, so the bars show there too. That is
  fine; registration stays in `main.tsx`, so it never runs twice.
- Copy is Spanish with voseo, like the rest of the app.
- 13b is on local `main` and unpushed; this feature ships with it in one push,
  at the user's call in `/complete`.
- Do not touch `prototypes/`.


<!-- blueprint:completion {"schemaVersion":2,"specBytes":5426,"specSha256":"687c38a7f3efe8075b5d3ccd2ffb959de77c9208bf36687388a42c068b491651","branch":"refs/heads/feature/update-prompt","head":"adba5ea27648b00e484a5e945245400448b297be","baseRef":"refs/heads/main","baseCommit":"adba5ea27648b00e484a5e945245400448b297be","sourceTree":"f68d2ed33de082c7e01f8d218002363dbde7153c","landing":"local-merge","absentOptional":[]} -->

## Try it now

Run or do:

Run `npm run build` and then `npm run preview` yourself, open the printed address in Chrome, and wait until DevTools > Application > Service workers shows it activated. Stop the preview, change any visible text (for example the "Estás sin conexión." copy), run `npm run build` and `npm run preview` again, then reload the page once.

Expected:

A bar appears at the top: "Hay una versión nueva." with an "Actualizar" button. Tapping "Actualizar" reloads the page, the bar is gone, and the changed text shows.

This proves:

A new version waits instead of swapping in, the prompt announces it, and "Actualizar" switches to it.
