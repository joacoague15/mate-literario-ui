# Feature: Deploy

**From build-plan:** feature 1c
**Build attempt:** 1
**Branch:** feature/deploy
**Status:** verified

## Goal

Put the app online. After this feature:

- the GitHub repository's default branch builds automatically into a Render static site;
- deep links and refreshes work through an SPA rewrite;
- the UI's address is in the API's allowed CORS origins;
- the live site's home page shows `API conectada` against the live API.

This proves Foundation's promise: "a deployed, empty app that can talk to the API".

## In scope

- Rename the default branch to `main` (decided) and publish it to a new GitHub repository. The user runs these commands.
- A Render static site, configured in the Render dashboard:
  - build `npm ci && npm run build`, publish `dist`;
  - rewrite `/*` to `/index.html`;
  - environment variables `VITE_API_URL=https://mate-literario-server.onrender.com` and `NODE_VERSION=22`;
  - auto-deploy on every push to `main`.
- Add the UI's exact origin to the API's `CORS_ALLOWED_ORIGINS`. This is a change in the server repository, made by the user.
- Live checks against the deployed site: home, deep link, assets, CORS, and the in-browser status line.
- Docs: a Deployment section in `AGENTS.md` recording the live addresses and every Render setting.

## Out of scope

- Any change to app code, routes, or UI copy. The existing `/healthz` status line from Feature 1b is the live check.
- A `render.yaml` blueprint, GitHub Actions or other CI (`/ci` owns that), staging environments, custom domains, and preview deploys.
- PWA manifest, service worker, cache headers, and update prompts (the PWA feature).
- Any server-side change other than adding the UI origin to `CORS_ALLOWED_ORIGINS`.
- Editing `blueprint/project-plan.md`. Its "UI address: don't have it yet" line is user-owned; see Notes for the AI.

## Build loop

Config: `workflow.stepReview: "feature"`, `workflow.checkpointCommits: "disabled"`.

- `/implement` works through the steps in order.
- Steps marked **(user)** need actions only you can take: GitHub, the Render dashboard, and the server repository. `/implement` stops at each one with the exact instructions, then continues once you report it's done.
- `/implement` never pushes, deploys, or changes the server itself.
- One feature-level review happens after the last step.
- `/complete` creates the single feature commit. After the merge, pushing `main` triggers Render to redeploy, and that push needs its own approval.

## Build steps

- [x] **1. (user) Publish the default branch to GitHub.**
  - Before `/implement` creates `feature/deploy`, on a clean `master`:
    ```
    git branch -m master main
    ```
  - Create an empty GitHub repository, for example `mate-literario-ui`, with no README, license, or .gitignore. Private or public both work with Render. Then:
    ```
    git remote add origin <repository URL>
    git push -u origin main
    ```
  - `/implement` then creates `feature/deploy` from `main`.
  - **Done when:** `git ls-remote origin main` prints the same SHA as `git rev-parse main`, and `git branch --show-current` on the work branch is `feature/deploy`. `/implement` runs both commands (read-only).

- [x] **2. (user) Create the Render static site.**
  - In Render: New, then Static Site. Connect the GitHub repository and select branch `main`.
  - Settings:
    - Build Command: `npm ci && npm run build`
    - Publish Directory: `dist`
    - Environment variables:
      - `VITE_API_URL` = `https://mate-literario-server.onrender.com` (exactly this; no trailing slash or path).
      - `NODE_VERSION` = `22`. Vite 8 needs Node 22.12 or newer, and setting it in the dashboard avoids depending on Render's default.
    - Redirects/Rewrites: Source `/*`, Destination `/index.html`, Action **Rewrite** (not Redirect).
    - Auto-Deploy: on commit to `main` (Render's default).
  - Let the first deploy finish, then give `/implement` the site's address (`https://<name>.onrender.com`).
  - **Done when:** the Render deploy log ends in success (you report it), and the site address is known.

- [x] **3. Check the static site from the command line.**
  - `/implement` runs read-only `curl` requests against the site address:
    1. `GET /` returns `200`, and the HTML contains `<div id="root">` and `<title>Mate Literario</title>`.
    2. `GET /cualquier-cosa` returns `200` with that same `index.html`, which proves the rewrite.
    3. The JS asset referenced in that HTML (`/assets/index-*.js`) returns `200` with a JavaScript `content-type`, not the HTML, which proves the rewrite doesn't swallow real files.
  - If check 3 returns HTML, stop and report it. The rewrite rule is wrong; don't work around it in app code.
  - **Done when:** all three checks pass, with their status codes and content types recorded in the spec's implementation record.

- [x] **4. (user) Allow the UI's origin on the API.**
  - In the server's deployed configuration, set `CORS_ALLOWED_ORIGINS` to include the exact UI origin `https://<name>.onrender.com` (scheme plus host, no trailing slash, no path).
  - Keep `http://localhost:5173` in the list, comma-separated, for local development.
  - Redeploy or restart the API so the setting takes effect.
  - **Done when:** `/implement` runs `curl -s -D - -o /dev/null -H "Origin: https://<name>.onrender.com" https://mate-literario-server.onrender.com/healthz`, and the response is `200` with `Access-Control-Allow-Origin: https://<name>.onrender.com`. The API reference guarantees that header for listed origins.

- [x] **5. (user) Confirm the status line in a browser.**
  - Open `https://<name>.onrender.com` in a desktop browser and on a phone.
  - **Done when:** you report that the home page's small grey line changes from `Comprobando la conexión con la API` to `API conectada` on both. `/implement` records your report as user-observed evidence, not as something it saw.

- [x] **6. Document the deployment.**
  - Add a `## Deployment` section to `AGENTS.md`, after Commands:
    - site and API addresses;
    - host (Render static site) and deploy trigger (every push to `main` builds and publishes);
    - build command, publish directory, rewrite rule;
    - `VITE_API_URL` and `NODE_VERSION`, with the note that `VITE_` values are public and baked in at build time, so changing one needs a redeploy;
    - the CORS rule: the server's `CORS_ALLOWED_ORIGINS` must list the exact UI origin plus `http://localhost:5173`;
    - environments: local and production, no staging.
  - **Done when:** the section matches the settings actually used in steps 2 to 4, and `npm run test`, `npm run build`, and `npm run lint` pass.

## Files / areas

- Change: `AGENTS.md` (new Deployment section). This is the only repository file this feature changes.
- Outside this repository:
  - the local branch name (`master` to `main`) and the new GitHub remote;
  - the Render static site and its settings;
  - the server's `CORS_ALLOWED_ORIGINS`.
- Unchanged: all app code, `package.json`, `.env.example`, `api/openapi.yaml`.

## Data / contracts

- **`VITE_API_URL` (production):** `https://mate-literario-server.onrender.com`. Vite inlines it at build time and it's public, so it must not be a secret. The `parseApiUrl` contract from Feature 1a still applies: http or https only, trailing slashes trimmed.
- **CORS:** per the API reference, an origin in `CORS_ALLOWED_ORIGINS` gets `Access-Control-Allow-Origin` on every response, errors included, and can read `X-Request-Id`. The match is an exact string: `https://x.onrender.com` and `https://x.onrender.com/` are different origins. Requests send no cookies and use the bearer header, unchanged from Feature 1b.
- **Rewrite:** a rewrite serves `index.html` with status `200` and keeps the browser address, so React Router can render the route. A redirect would change the address and break deep links.
- **Deploy trigger:** a push to `main` on GitHub. Merging locally doesn't deploy anything until `main` is pushed.

## Testing

- No logic is added, so there are no new unit tests. `npm run test` must still pass (28 tests).
- Step 3's `curl` checks and step 4's CORS check are command-line evidence `/implement` runs and records.
- Step 5's browser check is user-observed evidence and is reported as such.
- There is no Browser tests command, and none is added.
- Final gate: `npm run test`, `npm run build`, and `npm run lint` all pass.

## Notes for the AI

- **No outward actions:** never run `git push`, `git remote add`, or any Render or server change yourself. Give the exact commands and wait. The only network calls `/implement` makes are the read-only `curl` GETs in steps 3 and 4, against addresses the user supplied.
- **Branch rename timing:** the rename happens on a clean default branch before `feature/deploy` exists. If `/implement` starts and `master` still exists with no `main`, stop at step 1 and give the user the commands. Don't rename it yourself.
- **After landing:** `/complete`'s merge goes into the local default branch. Pushing it after the merge redeploys the site with the docs-only change, so the push question in `/complete` matters now that a remote exists.
- **Live API:** confirmed during spec review. `GET https://mate-literario-server.onrender.com/healthz` returned `200 {"status":"ok"}` with an `x-request-id` header. It sits behind Cloudflare (`cf-cache-status: DYNAMIC`), and a free Render service may take a while to wake up on the first request, so allow up to a minute before treating a timeout as a failure. Never verify against a local API instead.
- **Plan follow-up:** once the site address exists, tell the user `project-plan.md` still says "UI address: don't have it yet". Updating it and rerunning `/overview` is their call.

## Decisions

- **Branch:** `main`. Rename `master` to `main` before the first push (step 1), matching the plan.
- **Live API:** `https://mate-literario-server.onrender.com`, already deployed and answering `/healthz`.

## Implementation record

- **Step 1:** `git rev-parse main` = `git ls-remote origin main` = `308b729a5a09e3241914fb124309e88f82fdc7b1` (remote `https://github.com/joacoague15/mate-literario-ui.git`). Work branch `feature/deploy` created from `main`.
- **Step 2:** site address `https://mate-literario-ui.onrender.com` (user-supplied). The site serves the build, but the rewrite isn't in effect (see step 3, check 2), so the step stays open.
- **Step 3, first run (2026-12-02):**
  1. `GET /`: `200`, `text/html; charset=utf-8`, contains `<div id="root">` and `<title>Mate Literario</title>`. Pass.
  2. `GET /cualquier-cosa`: `404`, `text/plain; charset=utf-8`, body `Not Found`. **Fail: no `/*` → `/index.html` rewrite.**
  3. `GET /assets/index-Y6Gr6EaJ.js`: `200`, `application/javascript`. Pass.
- **Step 4 pre-check:** `/healthz` with `Origin: https://mate-literario-ui.onrender.com` returned `200` with no `Access-Control-Allow-Origin` header. The origin isn't allowed yet (expected before step 4).
- **Step 2 (resolved):** the user added the rule `/*` → `/index.html` (Rewrite) in the Render dashboard. The site is live at `https://mate-literario-ui.onrender.com`.
- **Step 3, second run (2026-12-02):** all pass.
  1. `GET /`: `200`, `text/html; charset=utf-8`, contains `<div id="root">` and `<title>Mate Literario</title>`.
  2. `GET /cualquier-cosa`: `200`, `text/html; charset=utf-8`, byte-identical to `/`, with the address unchanged (a rewrite, not a redirect).
  3. `GET /assets/index-Y6Gr6EaJ.js`: `200`, `application/javascript`.
- **Step 4 pre-check, second run:** `/healthz` with `Origin: https://mate-literario-ui.onrender.com` returned `200`, still without `Access-Control-Allow-Origin`.
- **Step 4 (2026-12-02):** the user set the server's `CORS_ALLOWED_ORIGINS` to include `https://mate-literario-ui.onrender.com`. `/healthz` with that `Origin` returned `200` with `access-control-allow-origin: https://mate-literario-ui.onrender.com`, `access-control-expose-headers: X-Request-Id`, and an `x-request-id` header. Pass.
- **Step 5 (user-observed, partial, 2026-12-02):** on the phone (Safari), the status line showed `API conectada`. On desktop, the user reported the site was blocked by uBlock Origin, so desktop isn't confirmed yet and the step stays open.
- **Step 5 (user-observed, complete):** in a desktop incognito window (no extensions), the status line showed `API conectada`. Together with the phone result, step 5 passes. Known risk: the user's desktop uBlock Origin blocks the site in a normal window. The cause (which list or rule) wasn't identified. A custom domain is out of scope.
- **Step 6:** added a `## Deployment` section to `AGENTS.md`, after Commands, with the settings actually used in steps 2 to 4.
- **Final gate (2026-12-02):** `npm run test`: 3 files, 28 tests passed. `npm run build`: `tsc -b` plus `vite build` succeeded. `npm run lint`: exit 0, with one warning that predates this feature (`src/components/ui/button.tsx:66` `react(only-export-components)`) and no errors.


<!-- blueprint:completion {"schemaVersion":2,"specBytes":12989,"specSha256":"dff02292a5aabe55cf69d0dd6cae5b965db3af405b6f91308352e7b876b3c54d","branch":"refs/heads/feature/deploy","head":"308b729a5a09e3241914fb124309e88f82fdc7b1","baseRef":"refs/heads/main","baseCommit":"308b729a5a09e3241914fb124309e88f82fdc7b1","sourceTree":"30db4b87178a1dcd621edf8a272940a3b4b41fb4","landing":"local-merge","absentOptional":[]} -->

## Try it now

Run or do:

```
curl -s -o /dev/null -w "%{http_code} %{content_type}
" https://mate-literario-ui.onrender.com/cualquier-cosa
```

Expected:

```
200 text/html; charset=utf-8
```

This proves:

The live site's SPA rewrite works: an unknown deep link gets `index.html` with a `200`, not a `404`.
