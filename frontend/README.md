# IELTStudy — Frontend (website)

The website for learners, instructors and admins. It calls the API in [`../backend`](../backend).

**Stack:** Next.js 14 (App Router) · React · TypeScript · Tailwind CSS · Vitest (unit tests) ·
Playwright (end-to-end tests).

---

## Contents

1. [Set up and run](#1-set-up-and-run)
2. [Folder structure](#2-folder-structure)
3. [How a page gets its data](#3-how-a-page-gets-its-data)
4. [Pages](#4-pages)
5. [Tests](#5-tests)
6. [Design rules](#6-design-rules)

---

## 1. Set up and run

Start the backend first (see [`../backend/README.md`](../backend/README.md)), then:

```bash
npm install
npm run dev          # http://localhost:3001
```

The website sends every API call to its own `/api/v1`, and `next.config.mjs` forwards it to the
backend (`BACKEND_URL`, default `http://localhost:3000`). That is why the backend needs no CORS
setup. Only copy `.env.example` to `.env.local` if your backend runs somewhere else.

Log in with the sample accounts from the backend's seed (`admin@`, `instructor@`,
`learner@ieltstudy.dev`, password = the backend's `SEED_PASSWORD`). New sign-ups are learners; an
admin promotes instructors on `/admin/users`.

| Command | What it does |
| --- | --- |
| `npm run dev` · `npm run build` · `npm start` | Develop · build for production · serve the build (port 3001) |
| `npm run typecheck` · `npm run lint` | TypeScript · ESLint |
| `npm test` | Unit tests |
| `npm run test:e2e` | End-to-end tests (section 5) |

## 2. Folder structure

```
src/
  app/                    one folder = one URL (Next.js App Router)
    (site)/               learner and public pages: catalog, course, dashboard, history,
                          mastery map, notifications, login, password reset, profile
    (focus)/              full-screen pages: lesson viewer, quiz player, placement quiz
    instructor/           instructor studio: courses, lessons, questions, grading, learners
    admin/                admin panel: overview, users, courses, reports, evaluation, audit log
  components/
    ui.tsx                buttons, inputs, modal, toast, pagination, empty/error states, ...
    charts.tsx            radar chart (skill map) and line chart (history)
    layout/               page frames: LearnerShell (sidebar), SiteHeader, AppShell (staff)
    quiz/                 quiz player and question views
    studio/               instructor editors
    learning/             enrol button, recommendation list, skill icon
    community/            lesson discussion, notification bell, report button
  lib/
    api/                  everything that talks to the backend (next section)
    auth-context.tsx      who is logged in; <RequireRole> guards a page by role
    hooks.ts              useAsync (load data with loading/error state), useDebounced
    types.ts, format.ts   the types pages use; formatting helpers
e2e/                      Playwright tests
```

## 3. How a page gets its data

Pages never call `fetch` themselves. They call a function from `src/lib/api/`, which calls the
backend and converts its JSON into the types in `src/lib/types.ts`:

```tsx
const { data, error, loading, reload } = useAsync(() => catalogApi.list({ q, page }), [q, page]);
```

| File in `src/lib/api/` | Covers |
| --- | --- |
| `client.ts` | `backendRequest()`: adds the login token, turns API errors into `ApiError` (with one message per form field), and sends the user to `/login` when the token has expired |
| `backend-types.ts` | The backend's response shapes, copied from `backend/src/docs/openapi.yaml` |
| `mappers.ts`, `quiz-mappers.ts` | Backend shapes → page types (unit-tested) |
| `auth.ts` | Register, login, my profile, password reset |
| `learning.ts` | Catalog, course page, enrol / leave, lessons, learner dashboard, mastery, recommendations |
| `practice.ts` | Quiz player (with autosave), results, history, the placement quiz |
| `instructor.ts` | Instructor studio: courses, review flow, lessons, media, questions, quizzes |
| `grading.ts` | Grading queue, feedback, the instructor's learners |
| `discussion.ts`, `notifications.ts` | Lesson comments, content reports, notifications |
| `admin.ts` | Users, course review, statistics, recommender evaluation, audit log |

The API contract is [`../backend/src/docs/openapi.yaml`](../backend/src/docs/openapi.yaml)
(Swagger UI at `http://localhost:3000/api-docs`). When a response changes there, update
`backend-types.ts` and the mapper.

Quiz answers autosave to the backend while the quiz is open; this browser keeps a copy too and
uses it when the network is down.

## 4. Pages

| Role | Main pages |
| --- | --- |
| Learner | `/placement` → `/my-learning` (dashboard, next best step) → `/courses` → `/learn/:course/:lesson` → `/practice/:quiz` → `/practice/result/:attempt`; `/mastery`, `/my-learning/history`, `/notifications` |
| Instructor | `/instructor` → courses → lessons, questions, quizzes → submit for review; `/instructor/grading`, `/instructor/learners` |
| Admin | `/admin` (statistics) · `/admin/users` · `/admin/courses` (review queue) · `/admin/reports` · `/admin/evaluation` · `/admin/audit` |

## 5. Tests

```bash
npm test                 # unit tests (mappers, quiz answers)
npm run test:e2e         # browser tests
```

The end-to-end tests need the backend running with the seed loaded and started with
`RATE_LIMIT_DISABLED=1` (they log in many times), plus `SEED_PASSWORD` in the environment for the
instructor and admin tests. First run `npx playwright install chromium`, or point
`PW_CHROMIUM_PATH` at an installed Chrome. On a Linux version Playwright doesn't support yet,
install the Ubuntu 24.04 build with
`PLAYWRIGHT_HOST_PLATFORM_OVERRIDE=ubuntu24.04-x64 npx playwright install chromium`.

## 6. Design rules

The look follows the team's Figma file "DATH". Colours, font and radii are Tailwind tokens in
`tailwind.config.ts`: use the token names, not hex values.

| Token | Colour | Use |
| --- | --- | --- |
| `brand` | Celtic Blue #3971B8 | buttons, active navigation, progress, links |
| `ivory` | Ivory #FBFCEE | page background |
| `ink` | Drab Dark Brown #343B1B | text, dark surfaces |
| `vanilla` | Vanilla #F6E6A5 | accent cards, selected answer |
| `tea` | Tea Green #C8D69B | sparingly: the "below 65%" mastery badge |
| `line`, `danger` | #E0E5D4, #B42318 | borders, errors |

Font: Plus Jakarta Sans. Learners get the sidebar layout (a bottom bar on phones), guests the top
header, instructors and admins the staff sidebar.

**Motion** shows what changed, never decorates. Everything uses the easing token `ease-swift` and
one of: `animate-rise` / `.reveal` (something just arrived), `.stagger` (a list arriving row by
row), `animate-sheet` + `animate-fade` (dialogs), `animate-toast`, `.shimmer` (loading
placeholders), `.card-hover` (clickable cards). Nothing moves more than about 10px or lasts more
than 700ms, and `prefers-reduced-motion` turns all of it off (`globals.css`).

## Notes

- Estimated bands are practice indicators, not official IELTS scores.
- AI use disclosure: parts of this frontend were produced with the help of an AI assistant (Claude) and reviewed by the team.
