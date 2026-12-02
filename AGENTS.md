# AGENTS.md

Instructions for AI coding agents working in this project. This is the cross-tool
entry point. Codex, Google Antigravity, and OpenCode read `AGENTS.md`. Other
compatible tools do too. Claude Code reads `CLAUDE.md`, which imports this file,
so there is a single source of truth.

Claude Code, Codex, and every other AI tool must not add AI attribution to
commits or pull requests, including AI `Co-Authored-By` trailers or generated-by
signatures. Preserve genuine human attribution. See
[Commit and PR attribution](blueprint/context/ai-interaction.md#commit-and-pr-attribution)
for optional tool settings.

## What this is

A description of your project and the problem it solves.

This project is built with the **AI Blueprint**, a workflow layer, not an
app skeleton. To start a new project, scaffold the app first in an empty folder
(create-next-app, Vite, etc.), then overlay these files on top. Never run a
framework scaffolder inside a directory that already holds the blueprint files
(`AGENTS.md`, `CLAUDE.md`, `.agents/`, `.claude/`, `blueprint/`); it fails
because the directory isn't empty.

The workflow is defined by the local skills and context files below.

## Proportional engineering

Build for established requirements, not hypothetical scale, threats, or future
flexibility. Reuse existing code, the standard library, native platform features,
and installed dependencies before adding machinery.

- Unknown scale or extensibility defaults to the smaller reversible design. Do
  not infer enterprise, multi-tenant, hostile-user, or compliance requirements.
- Derive trust and data-integrity boundaries from actual reachability: untrusted
  input, auth/session/ownership, shared persisted data, destructive operations,
  payments, secrets, and sensitive data.
- Ask only when an unknown materially changes behavior, architecture, persisted
  data, interoperability, a real security boundary, or cost. Otherwise choose the
  simplest repository-native implementation.
- Add an abstraction, dependency, service, configuration surface, compatibility
  layer, or security mechanism only for a current requirement.
- Simplicity never removes real trust-boundary validation, data-loss prevention,
  accessibility, explicit security requirements, configured tests, or project rules.
- Stack-specific template standards apply only when the project uses that stack.

## Read these when relevant

- `blueprint/config.json` - deterministic project workflow settings
- `blueprint/workflow.md` - workflow reference for configuration, skills, dashboard activity, and checks
- `blueprint/context/project-overview.md` - the project's source of truth
- `blueprint/context/coding-standards.md` - read before changing code
- `blueprint/context/ai-interaction.md` - read when running the Blueprint workflow
- `blueprint/context/current-feature.md` - the one feature or fix being built in this checkout

Reuse relevant context already loaded in the session. Claude Code imports only
this file; its Blueprint skills load the other files on demand.

## Workflow

Build one feature or fix at a time, behind review gates. The feature
loop is `/feature` -> `/implement` -> `/check` -> `/audit current` ->
`/complete`; approve the Feature spec before Implement. Each command is a local
skill at `.agents/skills/<skill>/SKILL.md` or `.claude/skills/<skill>/SKILL.md`
that carries its own instructions. Claude Code and Google Antigravity use slash
commands such as `/feature`, Codex uses `$feature`, and other tools can follow
the matching `SKILL.md` when asked.

Skills: `adopt`, `audit`, `blueprint-doctor`, `blueprint-status`, `brief`,
`check`, `ci`, `complete`, `debug`, `discovery`, `explore`, `feature`, `fix`,
`implement`, `onboard`, `overview`, `prototype`, and `tests`, plus the
explicit-only `autopilot` and `continuous`.

- Keep one active work item per checkout. Parallel work needs its own clone or
  Git worktree and branch; never replace another worker's active spec.
- `blueprint/config.json` can make review or verification stricter and tune
  local workflow settings. It never grants permission to commit, merge, push,
  deploy, publish, send, delete data, waive a failing check, or accept a finding.
- Never create or edit `blueprint/.state/run.json` directly. Tracked skills
  record dashboard activity through the managed helper.

## Commands

Vite + React + TypeScript, using npm.

- Dev server: `npm run dev` (http://localhost:5173)
- Build: `npm run build` (runs `tsc -b` typecheck, then `vite build` to `dist/`)
- Preview built app: `npm run preview`
- Lint: `npm run lint` (oxlint)
- Test: `npm run test` (Vitest, single run)
- API types: `npm run api:types` (regenerates `src/api/schema.d.ts` from
  `api/openapi.yaml`; downloads a pinned openapi-typescript on first use). After
  copying a new `openapi.yaml` from the server into `api/`, regenerate and commit
  both files together. Never edit the generated file by hand.

Setup: copy `.env.example` to `.env.local` so `VITE_API_URL` points at the
local API (`http://localhost:8080`). The API must list `http://localhost:5173`
in its `CORS_ALLOWED_ORIGINS` for the browser to read its responses.

Tests gate logic-bearing steps: in-scope logic ships with a passing test, and
`npm run test` must be green before a step is approved or work is completed.

Browser testing is also opt-in. Run `/tests browser` or `$tests browser` to add
or normalize a browser harness and document its exact command as `Browser
tests`. Check and Continuous Mode can then reuse it without installing tooling
mid-feature.

## Deployment

- **Site:** https://mate-literario-ui.onrender.com (a Render static site).
- **API:** https://mate-literario-server.onrender.com.
- **Deploy trigger:** every push to `main` on GitHub
  (`joacoague15/mate-literario-ui`) builds and publishes the site. Merging
  locally deploys nothing until `main` is pushed.
- **Render settings** (set in the dashboard; the repository has no `render.yaml`):
  - Build Command: `npm ci && npm run build`
  - Publish Directory: `dist`
  - Redirects/Rewrites: Source `/*`, Destination `/index.html`, Action
    **Rewrite**, so deep links and refreshes reach React Router. A Redirect
    would change the address and break deep links.
  - Environment: `VITE_API_URL=https://mate-literario-server.onrender.com`
    (no trailing slash) and `NODE_VERSION=22`. Vite 8 needs Node 22.12+.
- `VITE_` values are public and baked into the bundle at build time. Never put
  a secret in one. Changing one in Render needs a redeploy to take effect.
- **CORS:** the server's `CORS_ALLOWED_ORIGINS` must list the exact UI origin
  `https://mate-literario-ui.onrender.com` (no trailing slash) plus
  `http://localhost:5173`, comma-separated.
- **Environments:** local (`npm run dev` against the API in `VITE_API_URL`) and
  production. There is no staging.
