# Coding Standards

> Tuned by `/onboard` for a fresh Vite + React + TypeScript app. Sections marked
> TODO have no established convention yet; settle them when the first feature
> needs them rather than in advance.

## Stack

- Vite 8 single-page app, React 19, TypeScript 7, client-side rendering only
- Package manager: npm (`package-lock.json`). Do not mix in other managers.
- Lint with oxlint (`.oxlintrc.json`, react/typescript/oxc plugins)
- Commands live in the Commands section of `AGENTS.md`

## TypeScript

- Keep strict type checking on; the build fails on type errors (`tsc -b`)
- No `any` types - use proper typing or `unknown`
- Define types for props, API responses, and data models
- Use type inference where obvious, explicit types where helpful
- `verbatimModuleSyntax` is on: use `import type` for type-only imports
- `erasableSyntaxOnly` is on: no `enum`, `namespace`, or parameter properties;
  use union types or `as const` objects instead

## React

- Functional components only (no class components)
- Use hooks for state and side effects
- Keep components focused - one job per component
- Extract reusable logic into custom hooks
- Files that export components should export only components (oxlint
  `only-export-components`, needed for fast refresh)

## File Organization

- Entry: `src/main.tsx` mounts `src/App.tsx`
- Static assets imported by code: `src/assets/`; files served as-is: `public/`

> TODO: no component, routing, or data-layer structure exists yet. Suggested
> starting point when needed: `src/components/[feature]/ComponentName.tsx`,
> `src/hooks/`, `src/lib/`, `src/types/`.

## Naming

- Components: PascalCase (`ItemCard.tsx`)
- Files: Match component name or kebab-case
- Functions: camelCase
- Constants: SCREAMING_SNAKE_CASE
- Types/Interfaces: PascalCase (no prefix)

## Styling

- Plain CSS files imported from components (`index.css` global, `App.css`)
- No inline styles except for truly dynamic values

> TODO: no CSS framework or design system is chosen. Decide in
> `project-plan.md` (UI/UX, Tech) before adding one.

## Data and API Boundaries

> TODO: no backend, API client, routing, or persistence exists yet. The
> `-ui` name suggests a separate backend; record it in `project-plan.md`.

- Treat every server response as untrusted input at the boundary: check its
  shape before use
- Never put secrets in client code; only `VITE_`-prefixed env vars reach the
  browser bundle and they are public

## Error Handling

- Handle loading, empty, and error states for any async UI
- Show user-friendly error messages; don't swallow errors silently

## Testing

The blueprint installs no test runner; testing is opt-in at the project level,
because the overlay can't know your stack. Adding unit testing is an explicit
setup task the AI can do through the normal workflow, either as a build-plan item
or with `/tests`. The setup should choose the stack-native runner, wire the
scripts or commands, add a small example test, and update the Commands section
of `AGENTS.md`.

When `AGENTS.md` declares a `Verify` command, treat it as the umbrella automated
gate. It combines only the checks this project actually has, in this order when
available: typecheck, tests, then build. The command does not enable an absent
test runner or replace focused evidence. It gives local work and optional CI one
exact command to run. `/ci` owns Verify and CI setup. `/tests` adds the real test
command to Verify when it already exists, but never creates CI only because
testing was configured.

**The opt-in switch is one signal: a `test` command in the Commands section of
`AGENTS.md`.** Declare one and **tests become a gate for logic-bearing steps**,
not an optional extra; leave it out and the loop verifies logic with the evidence
it already uses (run it, a screenshot, the build). Adding the runner is itself a
deliberate step, never a silent mid-step install. This is the single definition
of the switch; the skills and `ai-interaction.md` only point back here.

- **What to test (the scope rule):** pure logic where a wrong answer is possible -
  parsers, formatters, validators, id/slug builders, data mappers. These have
  assertable inputs and outputs and real edge cases (empty, missing, malformed).
- **What not to test:** UI components and integration-level surfaces (render or
  export routes, anything driving a real browser or external service). Verify those
  with a screenshot and the build, not brittle unit tests.
- **The gate (when a runner is configured):** a build step that adds in-scope logic
  must ship a passing test in the same reviewable diff. The project's test command
  must be green before the step is approved, before any checkpoint commit, and
  before `/complete` merges. UI and integration-only steps are exempt and ride on
  screenshot plus build evidence.
- **When it's named:** the `/feature` spec's Testing section predicts the coverage,
  `/implement` writes the test with the step, and if a step surfaces logic the spec
  didn't foresee, add a focused test then.
- An empty suite should fail, not pass, so "no tests ran" never looks like "passed".
- Test files live next to source files (for example `feature.test.ts`).
- Run them via the project's test command (see Commands in `AGENTS.md`), not a
  hardcoded tool name.

Stack binding: this Vite + TypeScript app would use Vitest (shares the Vite
config), `vi.mock()` for external dependencies, and `vi.useFakeTimers()` for
time-dependent logic. Status: no runner is installed and no `test` command is
declared, so the test gate is currently off.

## Browser Verification

For UI and integration behavior, prefer real browser evidence over reading the
code and assuming it works.

- Browser automation is separately opt-in through `/tests browser`. That setup
  reuses a compatible runner or prefers Playwright for supported projects, then
  documents the exact command as `Browser tests` in `AGENTS.md`.
- When `Browser tests` is declared, add focused coverage for stable behavioral
  done-whens when it is proportionate, and run the documented command during
  `/check`. Do not assume it proves visual fidelity, real authenticated-profile
  behavior, browser chrome, or another claim the test does not observe.
- If no Browser tests command is declared, do not add a runner silently in the
  middle of an unrelated feature. Use the available dev server, browser
  screenshots, build output, API output, or manual evidence instead.
- Browser tests are not part of the default Verify command or CI unless the user
  separately chooses that slower gate.
- Browser evidence is especially important for flows that click, type, submit,
  navigate, download files, render complex layouts, or depend on client-side
  state.

## Code Quality

- No commented-out code unless specified
- No unused imports or variables
- Keep functions under 50 lines when possible

## Comments

Write code that explains itself; comment only what the code cannot say.
Over-commenting is a common AI tell, so resist it.

- Comment the **why**, not the **what**. Delete any comment that restates the code.
- No banner/header blocks, section dividers, or step-by-step narration of obvious
  code. A file does not need a comment announcing each region.
- A comment earns its place only when it captures something the code can't: a
  non-obvious decision, a gotcha or workaround, why a value is what it is, or a
  link to a spec or issue.
- Prefer self-documenting names and small functions over explanatory comments.
- Keep doc comments minimal: a one-line purpose on an exported type or function is
  plenty; don't write JSDoc that just repeats the signature.
- When in doubt, leave the comment out.

## Writing

- No em dashes (U+2014) in generated content: docs, comments, commit messages,
  READMEs, specs. They read as AI-generated.
- Use a hyphen for `term - description` separators; rephrase prose with commas,
  parentheses, or a colon. Avoid en dashes and the ellipsis character too.
