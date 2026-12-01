# Mate Literario - Project Overview

<!-- blueprint:source-hash a9cfb9a411244364239a1c18c66d950d703cefee1f227c4c8845a19176ccba04 -->

> "Mate Literario": a phone-first installable web app (PWA) for a friends' book club. Members see what the club is reading, propose and vote on books, meet, and earn XP. It is a UI for the existing Mate Literario Go API.

## Problem

The backend already records the club's books, proposals, votes, meetings, attendance, and XP, but nobody can use it without sending HTTP requests by hand. This app puts it on every member's phone: what we read, what's proposed, when we meet, and voting, commenting, rating, and downloading the book in one or two taps. Visible XP and levels make showing up and proposing books feel rewarded. Admins run the club from the same app.

Scope: a UI for the existing API only. No new backend behavior is assumed. API gaps the UI runs into are handled after v1.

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
   - 1a. **Project setup** - Tailwind, shadcn/ui, React Router, Vitest, and `VITE_API_URL` on the existing Vite + React + TS app.
   - 1b. **API client** - openapi-typescript types, a `fetch` wrapper (token + single error type), and TanStack Query.
   - 1c. **Deploy** - Render static site with the SPA rewrite, UI address added to the API's CORS setting, and a check that the live UI reaches the live API.
2. **Look and feel** - colors, type, and spacing from the reference images as the Tailwind and shadcn theme.
3. **Accounts** - sign up, log in, log out, stay logged in, and return to log in on `401`. Reference: `auth_page.png`.
4. **App shell** - bottom tab bar, page layout with safe areas, and shared loading, empty, and error states with friendly messages per error code.
5. **Library of proposals** - horizontal scroll of proposals with covers, loading more as you scroll. Reference: `proposal_screen.png`. **Headline feature** of the current list.

v1 scope from `project-plan.md` that is not in the build plan yet. These screens are not designed yet; add them to `build-plan.md` as their designs land:

- **Home "Now reading"** - current book (cover, title, author, dates), next meeting, one-tap download with format choice, and an empty state that points to the proposed shelf.
- **Library shelves** - Reading now and Already read (layout not designed yet); vote/unvote on proposals with optimistic update.
- **Propose a book** - title, author, optional pitch; `createBook` (returns the existing book if already in the catalog) then `createProposal`. A duplicate open proposal counts as my vote, and the UI says so instead of showing an error.
- **Book page** - rating (average, count, my 1-10 score), comments (newest first, paged, edit/delete own, "edited" marker), files with sizes and download, plus proposal or reading context.
- **Meetings** - a reading's meetings (date, time, place) and who attended a past one.
- **Profile** - display name, level, total XP, meetings attended, progress to next level; other members' profiles by tapping a name.
- **Admin** - start a reading (from a proposal or a catalog book, optional dates), finish it, set/remove cover (`https` URL), upload epub/pdf/mobi (up to 50 MB, replaces same format), create/edit meetings, confirm/unconfirm attendance, and manage members (list, grant/revoke admin, remove with confirmation).
- **PWA** - installable manifest (name "Mate Literario", placeholder icon until one is designed), offline app shell showing last loaded data plus an "offline" notice, "update available - reload" prompt, one-time iPhone install hint.

Not in v1: push notifications and reminders, RSVP, offline actions with sync, in-app reader, automatic book metadata, dark mode, app store listing.

## Data model

The UI persists almost nothing; the API and its database are the source of truth. The shapes below come from the API contract (`api/openapi.yaml`, 39 operations) and are produced as TypeScript types by openapi-typescript. All ids are strings, timestamps are UTC ISO `date-time`, `date` fields are `YYYY-MM-DD`.

> Locked: these API shapes are the contract every feature depends on. Never hand-write duplicates; import the generated types.

### On the device

- **Session** (`localStorage`) - `token` (string, never expires) and current member (`id`, `display_name`, `is_admin`). Cleared on log out or any `401`.
- **Install hint seen** (`localStorage`, boolean flag).
- **Query cache** (memory, TanStack Query) - refetches when stale or when the app returns to the foreground.
- **App shell** (service worker cache) - built HTML, JS, CSS, fonts, icons. **No API responses** in the service worker cache, so a logged-out device keeps no club data.
- **Never stored** - passwords after the login request, and download links (they expire after 60 s and work for anyone who has them; request at tap time and use immediately).

### API resources

**User** - `id`, `email`, `display_name`, `is_admin` (bool), `created_at`. `Session` = `{ token, user: User }`. Members list = `MemberPage { users[], next_cursor }`.

**Profile** - `user_id`, `display_name`, `meetings_attended` (int >= 0), `total_xp` (int >= 0), `level` (int >= 1). Server rule: `level = 1 + floor(total_xp / 15)`; a proposal = 2 XP, a confirmed attendance = 10 XP.

**Book** - `id`, `title`, `author`, `cover_url` (https URI or null), `created_by` (user id), `created_at`.

**Proposal** - `id`, `book_id`, `proposed_by`, `proposed_by_display_name`, `status` (`reading_proposal` | `currently_reading` | `already_read`), `pitch` (string or null), `created_at`, `vote_count` (int >= 0), `voted` (bool, for the caller).

**Reading** - `id`, `proposal_id`, `book_id`, `status` (`currently_reading` | `already_read`), `starts_on` / `ends_on` (date or null), `created_by`, `created_at`.

**LibraryEntry** - `{ book: Book, proposal: Proposal, reading: Reading | null }`. `listLibrary` returns `LibraryPage { entries[], next_cursor }` and is filtered by shelf status.

**Meeting** - `id`, `reading_id`, `scheduled_at` (date-time), `location` (string or null), `created_by`, `created_at`. Belongs to a Reading.

**Attendance** - `id`, `meeting_id`, `user_id`, `user_display_name`, `confirmed_by`, `confirmed_at`. Belongs to a Meeting.

**Comment** - `id`, `book_id`, `user_id`, `author_display_name`, `body`, `created_at`, `edited_at` (date-time or null; non-null shows "edited"). Paged as `CommentPage { comments[], next_cursor }`.

**RatingSummary** - `book_id`, `average` (1-10 number or null), `count` (int), `your_score` (1-10 int or null). Set with `{ score: 1..10 }`.

**BookFile** - `id`, `book_id`, `format` (`epub` | `pdf` | `mobi`), `size_bytes` (1 to 52428800), `uploaded_by`, `created_at`. **DownloadLink** - `url`, `expires_at`.

**Error** - `{ error: { code, message } }`. The UI maps `code` to a friendly Spanish message and shows `422` messages next to the form. The request id stays available for bug reports.

Relationships: Book 1-n Proposal (one open at a time); Proposal 1-0..1 Reading; Reading 1-n Meeting; Meeting 1-n Attendance (one per User); Book 1-n Comment, 1-n rating, 1-n BookFile (one per format).

Pagination: cursor based (`limit` 1-100, default 50; `cursor`; `next_cursor` null at the end) for library, members, and comments.

### Calculated in the UI

- Progress to next level from `total_xp` and the 15-XP rule.
- Upcoming vs past meetings from `scheduled_at` and the device clock.
- Local dates and times in the device time zone, via `Intl`.

## Tech stack

- **Vite + React + TypeScript** - static SPA built to `dist/` (already scaffolded).
- **vite-plugin-pwa** - manifest and service worker.
- **TanStack Query** - fetching, caching, optimistic updates against the Go API.
- **React Router** - client routing.
- **Tailwind CSS + shadcn/ui + lucide icons** - mobile-first UI.
- **openapi-typescript** - `api/openapi.yaml` -> `src/api/schema.d.ts` via `npm run api:types`. Both committed; the generated file is never hand-edited; when the server API changes, recopy, regenerate, and commit together.
- **fetch wrapper** - adds `Authorization: Bearer <token>`, no cookies or credentials mode, turns the error shape into one error type.
- **Forms** - plain controlled inputs; the server validates.
- **Dates** - browser `Intl`; no date library.
- **Tests** - Vitest + React Testing Library for logic (API wrapper, level math, error mapping); browser harness later if wanted.
- **npm**; its own GitHub repository, separate from the server.

## Monetization

None. A free app for a friends' club: no ads, payments, or analytics.

## UI/UX

Feel: warm and relaxed, a book club over mate, not a productivity tool. Covers carry the visual weight and text stays short. Small rewards: the XP bar, feedback when a vote lands. Colors, type, and visual style come from `blueprint/reference/design/` (currently `auth_page.png`, `proposal_screen.png`); the images are references, not shipped assets.

Language: **Spanish (rioplatense)** for all UI copy.

Screens:

- **Log in / Sign up** - the only public screens.
- **Home** - now reading, next meeting, download.
- **Library** - Proposed as a horizontal scroll of covers (Feature 5); Reading now and Already read not designed yet.
- **Book page** - rating, comments, files, proposal or reading context, meetings.
- **Profile** - mine and other members'; entry point to Members.
- **Members** (admin only) - the one admin-only screen.

> TODO: route paths are not named in the plans; settle them in Feature 1a or 4.

Layout and behavior:

- Phone first; centered with a max width on wide screens.
- Bottom tab bar. Only the Proposals tab is decided; the other tabs and their count come later.
- Admin controls sit on the screen they affect ("Start reading" on a proposal, "Confirm attendance" on a meeting).
- Forms (propose, rate, comment, meeting) in bottom sheets or dialogs.
- Optimistic votes and ratings that roll back with a message on refusal.
- Content-shaped skeletons, not spinners.
- Empty states that say what to do next.
- Confirmation for destructive actions (remove member, delete comment, revoke admin).
- Platform: iPhone safe areas in standalone mode, touch targets >= 44 px, no hover-only actions. Test file download on a real iPhone in installed mode.
- Accessibility: readable contrast, labeled inputs and icon buttons, visible focus, respects system text size.

## Deployment

- **Host** - Render static site (free tier, HTTPS), next to the API.
- **Trigger** - push to `main`; Render runs `npm run build` and publishes `dist/`.
- **SPA rewrite** - `/*` -> `/index.html`.
- **Env** - `VITE_API_URL` at build time (Render API address in production, `http://localhost:8080` locally).
- **Server CORS** - the UI address must be added to the API's `CORS_ALLOWED_ORIGINS` (with `http://localhost:5173` for dev). This change is made in the server repository.
- **Environments** - local (Vite dev server against the local Docker API) and production; no staging.
- **API health** - the API exposes `/healthz` and `/readyz`; the UI itself has no health path.

> TODO: the Render site and its address are created during Feature 1c, then added to the API's CORS setting.

## Open questions

> Known and deferred. Resolve them in the plans, then re-run /overview.

- **Tab bar** - only the Proposals tab is decided; Feature 4 should build the bar so tabs can be added later.
- **Undesigned screens** - Home, Propose, Book page, Meetings, Profile, Admin, the other Library shelves, and PWA are v1 scope but wait for designs before entering the build plan.
- **Icon** - placeholder until designed.
- **Test command** - Feature 1a adds Vitest; `AGENTS.md` Commands must then declare `test` to turn on the test gate.
