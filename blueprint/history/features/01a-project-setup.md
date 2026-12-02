# Feature: Project setup

**From build-plan:** feature 1a
**Build attempt:** 1
**Branch:** feature/project-setup
**Status:** verified

## Goal

Turn the Vite template into the project's base: Tailwind CSS, shadcn/ui, React Router, Vitest, and a validated `VITE_API_URL` setting. The app then shows a Spanish placeholder home and a not-found page, and every later feature has its styling, routing, test, and config foundations in place.

## In scope

- Remove the Vite template demo (counter, logos, hero image, social links, template CSS).
- `index.html`: `lang="es"`, title `Mate Literario`. Keep `public/favicon.svg` as the placeholder icon.
- Tailwind CSS v4 through its Vite plugin.
- `@/` path alias to `src/` (needed by shadcn/ui).
- shadcn/ui initialized with CLI defaults (`components.json`, `src/lib/utils.ts`, CSS variables) plus the `button` component.
- React Router with two routes: `/` (placeholder home) and `*` (not-found page with a link back home).
- Vitest with an `npm run test` script.
- `VITE_API_URL`: typed, validated by a pure function with unit tests, and documented in `.env.example`.
- Docs: `AGENTS.md` Commands and `blueprint/context/coding-standards.md` updated to the new reality.

## Out of scope

- TanStack Query, openapi-typescript, `api:types`, and the fetch wrapper (Feature 1b).
- Render, the SPA rewrite, and CORS (Feature 1c).
- Colors, fonts, spacing, and theme tokens from the reference images (Feature 2). Keep shadcn's generated default variables untouched, including any `.dark` block; no theme toggle.
- Bottom tab bar, safe areas, `viewport-fit=cover`, and shared loading/empty/error states (Feature 4).
- Any real screen route (log in, library, and so on). Their paths are named by the features that build them.
- PWA manifest and service worker, React Testing Library, jsdom, and a browser test harness.
- Rewriting the root `README.md`.

## Build loop

Config: `workflow.stepReview: "feature"`, `workflow.checkpointCommits: "disabled"`.

- `/implement` builds every step in order and verifies each step's Done when before moving on. There is no approval pause between steps and no checkpoint-commit prompt.
- One feature-level review happens after the last step.
- `/complete` creates the single feature commit. Nothing is committed during implementation.

## Build steps

- [x] **1. Strip the template and set the Spanish shell.**
  - Delete `src/App.css`, `src/assets/hero.png`, `src/assets/react.svg`, `src/assets/vite.svg`, and `public/icons.svg` (only the template App uses it).
  - Replace `src/App.tsx` with a minimal placeholder: an `<h1>` reading `Mate Literario` and one short Spanish line (for example `La app del club, en construcción.`).
  - Reduce `src/index.css` to an empty-ish base (no template variables).
  - `index.html`: `lang="es"`, `<title>Mate Literario</title>`.
  - **Done when:** `npm run build` and `npm run lint` pass, no file references a deleted asset, and `npm run dev` shows the Spanish placeholder at http://localhost:5173.

- [x] **2. Add Tailwind CSS v4.**
  - Install `tailwindcss` and `@tailwindcss/vite` as dev dependencies and add the plugin to `vite.config.ts`.
  - `src/index.css` starts with `@import "tailwindcss";`.
  - Style the placeholder with a few utilities (centered, readable padding) to prove they apply.
  - **Done when:** build and lint pass, and the dev page visibly picks up the utility classes. The built CSS in `dist/assets/` contains the generated utilities.

- [x] **3. Add the `@/` alias and initialize shadcn/ui.**
  - Add `"paths": { "@/*": ["./src/*"] }` to `compilerOptions` in both `tsconfig.json` and `tsconfig.app.json`. Do not add `baseUrl` (deprecated in recent TypeScript; first check whether TS 7 accepts `paths` without it, and adjust only if the build says otherwise).
  - Make Vite resolve the same alias. Use Vite's native tsconfig-paths option if the installed Vite 8 has one; otherwise use `resolve.alias` with `fileURLToPath(new URL('./src', import.meta.url))`.
  - Run `npx shadcn@latest init` non-interactively with its defaults, then `npx shadcn@latest add button`.
  - Review what the CLI wrote: `components.json`, `src/lib/utils.ts` (`cn`), CSS variables in `src/index.css`, `src/components/ui/button.tsx`, and new dependencies. Keep it as generated.
  - **Done when:**
    - build and lint pass;
    - `components.json` points its aliases at `@/components`, `@/lib`, and `@/components/ui`;
    - `src/components/ui/button.tsx` imports `cn` from `@/lib/utils` and compiles.

- [x] **4. Add React Router with home and not-found routes.**
  - Install `react-router` (v7; import from `react-router`, not `react-router-dom`).
  - `src/App.tsx` builds the router with `createBrowserRouter` and renders `<RouterProvider>`. Routes:
    - `/` renders `src/pages/HomePage.tsx`, the placeholder from steps 1 and 2.
    - `*` renders `src/pages/NotFoundPage.tsx`: `<h1>Página no encontrada</h1>`, one Spanish line, and a shadcn `Button` with `asChild` wrapping a router `Link` to `/` labelled `Volver al inicio`. Give it `min-h-11` so the touch target is at least 44 px.
  - `src/main.tsx` stays the entry point.
  - **Done when:** build and lint pass. In `npm run dev`, `/` shows the placeholder, `/cualquier-cosa` shows the not-found page, and its button navigates back to `/` without a full reload. `npm run build && npm run preview` serves the same deep link correctly.

- [x] **5. Add Vitest and the validated `VITE_API_URL` setting.**
  - Install `vitest` as a dev dependency (a version whose peer range includes the installed Vite 8). Add `"test": "vitest run"` to `package.json`. Vitest reads `vite.config.ts` and defaults to the `node` environment; add no separate config unless the run requires it.
  - `src/env.d.ts`: augment `ImportMetaEnv` with `readonly VITE_API_URL?: string`.
  - `src/config.ts` exports:
    - `parseApiUrl(value: string | undefined): string`, a pure function implementing the contract in Data / contracts;
    - `getApiUrl(): string`, which returns `parseApiUrl(import.meta.env.VITE_API_URL)`. It is lazy: nothing calls it at startup in this feature. Feature 1b's fetch wrapper is its first consumer.
  - `src/config.test.ts` covers the cases listed under Testing.
  - `.env.example` at the repo root contains `VITE_API_URL=http://localhost:8080`. `.gitignore` already keeps `.env.example` and ignores `.env` and `.env.*`.
  - **Done when:** `npm run test` passes with the new tests, `npm run build` and `npm run lint` pass, and temporarily renaming the test file makes `npm run test` fail with "no test files found". Restore the file afterwards.

- [x] **6. Update project docs.**
  - `AGENTS.md` Commands: add `Test: npm run test (Vitest)`, replace the "No test command is configured yet" paragraph with a statement that tests now gate logic-bearing steps, and add the env setup line (copy `.env.example` to `.env.local`).
  - `blueprint/context/coding-standards.md`:
    - Stack: add Tailwind v4, shadcn/ui, and React Router.
    - Styling: replace the TODO with Tailwind utilities plus shadcn/ui components; theme tokens come in Feature 2.
    - File Organization: `@/` alias, `src/pages/` for route components, `src/components/ui/` for shadcn components (generated; edit only deliberately), and `src/lib/`.
    - Testing: status is "Vitest installed, `npm run test` declared, gate on".
  - **Done when:** both files describe only commands and folders that now exist, and `npm run test`, `npm run build`, and `npm run lint` all pass.

## Files / areas

- Remove: `src/App.css`, `src/assets/hero.png`, `src/assets/react.svg`, `src/assets/vite.svg`, `public/icons.svg`
- Change: `index.html`, `src/App.tsx`, `src/index.css`, `vite.config.ts`, `tsconfig.json`, `tsconfig.app.json`, `package.json`, `package-lock.json`, `AGENTS.md`, `blueprint/context/coding-standards.md`
- Add: `components.json`, `src/lib/utils.ts`, `src/components/ui/button.tsx`, `src/pages/HomePage.tsx`, `src/pages/NotFoundPage.tsx`, `src/env.d.ts`, `src/config.ts`, `src/config.test.ts`, `.env.example`
- Unchanged: `src/main.tsx` (still mounts `App`), `public/favicon.svg` (placeholder icon), `api/openapi.yaml`

## Data / contracts

**`VITE_API_URL`**
- Build-time and public: Vite inlines it into the client bundle. Never put a secret in a `VITE_` variable.
- Local value: `http://localhost:8080`. Production value: Render's API address, set in Feature 1c.

**`parseApiUrl(value)`**
- Trims surrounding whitespace.
- Throws an `Error` whose message names `VITE_API_URL` when the value is:
  - `undefined`, empty, or whitespace-only;
  - not parseable by `new URL()`;
  - using a protocol other than `http:` or `https:`.
- Otherwise returns the trimmed URL with trailing `/` characters removed. Feature 1b appends paths such as `/v1/library`. Examples:
  - `https://api.example.com/` returns `https://api.example.com`
  - `http://localhost:8080/api//` returns `http://localhost:8080/api`
- No network access, no caching, and no other side effects.

**Routes:** only `/` and the `*` catch-all exist after this feature.

**UI copy:** Spanish (rioplatense) for all visible text. Developer-facing error messages stay in English.

## Testing

A test command is introduced in step 5, so the logic in `src/config.ts` ships with tests in the same step.

`src/config.test.ts` covers `parseApiUrl`:
- `http://localhost:8080` returns the same value.
- `https://api.example.com/` returns it without the trailing slash.
- A path with repeated trailing slashes is trimmed (`http://localhost:8080/api//` returns `http://localhost:8080/api`).
- Surrounding whitespace is trimmed.
- These throw, with a message containing `VITE_API_URL`:
  - `undefined`
  - `''`
  - `'   '`
  - `'not a url'`
  - `'ftp://example.com'`

`getApiUrl` stays a one-line pass-through and gets no test.

Not unit-tested, per the coding standards: the placeholder and not-found pages, routing, and styling. Verify them with the dev server, preview, and build output in each step's Done when. No Browser tests command exists, so no browser automation is added.

Final gate: `npm run test`, `npm run build`, and `npm run lint` all pass.

## Notes for the AI

- **Peer conflicts:** if npm reports a peer-dependency conflict, for example a package whose range doesn't include Vite 8, React 19, or TypeScript 7, stop and report it. Do not use `--force` or `--legacy-peer-deps`.
- **TypeScript 7:** `verbatimModuleSyntax` and `erasableSyntaxOnly` are on. Generated shadcn code must compile under them. Use `import type` for type-only imports.
- **shadcn defaults:** accept the CLI defaults for style and base color. Feature 2 replaces the visual tokens, so do not hand-tune colors now.
- **Fast refresh:** oxlint warns when a component file also exports non-components (`react/only-export-components`). Keep the router constant unexported inside `App.tsx`. `src/config.ts` exports no components.
- **Icon:** the favicon stays the template SVG as a placeholder, per the plan ("icon can be dummy for now").
- **Port:** do not change the dev server port. 5173 is Vite's default and is already in `AGENTS.md`.

### Implementation record

Differences from the plan above, found while building:

- **React Router 8.5.3**, not v7. npm installed the current major. It exports the same `createBrowserRouter`, `RouterProvider`, and `Link` from `react-router` and its React 19 peer range is satisfied.
- **shadcn init flags:** `-t vite -b radix -p nova`. `-d` would have assumed the Next.js template. Nova is the CLI's first (default) preset. Radix is the base because the spec uses `asChild`. The preset also added the Geist variable font. Feature 2 replaces the theme and fonts.
- **`cn` package:** the generated `button.tsx` imports `cn` from the `cn` package (shadcn's own, `shadcn-ui/cn`, a drop-in for clsx + tailwind-merge), not from `@/lib/utils`. `src/lib/utils.ts` re-exports it for the `components.json` alias. The `@/` alias is exercised by `App.tsx` and `NotFoundPage.tsx`.
- **Lint warning:** `src/components/ui/button.tsx` exports `buttonVariants`, so oxlint reports one `only-export-components` warning. It is generated code kept as generated, and lint exits 0.
- **Not observed:** step 4's dev-server and preview checks (routes, button navigation) were not run, because no server was started. They are covered by Try it now.


<!-- blueprint:completion {"schemaVersion":2,"specBytes":12321,"specSha256":"0463631069206ecc4271d168d171e0918007abe57f7d371534b796f6216dfa1d","branch":"refs/heads/feature/project-setup","head":"bf9709797fb589511e8c0fa65bf63dd2817a940b","baseRef":"refs/heads/master","baseCommit":"bf9709797fb589511e8c0fa65bf63dd2817a940b","sourceTree":"42f0759cdaeef0aed6f29bf6a88dcc3ac365d952","landing":"local-merge","absentOptional":[]} -->

## Try it now

Run or do:

```
cp .env.example .env.local
npm run dev
```

Open http://localhost:5173/cualquier-cosa, then tap **Volver al inicio**.

Expected:

The first page shows the heading "Página no encontrada", the line "La dirección que abriste no existe en la app." and a dark button labelled "Volver al inicio". Tapping it changes the address to `/` without reloading the page and shows "Mate Literario" with "La app del club, en construcción." centered on screen.

This proves:

Routing, the not-found fallback, Tailwind styling, and the shadcn Button linked through React Router all work in the running app.
