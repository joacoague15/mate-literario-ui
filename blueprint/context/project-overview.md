# Mate Literario - Project Overview

<!-- blueprint:source-hash 8f0b6c87230d8c558ad2da8f8abca526d0a811e56b0a6691b4285c5adfea34b5 -->

> "Mate Literario": a phone-first installable web app (PWA) for a friends' book club. Members see what the club is reading, propose books, review them, and earn XP. It is a UI for the Mate Literario Go API.

## Problem

The backend records the club's books, proposals, votes, ratings, reviews, attendance, and XP, but nobody can use it without sending HTTP requests by hand. This app puts it on every member's phone: what we read, what's proposed, and proposing, voting, reviewing, and downloading the book in one or two taps. Visible XP and levels make showing up and proposing books feel rewarded. Admins run the club from the same app.

Scope: a UI for the API. Gaps the UI runs into become server features in the server repository; the changed `openapi.yaml` is then copied into `api/`.

## Users

- **Members** - the friends in the club, mostly on phones (iPhone and Android), sometimes on a laptop.
- **Admins** - members with `is_admin`. Same app and screens; admin controls appear only for them.
- **Anonymous** - can only sign up and log in. Everything else requires a session.
- **Not for** - other clubs, the general public.

Device reality:

- **iPhone** - installs from Safari via Share -> Add to Home Screen. There is no install prompt, so the app shows a one-time hint.
- **Android** - Chrome offers an install prompt; the app may show its own Install button.
- **Desktop** - a normal website, installable from Chrome or Edge.
- **App stores** - out of v1 (would need a native wrapper).

## Features

Build plan order (from `build-plan.md`):

1. **Foundation** - a deployed, empty app that can talk to the API.
   - 1a. **Project setup** - Vite + React + TS, Tailwind, shadcn/ui, React Router, Vitest, `VITE_API_URL`.
   - 1b. **API client** - openapi-typescript types, a `fetch` wrapper (token + single error type), TanStack Query.
   - 1c. **Deploy** - Render static site with the SPA rewrite, UI address in the API's CORS setting, live check.
2. **Look and feel** - colors, type, and spacing from the reference images as the Tailwind and shadcn theme.
3. **Accounts** - sign up, log in, log out, stay logged in, back to log in on `401`. Reference: `auth_page.png`.
4. **App shell** - bottom tab bar (Inicio, Propuestas, Perfil), safe areas, shared loading/empty/error states with friendly messages per error code.
5. **Library of proposals** - the open proposals as a pile of book spines (votes hidden for now), loading more as you scroll. Reference: `proposal_screen.png`.
6. **Propose a book** - "Proponer" button and the empty pile's action open a form: book name and author (required), cover URL (admins only); an existing open proposal counts as my vote.
7. **Proposal page** - tapping a spine opens it: cover, book, author, reading date, rating (5 stars, half steps) with the average, "Dejar review", and every member's review with stars. Reference: `single_proposal_screen.png`.
8. **Leave a review** - "Dejar review" opens a screen to set my rating (half star = 1 point) and write my review; an existing review opens filled in and saves as an edit.
9. **Home** - the Inicio tab: my level card above the club's reading pile. References: `level_progrss_component_level_1.png`, `level_progrss_component_level_2.png`, `proposal_screen.png`.
   - 9a. **Level card** - "Nivel N" and a bar with the XP I earned in my current level, out of 15, as "x / y puntos", the mate icon, and a background color per level.
   - 9b. **Reading pile** - currently reading and already read books as the proposals' spine pile: reading now first, then by end date (`ends_on`, shown as "Fecha de lectura"), newest first, undated last.
10. **Profile** - the Perfil tab: the Home level card at the top and a half-width "Reviews escritas" tile below it with my `books_rated`, always two digits. Reference: `review_count.png`.
11. **Attendance** - admins get an icon button to the right of each spine on Home's reading pile; it opens a bottom sheet with a reusable list of every active member, each with a checkbox to confirm or un-confirm attendance to that book, saved on tap, fast taps settled per member (last tap wins).
12. **Pile animation** - on Home and Propuestas, books on the first screen slide in on load from a random side, top to bottom; each book further down waits 0.2 s after it appears, then slides in on its own; values in one constants file; still with "Reduce motion". Reference: `prototypes/pile-animation.html`.
13. **Installable app (PWA)** - installs from the browser, no store listing; new UI follows the existing look.
   - 13a. **Install** - vite-plugin-pwa manifest: name, theme color, standalone, placeholder icons.
   - 13b. **Offline shell** - opens without network, last loaded data where it has it, an "offline" notice.
   - 13c. **Update prompt** - a new version is picked up on the next open, "update available - reload".
   - 13d. **iPhone install hint** - "Add to Home Screen" explanation, once, on iPhone Safari when not installed.

v1 scope from `project-plan.md` that is not in the build plan yet (add items as designs land):

- **Vote and unvote** from the proposed pile with one tap, optimistic update and rollback.
- **Book page** (not designed) - files with sizes and download, delete my review, its reading dates.
- **Other members' profiles** - opened by tapping a name (proposer, commenter, attendee).
- **Admin** - start a reading (from a proposal or a catalog book, optional dates), finish it, set/remove cover, upload epub/pdf/mobi (up to 50 MB, replaces same format), manage members (list, grant/revoke admin, remove with confirmation).

Not in v1: push notifications and reminders, RSVP, offline actions with sync, in-app reader, automatic book metadata, dark mode, app store listing.

## Feature contracts (6-12)

**Propose a book (6)**

- Opens from "Proponer" on the pile and the empty pile's "Proponer un libro", in a bottom sheet.
- Fields: book name and author, both required (1-200 chars each). Cover URL: optional, admins only (`https`, 1-2000 chars). No pitch in v1.
- Flow: `createBook` (`201` new / `200` existing; retry-safe) -> `setBookCover` when an admin gave a URL (retry-safe) -> `createProposal` (`201` new, earns 2 XP; `200` = already had an open proposal, counted as my vote; the UI says so instead of an error).
- `422` messages show next to the form.

**Proposal page (7)**

- Opened by tapping a spine (`/proposals/:id`); a back arrow returns to the pile.
- Data: `getProposal`, `getBook`, `getBookRating` (includes `reviews`).
- Large cover with a placeholder when missing or broken; rows: book, author, reading date ("—" until read), rating (average as 5 stars in half steps plus the number out of 5).
- "Dejar review" opens the review screen. Reviews: one per member, not paginated: name, stars (none when `score` is null), text, "edited" marker when `edited_at` is set.

**Leave a review (8)**

- Its own screen. Rating: 5 stars, a half star = 1 point (API score 1-10); required (`rateBook`, retry-safe).
- Review text: optional; one live comment per member per book (`createComment`; a second is `409 already_commented`). An existing review opens filled in and saves through `updateComment`.

**Home (9)**

- No current-book card or download on Home.
- **Level card (9a)** - top of the screen, from `getProfile` for my user id. Current design (fix "Redesign the level card", references `level_progrss_component_level_1.png` and `_level_2.png`): "Nivel N", "x / y puntos", a dark bar on a white track, the mate icon on the right, and a background color per level from one ordered list (`LEVEL_COLOR_CLASSES`). The label counts XP within the current level: `total_xp` − 15 × (`level` − 1), out of 15.
- **Reading pile (9b)** - the same spine pile as Propuestas. Data: every page of `listLibrary` for `currently_reading` and `already_read`, merged in the UI; no infinite scroll (tens of books).
- Order: `currently_reading` first, then `proposal.ends_on` newest first; no end date goes last. Tapping a spine opens `/proposals/:id`.
- Empty state: the club hasn't read anything yet; point to the Propuestas tab.

**Profile (10)**

- `/profile`, my own profile only: the Home level card, a "Reviews escritas" tile, then "Cerrar sesión" (the only way to log out). No display name.
- Tile: `books_rated` from `getProfile`, at least two digits ("06", "00"), half width, aligned left. Reference: `review_count.png`. The number counts ratings, with or without text.

**Attendance (11)**

- Admins only (`is_admin`): an icon button to the right of each spine on Home's reading pile (every book there is `currently_reading` or `already_read`). Regular members see the pile unchanged. Design references: `prototypes/home-admin.html`, `prototypes/attendance-sheet.html`.
- The button opens a bottom sheet titled with the book, listing every active member by name with a checkbox on the right. Data: `listMembers` (admins only, every page, ordered by id) and `listAttendances` for the proposal (not paginated; a member is checked when an attendance has their `user_id`).
- The member list is its own component so member management can reuse it.
- A tap saves right away: checked -> `confirmAttendance` (`PUT`, idempotent: confirming twice keeps one attendance and one 10 XP award); unchecked -> `unconfirmAttendance` (`DELETE`, idempotent, reverses the award).
- Fast taps are expected: the checkbox flips at once; each member has at most one request in flight and the last tap wins; members save in parallel; a failure puts only that member back, with a message.
- Errors: `403 forbidden` (no longer admin), `404 not_found` (removed member, on confirm), `409 proposal_not_picked` (proposal not being read). `401` ends the session as everywhere.

**Pile animation (12)**

- Both spine piles: Home's reading pile and Propuestas (including pages loaded while scrolling).
- First screen: the books visible on load slide in by themselves, top to bottom, each from a random side (left or right) at its own speed, slightly staggered.
- Further down: once a book appears on screen it waits 0.2 s, then slides in on its own timer (time-based, not tied to the scroll position; works on every browser).
- Each book's side and speed are fixed by its proposal id, like its color and width, so nothing reshuffles on refetch or when more pages load.
- One constants file is the source of truth for sides, distance, delays, durations, stagger, starting opacity, and easing (the prototype's `PILE_MOTION` values).
- With "Reduce motion" on, books appear in place with no animation. Tapping a spine keeps working.

> TODO: the plans don't say whether a book slides in once or again every time it re-enters the screen (the prototype offers both); settle it in the feature spec.

## Data model

The UI persists almost nothing; the API and its database are the source of truth. Shapes come from `api/openapi.yaml`, generated as TypeScript types by openapi-typescript. All ids are strings, timestamps are UTC `date-time`, `date` fields are `YYYY-MM-DD`.

> Locked: these API shapes are the contract every feature depends on. Never hand-write duplicates; import the generated types.

### On the device

- **Session** (`localStorage`) - `token` (never expires) and current member (`id`, `display_name`, `is_admin`). Cleared on log out or any `401`.
- **Install hint seen** (`localStorage`, boolean).
- **Query cache** (memory, TanStack Query) - refetches when stale or when the app returns to the foreground.
- **App shell** (service worker cache) - built HTML, JS, CSS, fonts, icons. **No API responses**, so a logged-out device keeps no club data.
- **Never stored** - passwords after the login request, and download links (expire after 60 s, work for anyone; request at tap time and use immediately).

### API resources

**User** - `id`, `email`, `display_name`, `is_admin`, `created_at`. `Session` = `{ token, user }`. `MemberPage { users[], next_cursor }` (active members only).

**Profile** - `user_id`, `display_name`, `books_attended` (>= 0), `books_rated` (>= 0, never decreases), `total_xp` (>= 0), `level` (>= 1). Server rule: `level = 1 + floor(total_xp / 15)`; a proposal = 2 XP, a confirmed attendance = 10 XP.

**Book** - `id`, `title`, `author` (plain text, 1-200), `cover_url` (https URI or null; image source only, handle failed loads), `created_by`, `created_at`.

**Proposal** - `id`, `book_id`, `proposed_by`, `proposed_by_display_name`, `status` (`reading_proposal` | `currently_reading` | `already_read`), `pitch` (or null), `created_at`, `vote_count` (>= 0), `voted` (for the caller), `picked_by`, `picked_at`, `starts_on`, `ends_on` (all null while `reading_proposal`; the dates may stay null). A reading is its picked proposal.

**LibraryEntry** - `{ book, proposal }`. `listLibrary` returns `LibraryPage { entries[], next_cursor }`, filtered by status, newest proposal first.

**Attendance** - `id`, `proposal_id`, `user_id`, `user_display_name`, `confirmed_by`, `confirmed_at`. At most one per member per proposal; only for picked proposals. `AttendanceList { attendances[] }`, ordered by `user_id`.

**Comment** - `id`, `book_id`, `user_id`, `author_display_name`, `body` (1-5000), `created_at`, `edited_at` (or null). At most one live comment per member per book.

**RatingSummary** - `book_id`, `average` (1-10, one decimal, or null), `count`, `your_score` (1-10 or null), `reviews[]`. Set with `{ score: 1..10 }`.

**RatingReview** - `user_id`, `display_name`, `score` (or null if only commented), `comment` (`ReviewComment` or null). One per active member who rated or commented; by user id; not paginated.

**ReviewComment** - `id` (for `PUT`/`DELETE /v1/comments/{id}`), `body`, `created_at`, `edited_at` (or null).

**BookFile** - `id`, `book_id`, `format` (`epub` | `pdf` | `mobi`), `size_bytes` (1 to 52428800), `uploaded_by`, `created_at`. **DownloadLink** - `url`, `expires_at`.

**Error** - `{ error: { code, message } }`. The UI maps `code` to a friendly Spanish message (including `already_commented`, `book_not_read`, `proposal_not_picked`) and shows `422` messages next to the form. The request id stays available for bug reports.

Relationships: Book 1-n Proposal (one open at a time); Proposal 1-n Attendance (one per User, once picked); Book 1-n rating and 1-n Comment (one each per User); Book 1-n BookFile (one per format).

Pagination: cursor based (`limit` 1-100, default 50; `cursor`; `next_cursor` null at the end) for library, members, and comments. Reviews and attendances come unpaginated.

### Calculated in the UI

- Stars from a 1-10 score: score / 2 in half steps. Average shown out of 5.
- Level progress: `total_xp` toward 15 × `level`; card color by level from `LEVEL_COLOR_CLASSES` (cycles).
- Home reading pile order: reading now first, then `ends_on` newest first, undated last.
- Local dates and times in the device time zone, via `Intl`.

## Tech stack

- **Vite + React + TypeScript** - static SPA built to `dist/`.
- **vite-plugin-pwa** - manifest and service worker.
- **TanStack Query** - fetching, caching, optimistic updates.
- **React Router** - client routing.
- **Tailwind CSS + shadcn/ui + lucide icons** - mobile-first UI.
- **openapi-typescript** - `api/openapi.yaml` -> `src/api/schema.d.ts` via `npm run api:types`. Both committed together; the generated file is never hand-edited.
- **fetch wrapper** - adds `Authorization: Bearer <token>`, no cookies or credentials mode, one error type.
- **Forms** - plain controlled inputs; the server validates.
- **Dates** - browser `Intl`; no date library.
- **Tests** - Vitest (+ React Testing Library when needed) for logic.
- **npm**; its own GitHub repository, separate from the server.

## Monetization

None. A free app for a friends' club: no ads, payments, or analytics.

## UI/UX

Feel: warm and relaxed, a book club over mate, not a productivity tool. Covers carry the visual weight and text stays short. Small rewards: the XP bar, feedback when a vote lands. Style comes from `blueprint/reference/design/` (`auth_page.png`, `proposal_screen.png`, `single_proposal_screen.png`, `level_progrss_component_level_1.png`, `level_progrss_component_level_2.png`, `review_count.png`) and the mockups in `prototypes/`; neither ships with the app.

Language: **Spanish (rioplatense)** for all UI copy.

Screens:

- **Log in / Sign up** - the only public screens.
- **Home** - my level card and the club's reading pile; for admins, the attendance sheet (11).
- **Propuestas** - the proposed pile of spines (title only for now); "Proponer".
- **Proposal page** (`/proposals/:id`) - cover, book details, rating, reviews, "Dejar review".
- **Leave a review** - star rating and review text.
- **Book page** - files, delete my review, reading context (not designed).
- **Profile** (`/profile`) - mine: level card, "Reviews escritas" tile, "Cerrar sesión"; other members' later; entry point to Members.
- **Members** (admin only) - the one admin-only screen.

Layout and behavior:

- Phone first; centered with a max width on wide screens.
- Bottom tab bar: Inicio, Propuestas, Perfil; more tabs not decided.
- Admin controls sit on the screen they affect ("Start reading" on a proposal; attendance from Home's pile).
- Short forms and pickers in bottom sheets; leaving a review is its own screen.
- Optimistic updates that roll back with a message on refusal (votes, attendance).
- Spine piles animate in: books slide in from the sides (12).
- Content-shaped skeletons, not spinners. Empty states that say what to do next.
- Confirmation for destructive actions (remove member, delete comment, revoke admin).
- Platform: iPhone safe areas in standalone mode, touch targets >= 44 px, no hover-only actions. Test file download on a real iPhone in installed mode.
- Accessibility: readable contrast, labeled inputs and icon buttons, visible focus, respects system text size.

## Deployment

- **Host** - Render static site (free tier, HTTPS), next to the API.
- **Trigger** - push to `main`; Render builds and publishes `dist/`.
- **SPA rewrite** - `/*` -> `/index.html`.
- **Env** - `VITE_API_URL` at build time (Render API address in production, `http://localhost:8080` locally).
- **Server CORS** - the UI address must be in the API's `CORS_ALLOWED_ORIGINS` (with `http://localhost:5173` for dev); set in the server repository.
- **Environments** - local (Vite dev server against the local Docker API) and production; no staging.
- **API health** - the API exposes `/healthz` and `/readyz`; the UI has no health path.
- **Addresses** - UI https://mate-literario-ui.onrender.com; API https://mate-literario-server.onrender.com.

## Open questions

> Known and deferred. Resolve them in the plans, then re-run /overview.

- **Undesigned screens** - Book page, other members' profiles, and Admin wait for designs before entering the build plan.
- **Voting on the pile** - tapping a spine opens the proposal page and spines show no votes, so one-tap voting needs its own control when voting is planned.
- **Icon** - placeholder until designed.
