# Feature: Accounts

**From build-plan:** feature 3
**Build attempt:** 1
**Branch:** feature/accounts
**Status:** verified

## Goal

A member can sign up, log in, stay logged in on the device, and log out. Every
screen except log in and sign up needs a session. When the API answers `401`
`unauthenticated` (a dead token), the app clears the stored session and returns
to log in.

## Design reference

- `blueprint/reference/design/auth_page.png` (the original image) and
  `prototypes/auth.html` (the approved prototype; its views "Ingresar", "Campo
  con foco", "Errores", "Crear cuenta").
- Where they differ, the prototype wins. The image shows "Nombre de usuario o
  Mail" and "Recuperar cuenta". The API logs in by email only (`LogInRequest`)
  and has no password recovery, so the prototype uses "Mail" and has no
  recovery link. Do not add either.
- Layout from the prototype: welcome card (1 px `border-border` outline,
  card radius, centered text) with the illustration, heading, and the
  paragraph; then the form with pill inputs (52 px, `h-13`, `rounded-full`,
  transparent background, `border-border`, placeholder in
  `text-muted-foreground`, focus ring in `ring`), a pill primary button
  (`h-13`, `rounded-full`, `text-lg font-medium`, `bg-primary
  text-primary-foreground`), and an underlined text link below it (min 44 px
  tall).
- The illustration is a PNG the user supplies later. Use the prototype's dashed
  placeholder box (`role="img"`, `aria-label="Ilustración de libros"`). Never
  draw the art in CSS or SVG.
- Copy (Spanish, rioplatense), from the prototype:
  - Log in heading: "Bienvenido a Mate Literario". Sign up heading: "Sumate al club".
  - Paragraph (both): "En esta página vas a poder ver todos los libros que
    leímos, dejar reseñas, propuestas para próximas juntadas y **ganar sellos y
    puntos hasta convertirte en el mate de oro!!!!**" (bold part as in the prototype).
  - Fields: "Tu nombre en el club" (sign up only, hint "Así te van a ver los
    demás. Hasta 60 caracteres."), "Mail", "Contraseña".
  - Buttons: "Ingresar" / "Crear cuenta". Links: "No tengo cuenta" / "Ya tengo cuenta".

## In scope

- **Session store** in `localStorage`: the token plus the current member's `id`,
  `display_name`, and `is_admin`. Nothing else (no email, never the password).
  Readable from React and from non-React code.
- **API calls** for `signUp`, `logIn`, `logOut`, and `getCurrentMember`, using
  `apiFetch` and the generated types.
- **Log in page** at `/login` and **sign up page** at `/signup`, public.
  A visitor who already has a session is sent to `/`.
- **Session guard**: every other app route (today only `/`) needs a session.
  Without one, the app goes to `/login`, remembering the requested path; after
  log in it returns there.
- **Stay logged in**: on start with a stored session, the app renders at once
  from storage and refreshes the member with `getCurrentMember`, saving any
  changed `display_name` or `is_admin`.
- **Log out**: a "Cerrar sesión" button on the current home placeholder,
  plus a greeting with the member's name.
- **Session lost**: any query or mutation that fails with `401`
  `unauthenticated` clears the session and the query cache; the guard then
  shows log in.
- Form states: idle, submitting (button disabled, no double submit), empty-field
  errors, and API errors mapped to Spanish messages.

## Out of scope

- The app shell, bottom tab bar, safe areas, the `bg-backdrop` around the
  column, and the shared app-wide error states and per-code messages (Feature 4).
  This feature maps only the codes the four account operations return.
- Profile, Members, and admin screens. `is_admin` is stored but no admin UI
  appears yet.
- Password recovery, "username" log in, show/hide password, remember-me choice.
- Client-side email format or length rules beyond "not empty"; the server
  validates.
- Syncing log out across browser tabs (`storage` event).
- The final welcome illustration and the mate icon (user-supplied PNGs).
- PWA, offline notice, install hint.

## Build loop

- Step review: **per feature** (`workflow.stepReview: feature`). Build all
  steps, then stop once for review of the whole feature.
- Checkpoint commits are disabled (`workflow.checkpointCommits: disabled`). No
  commits during `/implement`. `/complete` creates the single feature commit on
  `feature/accounts` and lands it with a local merge.
- Before review: `npm run test`, `npm run lint` (0 errors), and `npm run build`
  all pass, plus the manual run against the local API described in Testing.

## Build steps

- [x] **1. Session store, account calls, and the `401` rule.**
  - `src/lib/session.ts`: `parseStoredSession(raw: string | null): Session | null`
    (pure), plus `getSession()`, `saveSession(session)`, `clearSession()`,
    `subscribeSession(listener)`, and a `useSession()` hook built on
    `useSyncExternalStore`. The parsed value is cached in module memory so the
    snapshot is stable; `localStorage` is read once on load and written on
    save/clear. Storage read or write that throws (blocked storage) is treated
    as "no stored session" and the session lives in memory only.
  - `src/api/accounts.ts`: `signUp(body)`, `logIn(body)` (both `POST`, return
    `Session`), `logOut(token)` (`DELETE /v1/sessions/current`),
    `getCurrentMember(token, signal)` (`GET /v1/users/me`, returns `User`).
    Request and response types come from `components['schemas']`.
  - `src/lib/query-client.ts`: `isSessionLost(error)` is true only for an
    `ApiError` with status `401` and code `unauthenticated` (never
    `invalid_credentials`). A `QueryCache` and `MutationCache` `onError` call
    one `endSession()` that clears the session and then the query cache.
  - Done when: `npm run test` passes with the tests listed under Testing for
    this step, and `npm run build` passes. The app still shows the current
    home page.

- [x] **2. Log in and sign up pages, routes, and the guard.**
  - `src/pages/LoginPage.tsx` and `src/pages/SignUpPage.tsx`, sharing
    `src/components/auth/AuthLayout.tsx` (welcome card + slot) and
    `src/components/auth/AuthField.tsx` (sr-only `<label>`, pill input, optional
    hint, error text).
  - `src/components/auth/auth-form.ts` (pure, no components):
    `emptyFieldErrors(values, fields)` returning Spanish messages for empty
    fields ("Escribí tu nombre", "Escribí tu mail", "Escribí tu contraseña";
    name and email are checked trimmed, the password as typed), and
    `authErrorMessage(error, form)` mapping an error to one Spanish form message:
    - `invalid_credentials`: "El mail o la contraseña no coinciden. Revisalos y probá de nuevo."
    - `email_taken`: "Ya hay una cuenta con ese mail. Probá ingresar."
    - `validation_failed` on sign up: "Revisá los datos: el mail tiene que ser
      válido, el nombre puede tener hasta 60 caracteres y la contraseña hasta 72."
    - `validation_failed` on log in: "Completá el mail y la contraseña."
    - `network_error`: "No pudimos conectar con el servidor. Revisá tu conexión y probá de nuevo."
    - anything else: "Algo salió mal. Probá de nuevo en un rato." followed by
      "Referencia: <requestId>" when the `ApiError` has one.
  - Submit: run `emptyFieldErrors` first; with any error, send nothing, mark
    those inputs `aria-invalid` with `aria-describedby` to their error, and
    focus the first one. Otherwise call the API through a `useMutation`; the
    button is disabled and reads "Ingresando" / "Creando cuenta" while pending.
    A field's error clears when that field changes. The form message renders in
    a `role="alert"` box (prototype `.form-error`) and clears on the next submit.
    On success, `saveSession({ token, user: { id, display_name, is_admin } })`
    and navigate (replace) to the remembered path or `/`.
  - Inputs: `type="email"` + `autoComplete="email"`, password
    `autoComplete="current-password"` (log in) / `"new-password"` (sign up),
    name `autoComplete="nickname"` with `maxLength={60}`. The form uses
    `noValidate` so the app's messages, not browser bubbles, show.
  - `src/components/auth/RequireSession.tsx`: layout route. No session:
    `<Navigate to="/login" replace state={{ from }} />` with `from` = current
    pathname + search. With a session: `<Outlet />`.
    `src/components/auth/RedirectIfSignedIn.tsx`: with a session, navigate to `/`.
  - `returnPath(state)` (pure, in `auth-form.ts`): returns `state.from` only
    when it is a string starting with `/` and not `//`; otherwise `/`.
  - `src/App.tsx`: `/login` and `/signup` wrapped by `RedirectIfSignedIn`;
    `/` under `RequireSession`; `*` stays public `NotFoundPage`.
  - Done when: tests for `emptyFieldErrors`, `authErrorMessage`, and
    `returnPath` pass; lint and build pass; against the local API, opening `/`
    with no session lands on `/login`; signing up a new email lands on `/`;
    a wrong password shows the `invalid_credentials` message; a taken email
    shows the `email_taken` message; submitting empty fields shows field
    errors without a network request; `/login` while signed in goes to `/`.

- [x] **3. Stay logged in, refresh, log out, and session lost.**
  - `RequireSession` runs `useQuery({ queryKey: ['me'], ... })` with
    `getCurrentMember` while a session exists. On data whose `display_name` or
    `is_admin` differ from storage, `saveSession` with the same token and the
    new values. A network or 5xx failure keeps the stored session (default
    retry rules); a `401` ends it through the global rule from step 1.
  - `src/pages/HomePage.tsx`: add "Hola, <display_name>" (React text only) and
    a "Cerrar sesión" button (min 44 px). On tap: disable the button, call
    `logOut(token)`, and when it settles, success or failure, call
    `endSession()`. A failed log out still clears the device: the member asked
    to leave it, and a `401` means the token was already dead. Keep the
    existing API status line.
  - Done when: against the local API, reloading `/` while logged in stays on
    `/` with the greeting; "Cerrar sesión" returns to `/login`, and the old
    token now gets `401` from `/v1/users/me`; replacing the stored token in
    `localStorage` with a wrong value and reloading lands on `/login` with
    the stored session removed; logging in from there returns to the page
    that was open. `npm run test`, lint, and build pass.

## Files / areas

- New: `src/lib/session.ts` (+ `session.test.ts`), `src/api/accounts.ts`
  (+ `accounts.test.ts`), `src/components/auth/AuthLayout.tsx`,
  `src/components/auth/AuthField.tsx`, `src/components/auth/auth-form.ts`
  (+ `auth-form.test.ts`), `src/components/auth/RequireSession.tsx`,
  `src/components/auth/RedirectIfSignedIn.tsx`, `src/pages/LoginPage.tsx`,
  `src/pages/SignUpPage.tsx`.
- Changed: `src/lib/query-client.ts` (+ tests), `src/App.tsx`,
  `src/pages/HomePage.tsx`.
- Unchanged: `src/api/client.ts`, `src/api/schema.d.ts`, `api/openapi.yaml`,
  `src/index.css` (existing tokens cover the screen), `src/components/ui/button.tsx`
  (pill size via `className` on `Button`).
- Docs: add the route paths (`/login`, `/signup`, `/` guarded) and the session
  rule to the Data and API Boundaries section of
  `blueprint/context/coding-standards.md`.

## Data / contracts

- **Routes** (settles the overview TODO for these two): `/login` and `/signup`
  public; everything else needs a session. Short English paths keep URLs
  stable while all visible copy stays Spanish.
- **API** (from `api/openapi.yaml`):
  - `signUp` `POST /v1/users`, body `SignUpRequest { email, password,
    display_name }`, `201` `Session`; errors `400 invalid_json`,
    `409 email_taken`, `422 validation_failed`, `500 internal`.
  - `logIn` `POST /v1/sessions`, body `LogInRequest { email, password }`,
    `201` `Session`; errors `401 invalid_credentials` (no session effect),
    `422 validation_failed` (empty field only), `500`.
  - `logOut` `DELETE /v1/sessions/current` with bearer token, `204`; `401
    unauthenticated` when already dead.
  - `getCurrentMember` `GET /v1/users/me` with bearer token, `200` `User`;
    `401 unauthenticated`.
  - Body values are sent as typed; the server trims email and name and never
    trims the password.
- **Stored session**: key `mate-literario:session`, JSON
  `{ "token": string, "user": { "id": string, "display_name": string, "is_admin": boolean } }`.
  `parseStoredSession` returns `null` (and the store removes the key) for
  missing, non-JSON, or wrongly typed data, or an empty token. The type is
  built from the generated `User` with `Pick<User, 'id' | 'display_name' | 'is_admin'>`.
- **Session lost**: only `ApiError` status `401` with code `unauthenticated`.
  Effect: remove the stored session, clear the TanStack Query cache, guard
  redirects to `/login` with `from`.
- **Never stored**: the password (kept only in component state until the
  request is sent and the page unmounts), the email, the full `User`.

## Testing

`npm run test` (Vitest, `node` environment; no React Testing Library or jsdom
added). Tests cover logic only; pages and guards are checked in the browser.

- `session.test.ts` (with a `Map`-backed `localStorage` stubbed through
  `vi.stubGlobal`, module re-imported per test with `vi.resetModules()`):
  `parseStoredSession` accepts a valid session and rejects `null`, non-JSON,
  missing `user`, wrong field types, and an empty token; `saveSession` writes
  the key and notifies subscribers; `clearSession` removes it and notifies; a
  stored malformed value loads as `null`; a throwing `localStorage` does not
  throw out of `getSession`/`saveSession`.
- `accounts.test.ts` (fetch mocked as in `client.test.ts`): each call uses the
  right method and path, `logOut`/`getCurrentMember` send the bearer token,
  `signUp`/`logIn` send the JSON body and no `Authorization`.
- `query-client.test.ts`: `isSessionLost` is true for `401 unauthenticated`
  and false for `401 invalid_credentials`, `403`, `0 network_error`, and a
  plain `Error`; a query and a mutation failing with `401 unauthenticated`
  clear the stored session and the cache; one failing with
  `invalid_credentials` leaves the session in place.
- `auth-form.test.ts`: `emptyFieldErrors` (whitespace-only name and email are
  empty, a whitespace password is not); `authErrorMessage` for each listed
  code, both forms, and the request id suffix; `returnPath` for a valid path,
  `//evil.example`, a full URL, a non-string, and missing state.
- Manual run (Steps 2 and 3 done-whens) against the local Docker API with
  `npm run dev`, with dev-server screenshots of `/login`, `/login` showing the
  credentials error and field errors, and `/signup`. No browser test command
  is declared, so no automated browser tests.

## Notes for the AI

- Read `prototypes/auth.html` for exact spacing and states; port its look with
  existing Tailwind tokens (`h-13`, `rounded-full`, `text-muted-foreground`,
  `text-destructive`, `bg-destructive/10` for the form error box,
  `border-border`, `ring-ring`, `max-w-app`). No raw hex values.
- Keep the page centered at `max-w-app` with simple padding; the app shell
  layout comes in Feature 4.
- Pass the token explicitly to `apiFetch` (`getSession()?.token`); do not
  change `apiFetch`.
- Branch on `ApiError.code`, never on `message`. Render member names as React
  text only.
- Avoid a circular import: `session.ts` must not import `query-client.ts`;
  `endSession()` lives in `query-client.ts` and imports `clearSession`.
- `prototypes/` stays until Feature 5 completes.
- No em dashes or ellipsis characters in copy or docs.


<!-- blueprint:completion {"schemaVersion":2,"specBytes":15666,"specSha256":"e4d6a31f559c1d52ebe12a42821fe7a1f83f20b7fd5fa4424f5386a2d8c9d49a","branch":"refs/heads/feature/accounts","head":"de18729898613e780e34125e980a37bb35dc7314","baseRef":"refs/heads/main","baseCommit":"7cf973933bb82720e8f47d22bb678fec1eec4334","sourceTree":"83f7ff18c27d16f38a179ab4bc49f6d4bceb02d9","landing":"local-merge","absentOptional":[]} -->

## Independent review

**Status:** passed
**Target commit:** de18729898613e780e34125e980a37bb35dc7314
**Base commit:** 7cf973933bb82720e8f47d22bb678fec1eec4334
**Base ref:** main
**Spec hash:** e4d6a31f559c1d52ebe12a42821fe7a1f83f20b7fd5fa4424f5386a2d8c9d49a
**Prepared by:** claude
**Builder model:** claude-opus-5-5
**Requested reviewer:** claude
**Requested model:** claude-opus-5-5
**Requested execution:** automatic
**Requested at:** 2026-12-02T21:31:27Z
**Workflow:** regular
**Check required:** no
**Reviewer adapter:** claude
**Reviewer model:** claude-opus-5-5
**Reviewer context:** fresh subagent
**Actual execution:** automatic
**Reviewed at:** 2026-12-02T21:34:55Z
**Scope:** current
**Lenses:** quality, security, performance, tests
**Verdict:** passed
**Check result:** not-required

### Handoff

Review the active spec and the complete `7cf973933bb82720e8f47d22bb678fec1eec4334..de18729898613e780e34125e980a37bb35dc7314` delta in a fresh
session or isolated subagent without the builder conversation. Run all Audit lenses from scratch.
Run Check when required above. Do not edit product code, accept findings, or
reuse the existing findings as the review scope.

### Commands

- `npm run test`: pass (6 files, 80 tests)
- `npm run lint`: pass (0 errors; 1 existing warning in `src/components/ui/button.tsx:66`, outside the delta)
- `npm run build`: pass (`tsc -b` plus `vite build`)

### Evidence

- Freshness verified before review: `HEAD` = target, `git merge-base main HEAD` = base commit, SHA-256 of the raw `blueprint/context/current-feature.md` bytes = spec hash (spec is tracked, so no snapshot is needed), and only `blueprint/context/review.md` differed from the target.
- Reviewed all 20 files in `7cf9739..de18729`: `src/lib/session.ts`, `src/lib/query-client.ts`, `src/api/accounts.ts`, `src/components/auth/*`, `src/pages/{Login,SignUp,Home}Page.tsx`, `src/App.tsx`, their tests, and the spec and coding-standards doc changes. Also read `src/api/client.ts`, `src/components/ui/button.tsx`, `src/index.css` tokens, and `prototypes/auth.html` with `theme.css`.
- Security: the session stores only token, `id`, `display_name`, and `is_admin`, never the email or password. Stored JSON is shape-checked and bad values are removed. Only `401 unauthenticated` ends the session; `invalid_credentials` does not. `returnPath` rejects `//`, `/\`, absolute, and relative values. Member names render only as React text. Added lines contain no `dangerouslySetInnerHTML`, `any`, or console output.
- Spec conformance: the inputs and card use `border-input` (#ececec), which matches the prototype's `--border-strong`, and the prototype wins over the spec's `border-border`. `text-xl` matches the prototype's `--text-lg` (1.25rem). `cn` merges `focus-visible:ring-ring` over the shadcn `/50` default (checked by running it).
- Tests: no focused, skipped, or todo tests in `src`. The session, account-call, `isSessionLost`/`endSession`, and auth-form logic each has tests with concrete assertions.

### Findings

- No new findings.
- F-03 [P3] open: an earlier finding, re-examined and still open (the shared button and outline focus-ring default). It does not block.

### Remaining risk

- This reviewer did not exercise the browser flows (log in, sign up, guard redirect, reload, log out, session lost). There is no browser test command, Check was not required, and no dev server was started per the review boundary. The spec records them as verified manually.
- `RequireSession` and the `['me']` refresh-and-save logic sit in components without unit tests, as the spec allows. Their behavior rests on that manual run.
- Not reviewed for a live dependency vulnerability scan (none declared, and no network tools run).

## Try it now

Run or do:

With the local API and `npm run dev` running, open http://localhost:5173/login in a private window and tap "Ingresar" with both fields empty.

Expected:

No request is sent. "Escribí tu mail" appears under the Mail pill and "Escribí tu contraseña" under the Contraseña pill, both outlined in the error color, and focus moves to the Mail field. Typing in Mail clears its error.

This proves:

The log in form's empty-field validation: Spanish field errors, focus on the first problem, and errors clearing on input.
