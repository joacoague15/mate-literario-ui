# Feature: API client

**From build-plan:** feature 1b
**Build attempt:** 1
**Branch:** feature/api-client
**Status:** verified

## Goal

Give the app one typed way to call the Mate Literario API. This feature adds:

- TypeScript types generated from `api/openapi.yaml`;
- a small `fetch` wrapper that adds the token and turns every failure into one `ApiError` type;
- TanStack Query, wired at the app root.

The placeholder home proves the chain end to end by showing whether the API answers `GET /healthz`. Feature 1c uses that same line to check that the live site reaches the live API.

## In scope

- `npm run api:types`: generates `src/api/schema.d.ts` from `api/openapi.yaml` with openapi-typescript. The generated file is committed and never edited by hand.
- `src/api/client.ts`:
  - `apiFetch<T>(path, options)` for JSON requests, with an optional bearer token and no credentials mode;
  - `ApiError`, carrying `status`, `code`, `message`, and `requestId` (from `X-Request-Id`).
- `@tanstack/react-query` with one app-wide `QueryClient`, provided at the root of `src/App.tsx`. Its retry rule never retries a `4xx`.
- A one-line API status on `HomePage`, driven by a `getHealth` query.
- Unit tests for `apiFetch` / `ApiError` and for the retry rule.
- Docs: `AGENTS.md` Commands (`api:types`) and the coding-standards Data and API Boundaries section.

## Out of scope

- Storing the session token, reading it from `localStorage`, and the "any `401` returns to log in" behavior (Feature 3). This feature only accepts a token argument.
- Friendly Spanish messages per error code, and shared loading, empty, and error components (Feature 4).
- Render, the SPA rewrite, the production `VITE_API_URL`, and the server's CORS setting (Feature 1c).
- Query-string parameters (pagination `limit` / `cursor`, library `status`). Add them with the first feature that lists data (Feature 5).
- Multipart or binary uploads (`uploadBookFile`, an admin feature) and signed-link downloads.
- Hooks for any operation other than `getHealth`.
- Runtime validation of success bodies against the schema, and new libraries such as openapi-fetch, zod, or TanStack devtools.

## Build loop

Config: `workflow.stepReview: "feature"`, `workflow.checkpointCommits: "disabled"`.

- `/implement` builds every step in order and checks each step's Done when before moving on. There is no approval pause between steps and no checkpoint-commit prompt.
- One feature-level review happens after the last step.
- `/complete` creates the single feature commit. Nothing is committed during implementation.

## Build steps

- [x] **1. Generate the API types.**
  - Add this `package.json` script:
    `"api:types": "npx --yes --package=openapi-typescript@7.13.0 --package=typescript@5 openapi-typescript api/openapi.yaml -o src/api/schema.d.ts"`
  - It runs the generator in npx's isolated cache with its own TypeScript 5. openapi-typescript 7.13.0 requires `typescript ^5.x`, while the project uses TypeScript 7. Do **not** add openapi-typescript to `devDependencies`, and do not use `--force` or `--legacy-peer-deps`.
  - Run it once and keep the generated `src/api/schema.d.ts`.
  - If oxlint reports problems in the generated file, add `src/api/schema.d.ts` to `ignorePatterns` in `.oxlintrc.json`. Do not edit the generated file.
  - **Done when:**
    - `src/api/schema.d.ts` exists and exports `paths`, `components`, and `operations`;
    - `components["schemas"]["Error"]` and `operations["getHealth"]` are present;
    - running `npm run api:types` a second time leaves `git diff src/api/schema.d.ts` empty;
    - `npm run build` and `npm run lint` pass.

- [x] **2. Add `apiFetch` and `ApiError`.**
  - `src/api/client.ts` exports `ApiError`, `apiFetch`, and the `ApiErrorBody` type alias `components["schemas"]["Error"]`, following the contract in Data / contracts.
  - Use only the platform `fetch`, `Headers`, and `Response`.
  - Read the base URL through the existing `getApiUrl()` from `src/config.ts`, at call time.
  - Write `src/api/client.test.ts` in the same step (cases under Testing).
  - **Done when:** `npm run test`, `npm run build`, and `npm run lint` pass.

- [x] **3. Add TanStack Query at the app root.**
  - `npm install @tanstack/react-query`, v5. Its peer range already accepts React 19.
  - `src/lib/query-client.ts` exports:
    - `shouldRetryQuery(failureCount: number, error: unknown): boolean`, following the contract in Data / contracts;
    - `queryClient = new QueryClient({ defaultOptions: { queries: { retry: shouldRetryQuery } } })`.
    - Leave every other default unchanged (stale time 0, refetch on window focus).
  - `src/App.tsx` wraps `<RouterProvider>` in `<QueryClientProvider client={queryClient}>`. Keep `queryClient` out of `App.tsx` so the file only exports a component (fast-refresh rule).
  - Write `src/lib/query-client.test.ts` in the same step.
  - **Done when:** `npm run test`, `npm run build`, and `npm run lint` pass, and `/` and `/cualquier-cosa` still render.

- [x] **4. Show the API status on the home page.**
  - In `src/pages/HomePage.tsx`, call `useQuery({ queryKey: ['health'], queryFn: ({ signal }) => apiFetch<components['schemas']['Status']>('/healthz', { signal }) })`. `getHealth` is public, so it sends no token.
  - Below the existing lines, render one `<p role="status">` with:
    - pending: `Comprobando la conexión con la API`
    - success: `API conectada`
    - error, when the error is an `ApiError`: `No se pudo conectar con la API (<code>)`
    - error, any other `Error` (for example a missing `VITE_API_URL`): `No se pudo conectar con la API`
  - Do not use the ellipsis character in UI copy.
  - **Done when:**
    - `npm run build` and `npm run lint` pass;
    - with the local API running and listing `http://localhost:5173` in its `CORS_ALLOWED_ORIGINS`, `npm run dev` shows `API conectada` at http://localhost:5173;
    - with the API stopped, the same page shows `Comprobando la conexión con la API` while it retries, then `No se pudo conectar con la API (network_error)`.
    - If no local API is available during `/implement`, record that the live part was not observed. Do not claim it passed.

- [x] **5. Update project docs.**
  - `AGENTS.md` Commands: add `API types: npm run api:types`, with the rule: after copying a new `openapi.yaml` from the server into `api/`, regenerate and commit both files together. Add a note that local API calls need `http://localhost:5173` in the API's `CORS_ALLOWED_ORIGINS`.
  - `blueprint/context/coding-standards.md`, Data and API Boundaries:
    - Replace the Feature 1b TODO with the real rules:
      - call the API only through `apiFetch`;
      - take types from `src/api/schema.d.ts` (`components["schemas"][...]`), never hand-written duplicates;
      - catch `ApiError` and branch on `code`;
      - use TanStack Query for server state.
    - Reword "check its shape before use" to what is actually enforced. Error bodies are shape-checked into `ApiError`. Success bodies rely on the generated types, and the UI renders them only as React text (never `dangerouslySetInnerHTML`).
  - **Done when:** both files describe only commands, files, and rules that now exist, and `npm run test`, `npm run build`, and `npm run lint` pass.

## Files / areas

- Add: `src/api/schema.d.ts` (generated), `src/api/client.ts`, `src/api/client.test.ts`, `src/lib/query-client.ts`, `src/lib/query-client.test.ts`
- Change: `package.json` (script and dependency), `package-lock.json`, `src/App.tsx`, `src/pages/HomePage.tsx`, `AGENTS.md`, `blueprint/context/coding-standards.md`
- Maybe change: `.oxlintrc.json` (only if the generated file trips lint)
- Unchanged: `api/openapi.yaml`, `src/config.ts`, `src/main.tsx`, `src/pages/NotFoundPage.tsx`

## Data / contracts

All of this follows the API reference in `api/openapi.yaml`, `info.description`.

**`apiFetch<T>(path: string, options?: ApiFetchOptions): Promise<T>`**

- `ApiFetchOptions = { method?: 'GET' | 'POST' | 'PUT' | 'DELETE'; body?: unknown; token?: string; signal?: AbortSignal }`. `method` defaults to `GET`; the API accepts only these four.
- `path` starts with `/` and is appended to `getApiUrl()`, for example `/healthz` or `/v1/library`.
- Headers:
  - `Authorization: Bearer <token>` only when `token` is given;
  - `Content-Type: application/json` only when `body` is not `undefined`, with the body sent as `JSON.stringify(body)`.
- Never set `credentials` (the API reference says to send no credentials mode). Pass `signal` through to `fetch`.
- Success (`response.ok`):
  - `204` resolves to `undefined`;
  - otherwise the parsed JSON body, typed as `T`;
  - a success body that is not valid JSON throws `ApiError(status, 'invalid_response', ...)`.
- Failure (`!response.ok`):
  - when the body parses as `{ error: { code: string, message: string } }`, throw `ApiError(status, error.code, error.message, requestId)`;
  - for any other body, throw `ApiError(status, 'invalid_response', 'Unexpected <status> response from the API', requestId)`.
- `fetch` rejects:
  - with an `AbortError`: rethrow the original error unchanged (TanStack Query treats it as a cancellation);
  - with anything else (network down, DNS, or CORS blocked, which browsers report identically): throw `ApiError(0, 'network_error', <original message>, null)`.
- `requestId` comes from the `X-Request-Id` response header, or `null` when it's absent. The API lets cross-origin pages read it.

**`ApiError extends Error`**

- `name = 'ApiError'`.
- Readonly fields: `status: number` (`0` for network failures), `code: string`, `requestId: string | null`.
- `message` is the API's English message. Feature 4 maps `code` to Spanish copy.
- Declare the fields explicitly. `erasableSyntaxOnly` forbids constructor parameter properties.
- Codes:
  - API codes are listed in the reference: `invalid_json`, `unauthenticated`, `invalid_credentials`, `forbidden`, `not_found`, `email_taken`, `validation_failed`, `internal`, and the rest.
  - Client-only codes: `network_error` and `invalid_response`.

**`shouldRetryQuery(failureCount, error)`**

- Returns `false` when `error` is an `ApiError` with status 400 to 499. The request itself is wrong, or the session is gone; a retry can't help, and it would delay Feature 3's return to log in.
- Otherwise returns `failureCount < 3`, TanStack's default of three retries. This covers network failures, `5xx`, and non-API errors.

**Base URL:** `getApiUrl()` throws a plain `Error` naming `VITE_API_URL` when it's missing or invalid. That error passes through `apiFetch` unchanged (it is not an `ApiError`), so a configuration mistake doesn't look like an API failure.

## Testing

`npm run test` is the gate. All tests run in Vitest's `node` environment. Use `vi.stubGlobal('fetch', ...)` with real `Response` objects, and `vi.stubEnv('VITE_API_URL', 'http://api.test')`. Restore both after each test.

`src/api/client.test.ts`:
- **GET:**
  - calls `http://api.test/healthz` with method `GET`;
  - sends no `Authorization` header, no `Content-Type`, and no `credentials` option;
  - resolves to the parsed body.
- **Token:** `{ token: 'abc' }` sends `Authorization: Bearer abc`.
- **Body:** `{ method: 'POST', body: { title: 'X' } }` sends `Content-Type: application/json` and the JSON string.
- **204:** resolves to `undefined`.
- **Error response:** a `401` with `{ error: { code: 'unauthenticated', message: 'missing or invalid token' } }` and `X-Request-Id: req-1` rejects with an `ApiError` holding status `401`, that code and message, and `requestId: 'req-1'`.
- **No request id:** an error response without `X-Request-Id` gives `requestId: null`.
- **Non-JSON error body:** a `502` with an HTML body rejects with code `invalid_response` and status `502`.
- **Wrong error shape:** a `500` whose JSON is `{ "oops": true }` rejects with code `invalid_response`.
- **Non-JSON success body:** a `200` that isn't JSON rejects with code `invalid_response`.
- **Network failure:** `fetch` rejecting with a `TypeError` rejects with code `network_error` and status `0`.
- **Abort:** `fetch` rejecting with an `AbortError` `DOMException` rejects with that same error, not an `ApiError`.
- **Missing base URL:** an empty `VITE_API_URL` rejects with the config `Error` naming `VITE_API_URL`, not an `ApiError`.

`src/lib/query-client.test.ts`:
- `false` for an `ApiError` with status 400, 401, 404, and 422, at any failure count.
- `true` at failure counts 0 to 2 and `false` at 3, for:
  - `ApiError` status `0` (`network_error`);
  - `ApiError` status `500`;
  - a plain `Error`.

Not unit-tested (per the coding standards): the `HomePage` status line and the provider wiring. Step 4's Done when covers them through the dev server against a local API, observed or explicitly recorded as not observed. There is no Browser tests command.

Final gate: `npm run test`, `npm run build`, and `npm run lint` all pass.

## Notes for the AI

- **Generator isolation:** TypeScript 7 is the native compiler and doesn't satisfy openapi-typescript's `typescript ^5.x` peer, so the generator runs in npx's own cache.
  - The first `npm run api:types` needs network access to fetch it.
  - If npx can't resolve the two pinned packages, stop and report. Don't install a second TypeScript into the project.
  - The generated `.d.ts` is plain type declarations, and the project's TypeScript 7 build checks it.
- **No enums:** don't pass `--enum` or similar flags. Generated `enum`s would break `erasableSyntaxOnly`. String unions are what openapi-typescript emits by default.
- **Type imports:** `verbatimModuleSyntax` is on, so use `import type { components } from '@/api/schema'`.
- **Typing errors:** inside `apiFetch`, type the parsed error body as `unknown` and narrow it. Don't cast to `ApiErrorBody` before checking.
- **Status line:** keep it plain text with Tailwind utilities, no new component. Features 4 and 5 replace the home page.
- **Not observed:** if step 4's live check can't run, say so in the final packet and keep it as the Try it now path.

## Open questions

None block implementation. Review these three choices:

1. **Home status line:** the plan doesn't list it. It's the smallest real consumer of the client and gives Feature 1c its "live site reaches live API" check. Drop it if you'd rather keep the home untouched until real screens exist.
2. **Generator via npx:** `api:types` is pinned to exact versions but downloads them on first use instead of living in `package-lock.json`. That's the only way to avoid a TypeScript 5 / 7 peer conflict without forcing an install.
3. **Shape-checking rule:** the coding standards currently say to check every response's shape. This spec checks error bodies only and trusts the generated types for success bodies. Step 5 rewords the standard to match.

### Implementation record

- **Generator:** `npm run api:types` ran through npx's isolated cache (openapi-typescript 7.13.0 with TypeScript 5) and wrote `src/api/schema.d.ts`, 2,842 lines. A second run produced a byte-identical file. oxlint reported nothing in it, so `.oxlintrc.json` is unchanged.
- **TanStack Query:** `@tanstack/react-query` 5.108.4.
- **Tests:** 28 pass: 9 existing, 12 in `src/api/client.test.ts`, and 7 in `src/lib/query-client.test.ts`.
- **Not observed:** step 4's live checks (`API conectada` with the API up, and the retry-then-`network_error` text with it down) and step 3's route rendering. No dev server was started, and no local API was listening on `:8080` (connection refused). The build, lint, and unit tests cover the code paths. The live check is the Try it now path.


<!-- blueprint:completion {"schemaVersion":2,"specBytes":15581,"specSha256":"17c4e9095a7e6f14a4a08be612ae3228fe7f1e898edc7d0059aa1e28c7a26b08","branch":"refs/heads/feature/api-client","head":"950723bf0a36381190a9a14f6f34ba681cb2c02d","baseRef":"refs/heads/master","baseCommit":"950723bf0a36381190a9a14f6f34ba681cb2c02d","sourceTree":"348bfac91617c101a9286717d677f15a22e04bb2","landing":"local-merge","absentOptional":[]} -->

## Try it now

Run or do:

Start the local Go API with `http://localhost:5173` in its `CORS_ALLOWED_ORIGINS`, then from this project (with `.env.local` copied from `.env.example`):

```
npm run dev
```

Open http://localhost:5173.

Expected:

Under "La app del club, en construcción." a small grey line first reads "Comprobando la conexión con la API", then changes to "API conectada".

This proves:

The generated types, `apiFetch`, the `VITE_API_URL` setting, and TanStack Query work together against the real API, including the cross-origin (CORS) check.
