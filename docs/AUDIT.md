# Gurung frontend: phone check (375px) and PM ClickUp audit

Date: 2026-12-03 · Build: Next.js 16.4.6, React 19.3.1, TypeScript 5.9 strict · Mode tested: mock API (`NEXT_PUBLIC_USE_MOCK_API=true`)

## How it was checked

- `npm run typecheck`, `npm run lint` and `npm run build`: all pass with 0 errors and 0 warnings. There is no `any` anywhere, and ESLint enforces that as an error.
- Automated Playwright walkthroughs at **375 × 812** (iPhone SE/mini width) against `next start`, run once per batch. The final run covers 19 screens as guest, Demo User and Demo Admin.
  - **Horizontal overflow:** `scrollWidth − innerWidth` on every screen. Worst case: **0px**.
  - **Tap targets:** every visible button, link, input, select and textarea is at least 44px tall. Undersized: **0**. The "stretched link" card titles are excluded from this count, because the whole card is their tap area.
  - **Errors:** no console errors and no uncaught page errors. The only 404 is the deliberate `/does-not-exist` test.
- Desktop (1280px) was spot-checked for the admin tables.

## Phone-check results (375px)

| Screen | Overflow | Small targets | Notes |
| --- | ---: | ---: | --- |
| /login, /signup | 0 | 0 | Demo User / Demo Admin buttons |
| /board (guest + signed in) | 0 | 0 | Filters wrap; search, category chips, format and sort persist in the URL |
| /posts/:id | 0 | 0 | Apply/Chat bar is pinned above the bottom nav; toasts sit above it |
| /posts/create | 0 | 0 | Validation, tag input, double-submit guard |
| /chat | 0 | 0 | List/conversation switch on phones; drawer from the post page |
| /profile, /users/:id | 0 | 0 | Tabs scroll horizontally if needed |
| /admin (denied, reports, confirm, posts, users, empty states) | 0 | 0 | Cards on phones, tables from `md` up; tab icons hidden under `sm` so the three tabs fit |
| 404s (/posts/nope, /users/nope, unknown route) | 0 | 0 | Friendly not-found states |

The bottom nav (Board, Create, Chat, Profile, Admin) appears on every phone screen and respects `env(safe-area-inset-bottom)`.

## ClickUp task audit

| # | Task | Status | Where / evidence |
| --- | --- | --- | --- |
| 1 | Hour estimates per screen group | ✅ Done | README "Hour estimate per screen group" (84 h) |
| 2 | API agreed + project setup | ✅ Done | `src/lib/api/*` (typed client, envelope unwrap, ApiError, 401 handling), REST contract table in README, `src/types/index.ts`, mock engine `src/lib/mock/*` |
| 3 | Auth, profile, board | ✅ Done | `/login`, `/signup` (demo buttons), `/profile` (edit, my posts, applications, blocked users), `/users/[id]`, `/board` |
| 4 | Create post, post detail + Apply, search/filter, report/block, admin panel | ✅ Done | `/posts/create`, `/posts/[id]` (Apply modal, applicants panel for authors), board search/filter/sort, Report & Block modals, `/admin` |
| 5 | Every screen connected to the API | ✅ Done | Every screen goes through `api.*`, which is the same in both modes. Switching to the real backend means setting `NEXT_PUBLIC_USE_MOCK_API=false` |
| 6 | Chat button + drawer + /chat | ✅ Done | `ChatButton`, `ChatDrawer`, `/chat` (polling every 4s, unread counts); optional external chat link via `NEXT_PUBLIC_EXTERNAL_CHAT_URL` |
| 7 | Phone check (375px) | ✅ Done | Table above |
| 8 | Design fixes | ✅ Done | Design system applied: slate-50 background, white cards with slate-200 border and rounded-xl, indigo-600 primary, emerald Applied/Active, amber Pending, rose Report/Block/Delete/Suspended. Fixes found during checks: sticky navbar vs `overflow-x`, 44px targets, toast vs pinned bar, tab overflow on /admin |
| 9 | Edge cases | ✅ Done | See list below |

### Admin panel (task 4) in detail

- **Access:** guests are sent to `/login?next=/admin`. Signed-in non-admins see an "Admins only" screen that explains how to switch to Demo Admin, with a one-tap "Switch to admin account" button. The API also returns 403 for every `/admin/*` call from a non-admin.
- **Overview:** pending reports, hidden posts, suspended users and applications. The counts refresh after every action.
- **Reports Queue:** Pending/Resolved filter (kept in the URL). Dismiss is one tap. Remove Post and Suspend User ask for confirmation first. Removing a post resolves the other reports about it, and suspending a user resolves their pending reports.
- **Posts Management:** debounced search over title, description, tags and author. Includes hidden posts, which get an amber "Hidden" badge. Hide/Show toggle; Delete asks for confirmation. Load more.
- **Users Management:** search by name, username or email. Promote (with confirmation) and demote between user and admin. Suspend (with confirmation) and reactivate. Your own row is marked "You", and both of its buttons are disabled; the API also rejects changes to your own role or status.

### Edge cases covered (task 9)

- **Double submit:** every form and action button disables while its request runs, and admin rows lock while a request on that row is in flight. Confirm dialogs can't be closed while running.
- **Self-action guards:** you can't apply to, report or block yourself, and you can't change your own admin role or status. The UI hides or disables these, and the API refuses them as well.
- **Duplicate application:** the API returns 409, and the button shows "Applied".
- **Suspended users:** their sessions end at once and login is refused. Their posts leave the Board, and hidden posts are invisible to non-admins.
- **Not found:** missing posts and users get proper not-found screens, and so do unknown routes.
- **Network and server failures:** shown with Retry, and toasts are shown for every success and failure. A 401 clears the session and sends you to login with `next` set.
- **Empty states:** board, search, profile tabs, chat, reports queue, and posts/users searches all have one.

## Known limits

- Mock mode keeps data in `localStorage`, so each browser has its own data. Clearing site data resets the seed.
- The chat uses polling rather than WebSockets, since the agreed contract is REST only.
