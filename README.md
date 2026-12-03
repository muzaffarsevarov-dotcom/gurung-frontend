# gurung-frontend

Web app for **Gurung**, a community board where people publish collaborations, projects, mentorships, events and tasks, apply, chat, report or block users, and admins moderate content.

Next.js 16.4.6 (App Router) · TypeScript strict · Tailwind CSS 4 · lucide-react

## Quick start

```bash
npm install
cp .env.example .env.local   # mock API is on by default
npm run dev                  # http://localhost:3000
```

Demo accounts (mock mode): `demo@gurung.uz` / `demo1234` and `admin@gurung.uz` / `admin1234` (opens `/admin`).

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Production build (includes type check) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint (`no-explicit-any` is an error) |

## Hour estimate per screen group

| Screen group | Hours |
| --- | ---: |
| Setup & API | 10 |
| Auth & Profile | 12 |
| Board + Search/Filter | 10 |
| Create Post & Post Detail + Apply | 12 |
| Chat, Report & Block | 14 |
| Admin Panel | 12 |
| API Integration, Phone Check & Bug Fixes | 14 |
| **Total** | **84 (≈ 10.5 working days)** |

## Environment

| Variable | Default | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000/api/v1` | Real backend base URL |
| `NEXT_PUBLIC_USE_MOCK_API` | `true` | `true` = in-browser mock engine persisted in `localStorage`; `false` = real backend |
| `NEXT_PUBLIC_EXTERNAL_CHAT_URL` | empty | Optional. If set, Chat opens this link (`{userId}`, `{postId}`, `{text}` placeholders) |

## Data layer

Screens only ever call `api.*` from `@/lib/api`. The client (`src/lib/api/client.ts`) sends the JWT as `Authorization: Bearer <token>`, turns every failure into an `ApiError` (`status`, `code`, `fieldErrors`), clears the session on 401 and unwraps the `ApiResponse<T>` envelope. In mock mode the same request is answered by `src/lib/mock` instead of `fetch`, so nothing above the client changes when you switch to the real backend.

### Agreed REST contract

All responses: `{ "success": true, "data": T }`. Errors: `{ "success": false, "message", "code", "fieldErrors" }` with status 400/401/403/404/409/422.

| Method | Path | Body / query | Returns |
| --- | --- | --- | --- |
| POST | `/auth/signup` | `fullName, username, email, password` | `AuthResponse` |
| POST | `/auth/login` | `email, password` | `AuthResponse` |
| GET | `/auth/me` | | `User` |
| POST | `/auth/logout` | | `null` |
| PATCH | `/users/me` | `UpdateProfilePayload` | `User` |
| GET | `/users/me/applications` | | `Application[]` |
| GET | `/users/:id` | | `PublicUser` |
| GET | `/users/:id/posts` | `page, limit` | `Paginated<Post>` |
| GET | `/posts` | `q, category, format, sort, authorId, page, limit` | `Paginated<Post>` |
| POST | `/posts` | `CreatePostPayload` | `Post` |
| GET | `/posts/:id` | | `Post` |
| PATCH | `/posts/:id` | `UpdatePostPayload` (author) | `Post` |
| DELETE | `/posts/:id` | (author) | `null` |
| POST | `/posts/:id/applications` | `pitch, portfolioUrl?, telegram?` | `Application` |
| GET | `/posts/:id/applications` | (author) | `Application[]` |
| PATCH | `/applications/:id` | `status` (post author) | `Application` |
| DELETE | `/applications/:id` | (applicant) | `null` |
| POST | `/reports` | `targetType, targetId, reason, details` | `Report` |
| GET | `/blocks` | | `BlockRecord[]` |
| POST | `/blocks` | `userId` | `BlockRecord` |
| DELETE | `/blocks/:userId` | | `null` |
| GET | `/chat/threads` | | `ChatThread[]` |
| POST | `/chat/threads` | `recipientId, postId?` (get or create) | `ChatThread` |
| GET | `/chat/threads/:id` | | `ChatThread` |
| GET | `/chat/threads/:id/messages` | (marks read) | `ChatMessage[]` |
| POST | `/chat/threads/:id/messages` | `body` | `ChatMessage` |
| GET | `/admin/stats` | | `AdminStats` |
| GET | `/admin/reports` | `status=pending\|resolved` | `Report[]` |
| POST | `/admin/reports/:id/resolve` | `action=dismiss\|remove_post\|suspend_user` | `Report` |
| GET | `/admin/posts` | `q, page, limit` | `Paginated<Post>` |
| PATCH | `/admin/posts/:id` | `visibility=active\|hidden` | `Post` |
| DELETE | `/admin/posts/:id` | | `null` |
| GET | `/admin/users` | `q, page, limit` | `Paginated<User>` |
| PATCH | `/admin/users/:id/role` | `role=user\|admin` | `User` |
| PATCH | `/admin/users/:id/status` | `status=active\|suspended` | `User` |

Server-side rules the backend must match (the mock enforces them): no applying to, reporting or blocking yourself; one application per user per post (409); Board excludes hidden posts, suspended authors and users the viewer blocked; `/admin/*` is 403 for non-admins; suspending a user ends their sessions.

## Project structure

```
src/
  app/            routes (App Router)
  components/     shared UI, layout and modals
  context/        AuthContext, ToastContext
  hooks/          shared hooks
  lib/
    api/          client.ts, config.ts, errors.ts, token.ts + one module per resource
    mock/         db.ts (localStorage DB + seed), handlers.ts, serializers.ts, validation.ts, index.ts (router)
  types/          index.ts — the shared contract types
docs/
  AUDIT.md        phone check (375px) results and PM ClickUp audit
```
