# Project Plan - Mate Literario UI

> Draft for the UI project. It is meant to become `blueprint/project-plan.md`
> in the UI's own repository, then `/overview` generates its project overview.
> It was written from this server's `openapi.yaml` (39 operations), its project
> overview, and its feature history up to Feature 19 (book covers).

## 1. Problem - What problem are we solving?

Problem: the backend records the club’s books, proposals, votes, attendance, and XP, but nobody can use it without sending HTTP requests by hand
Main purpose: one app on every member’s phone that shows what we are reading, what’s proposed, and lets members vote, comment, rate, and download the book
Fun layer: make XP and levels visible, so showing up and proposing books feels rewarded
Admin purpose: run the club from the same app: pick the next book, confirm who read it, manage members
Scope: a UI for the existing API only. No new backend behavior is assumed; gaps the UI hits are listed under Features and become server features if wanted
Design constraint: phone first. Most use is a quick check on a phone, so the important things are one or two taps away

## 2. Users - Who is this for?

Members: the friends in the club, mostly on phones (iPhone and Android), sometimes on a laptop
Admins: members with `is_admin`. Same app, same screens; admin controls appear only for them
Not for: other clubs, the general public, or anyone not signed in (only sign up and log in are public)

Device reality

iPhone: installs from Safari with Share -> Add to Home Screen. There is no install prompt, so the app shows a short hint
Android: Chrome offers an install prompt; the app can show its own Install button
Desktop: works as a normal website, installable from Chrome or Edge
App stores: a PWA is not listed in the App Store or Play Store. "Downloading the app" means installing it from the browser. Store listing would need a native wrapper and is out of v1

## 3. Features - What does v1 need?

Every feature below maps to existing API operations (the `operationId` in parentheses).

Accounts

Sign up: email, password, display name (`signUp`)
Log in and log out (`logIn`, `logOut`)
Stay logged in: the token never expires, so a member logs in once per device
Session lost: any `401` clears the stored token and returns to log in
Current member: load who I am and whether I am an admin on start (`getCurrentMember`)

Home

Level card at the top: "Nivel N", "x / y puntos" with the XP I earned in my current level, out of 15, a dark bar on a white track, the mate icon on the right, and a background color per level from one ordered list (`getProfile` for my user id). References: level_progrss_component_level_1.png, level_progrss_component_level_2.png
Below it, the club's reading pile: currently reading and already read books as the same spine pile as the proposals. The book being read now comes first, then readings by start date, newest first; readings with no start date go last
The pile is put together in the UI: load every page of both shelves (`listLibrary` with `currently_reading` and `already_read`) and sort them, with no infinite scroll. The club has tens of books, not thousands; sorting on the server is a later option
Tapping a spine opens its proposal page
Empty state: when the club hasn't read anything yet, say so and point to the Propuestas tab

Library

Shelves: Proposed, Reading now, Already read (`listLibrary`). Proposals are shown as a pile of book spines; Reading now and Already read are shown together on Home as one pile (see Home)
Each spine on the proposed pile: the title only (vote count and my vote hidden for now); tapping it opens the proposal page
Vote and unvote from the list with one tap, updated instantly (`voteForProposal`, `removeVote`)
Long shelves load more as you scroll (cursor pagination)

Propose a book

Opened from a "Proponer" button on the proposed pile, and from the empty pile's "Proponer un libro" action
Form: book name and author, both required (the API needs both to find or add the book); cover URL, optional and shown only to admins (only admins can set a cover). No pitch in v1
Flow: add the book (`createBook`, which returns the existing book if it is already in the catalog), set its cover when an admin gave one (`setBookCover`), then propose it (`createProposal`)
Duplicate: if the book already has an open proposal, the API counts it as my vote; the UI says so instead of showing an error

Proposal page (reference: `single_proposal_screen.png`)

Opened by tapping a spine on the proposed pile; a back arrow returns to the pile
Cover, large, with a placeholder when it is missing or fails to load (`getProposal`, `getBook`)
Rows: book, author, reading date ("—" while the book has not been read), rating
Rating: the club’s average as 5 stars in half steps, plus the number out of 5 (the API’s 1 to 10 score divided by 2) (`getBookRating`)
"Dejar review" button: opens the review screen
Reviews: every member’s review with name, stars, text, and an "edited" marker; one per member, not paginated (`getBookRating` `reviews`)

Leave a review

Its own screen, opened from "Dejar review"
Rating: 5 stars, a half star is 1 point (the API’s score from 1 to 10); required (`rateBook`)
Review text: optional; a member has one review per book (`createComment`). If I already left one, the screen opens filled in and saves as an edit (`updateComment`)
Back on the proposal page, my new rating and review show up

Book page (not designed yet)

Files: available formats with sizes, and download (`listBookFiles`, `getBookFileDownloadLink`)
Delete my review (`deleteComment`)
Context for a reading: its start and end dates

Profile

My profile (Perfil tab): the same level card as Home at the top; below it a "Reviews escritas" tile with how many books I rated (`books_rated` from `getProfile`), always two digits ("06", "00"), half width and aligned left; "Cerrar sesión" stays at the bottom. Reference: review_count.png
Level math (from the server): `level = 1 + floor(total_xp / 15)`; a proposal is worth 2 XP, a confirmed attendance 10 XP
Other members’ profiles: opened by tapping a name (proposer, commenter, attendee)

Admins (shown only when `is_admin`)

Start a reading: pick an open proposal, or start a catalog book directly, with optional start and end dates (`startReading`)
Finish the reading: mark it as read, with an optional end date (`finishReading`)
Cover: paste an `https` image address, or remove it (`setBookCover`, `removeBookCover`)
Upload a file: epub, pdf, or mobi, up to 50 MB, replacing an existing one of the same format (`uploadBookFile`)
Attendance: on Home, a small icon button to the right of each spine of the reading pile (currently reading and already read) opens a bottom sheet titled with the book. It lists every active member by name (`listMembers`, every page) with a checkbox on the right, checked when they attended (`listAttendances` for the proposal). A tap saves right away: checked confirms (`confirmAttendance`), unchecked un-confirms (`unconfirmAttendance`). Fast taps are expected: the checkbox flips at once, each member has at most one request in flight and the last tap wins, members save in parallel, and a failure puts only that member back with a message. The member list is its own component so member management can reuse it
Members: list members, grant or revoke admin, remove a member, with a confirmation step for removal (`listMembers`, `grantAdmin`, `revokeAdmin`, `removeMember`)

PWA

Installable: manifest with name, icons, theme color, standalone display
App shell offline: the app opens without network and shows the last loaded data where it has it, plus a clear "offline" notice
Updates: a new version is picked up on the next open, with a small "update available - reload" prompt
Install hint: an iPhone-specific "Add to Home Screen" explanation, shown once

Not in v1

Push notifications and reminders
RSVP / "I’ll attend" (listed in the server’s future ideas; needs new API)
Doing things while offline (votes, comments) and syncing later
An in-app book reader
Automatic book data (cover, synopsis) from an external source
Dark mode (open question below)

## 4. Data - What are we storing?

The UI stores almost nothing. The API and its database are the source of truth.

On the device

Session token and the current member (id, name, admin flag): in `localStorage`, so the installed app stays logged in. Cleared on log out or on any `401`
Query cache: TanStack Query keeps fetched data in memory and refetches when stale or when the app comes back to the foreground
App shell: the built HTML, JS, CSS, fonts, and icons, cached by the service worker
One-time flags: "install hint seen", in `localStorage`

Never stored

Passwords, after the log in request
Download links: they expire after 60 seconds and work for anyone who has them, so they are requested at tap time and used immediately
API responses in the service worker cache: data stays in TanStack Query, so a logged-out device does not keep club data

Shown but owned elsewhere

Cover images: loaded straight from the address an admin pasted, used only as an image source. A broken or missing image shows a placeholder
Book files: downloaded straight from Supabase through the signed link, not through the API

Calculated in the UI

Progress to next level: the XP earned in the current level, out of 15: `total_xp` minus 15 × (level − 1) (for example 10 / 15 puntos at level 2 with 25 XP)
Local dates and times: API timestamps are UTC; shown in the device’s time zone

## 5. Tech - What stack are we using?

Build: Vite + React + TypeScript; a static SPA that builds to plain files
PWA: vite-plugin-pwa, which generates the manifest and service worker
Data: TanStack Query, for fetching, caching, and optimistic updates against the Go API
Routing: React Router
UI: Tailwind CSS + shadcn/ui, mobile first; lucide icons (shadcn’s default)
API types: generated from the server’s `openapi.yaml` with openapi-typescript, so request and response types match the API. A small `fetch` wrapper adds the token and turns the error shape into one error type
API contract: a copy of the server’s `openapi.yaml` at `api/openapi.yaml` (repo root, not `src/` or `public/`). `npm run api:types` turns it into `src/api/schema.d.ts`. Both are committed; the generated file is never edited by hand. When the server’s API changes, copy the file again, rerun the script, and commit both together
Forms: plain controlled inputs; the server is the validator and its `422` message is shown next to the form
Dates: the browser’s `Intl` APIs; no date library
Tests: Vitest + React Testing Library for logic (API wrapper, level math, error mapping); a browser test harness later if wanted
Package manager: npm
Repository: its own GitHub repository, separate from the server

Hosting

Where: Render static site, next to the API (free tier, HTTPS included)
Trigger: push to `main`, Render builds (`npm run build`) and publishes `dist/`
SPA routing: a Render rewrite from `/*` to `/index.html`, so deep links and refreshes work
API address: a build-time `VITE_API_URL` setting (Render’s API address in production, `http://localhost:8080` locally)
Server side: the UI’s exact address must be in the API’s `CORS_ALLOWED_ORIGINS`, for example `https://<ui>.onrender.com,http://localhost:5173`
Auth transport: `Authorization: Bearer <token>`, no cookies, no credentials mode (as the API reference requires)
Environments: local (Vite dev server against the local Docker API) and production; no staging

## 6. Monetize - How will this make money?

It won’t. A free app for a friends’ club. No ads, payments, or analytics.

## 7. UI/UX - How should this look and feel?

> Reference images live in `blueprint/reference/design/`, one file per screen
> or state, named after it (for example `library-proposed.png`). They guide the
> look; they are not shipped with the app. Until they are in, these are the
> structural decisions; colors, type, and visual style come from the references.

Feel

Warm and relaxed, like a book club over mate, not a productivity tool
Covers carry the visual weight; text stays short
Small moments of reward: the level and XP bar on Home and Profile, feedback when a vote lands

Layout

Phone first; on wide screens the same layout centered with a max width
Bottom tab bar. Inicio, Propuestas, and Perfil tabs are decided; more tabs, if any, are not decided yet
Admin controls live on the screen they affect (a "Start reading" button on a proposal, attendance from Home’s reading pile). Only member management has its own screen, reached from Profile
Sheets and dialogs slide up from the bottom for short forms and lists (propose, attendance); leaving a review is its own screen

Behavior

Instant feedback: votes update immediately and roll back with a message if the API refuses
Pile animation: on Home and Propuestas, books on the first screen slide in on load from a random side, top to bottom; each book further down waits 0.2 s after it appears, then slides in on its own. Sides, speeds, and delays live in one constants file; still when "Reduce motion" is on. Reference: prototypes/pile-animation.html
Loading: skeletons that match the content, not spinners on blank screens
Empty states that say what to do next ("Nothing proposed yet - propose a book")
Destructive actions (remove member, delete comment, revoke admin) ask for confirmation
Errors: a short friendly message from the error `code`, with the request id available for reporting bugs

Platform details

Respect iPhone safe areas (notch and home bar) in standalone mode
Touch targets at least 44 px
No hover-only actions
Test the file download on a real iPhone in installed mode, since iOS handles downloads in standalone apps differently

Accessibility

Readable contrast, labeled inputs and icon buttons, visible focus, works with the system text size

Language

Spanish (rioplatense)

Reference with couple of images
Dark mode not needed for v1
API gaps: all of those features we can take into account, but after V1
UI address: https://mate-literario-ui.onrender.com
App name: "Mate Literario". Icon: not designed yet; use a placeholder icon for now

