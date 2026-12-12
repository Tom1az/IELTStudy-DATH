# IELTStudy — Backend (REST API)

The API behind the website: accounts and roles, courses and lessons, quizzes and grading, the
adaptive engine (BKT + recommendations), discussion, notifications, reports and admin tools.

**Stack:** Node.js 26 · Express 5 · TypeScript (run directly by Node, no build step) ·
Prisma 8 · PostgreSQL · Joi (validation) · JWT (login tokens) · Vitest + Supertest (tests).

---

## Contents

1. [Set up and run](#1-set-up-and-run)
2. [Folder structure](#2-folder-structure)
3. [How a request is handled](#3-how-a-request-is-handled)
4. [Adding an endpoint, step by step](#4-adding-an-endpoint-step-by-step)
5. [Changing the database](#5-changing-the-database)
6. [Tests](#6-tests)
7. [Rules worth knowing](#7-rules-worth-knowing)
8. [Troubleshooting](#8-troubleshooting)

---

## 1. Set up and run

You need **Node.js 26.8.2 or newer** (Node runs the `.ts` files itself and provides `Temporal`,
which the database layer uses for timestamps) and **PostgreSQL 15 or newer**.

```bash
npm install
cp .env.example .env        # then fill it in, see the table below
createdb ieltstudy          # your database
createdb ieltstudy-test     # a second one for the tests (they wipe it)
npm run db:migrate          # create the tables
npm run seed                # sample data: skills, placement quiz, 3 courses, 4 IELTS mock tests, 3 accounts
npm run seed:demo           # optional: learners with history, feedback, a discussion, a report
npm run dev                 # http://localhost:3000, restarts when a file changes
```

Open <http://localhost:3000/api-docs> to see and try every endpoint (Swagger UI).

### Environment variables (`.env`)

| Variable | Needed | What it is |
| --- | --- | --- |
| `DATABASE_URL` | yes | Your database, e.g. `postgresql://user:password@localhost:5432/ieltstudy` |
| `TEST_DATABASE_URL` | for tests | A **different** database; every test run wipes it |
| `JWT_SECRET` | yes | A long random string. Make one: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `SEED_PASSWORD` | for the seed | Password of every sample account (8+ characters) |
| `PORT` | no | Default `3000` |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET` | for uploads | From Supabase, Project Settings → API. Without them uploads are off |
| `APP_URL` | for email | The website's address, used in password-reset links |
| `MAIL_API_KEY`, `MAIL_FROM`, `MAIL_FROM_NAME` | for email | Brevo. Without them the reset link is printed in the terminal |
| `CORS_ORIGINS` | no | Extra websites allowed to call the API directly (comma-separated) |
| `TRUST_PROXY` | no | Proxies in front of the API: `1` locally, `2` in production |

Never commit `.env`. When you add a variable, add it to `.env.example` too.

### Sample accounts

All use the password in `SEED_PASSWORD`: `admin@ieltstudy.dev`, `instructor@ieltstudy.dev`,
`learner@ieltstudy.dev`, and after `seed:demo` the learners `linh`, `minh`, `an`, `bao`, `chi`,
`duc` `@demo.ieltstudy.dev`.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` / `npm start` | Start the API (with / without restarting on changes) |
| `npm test` | All tests (needs `TEST_DATABASE_URL`) |
| `npm run typecheck` · `npm run lint` · `npm run format` | TypeScript, ESLint, Prettier |
| `npm run seed` · `npm run seed:demo` | Sample data (the database must be empty / seeded first) |
| `npm run seed:mock-tests` | Add the four real IELTS mock tests to a database seeded before they existed; adds nothing twice |
| `npm run seed:sync-content` | Bring an older seeded database up to date with the seed content: rewritten questions (saved answers keep pointing at the option chosen) the lesson recordings and videos, and the mock-test texts (their recordings and pictures now come from `frontend/public/media/seed/mock-tests/` instead of Google Drive). Keeps accounts and history; changes nothing the second time |
| `npm run eval` | The recommender's simulated evaluation |
| `npm run db:migrate` · `npm run db:verify` | Apply migrations · check the database matches the schema |
| `npm run contract:emit` · `npm run migration:plan` | After editing `schema.prisma` (see section 5) |

## 2. Folder structure

The code is grouped **by feature**: everything about one feature sits in one folder.

```
src/
  server.ts            starts the server
  app.ts               middleware + every module's routes + error handling (read this first)
  modules/             one folder per feature, see the table below
  shared/              used by every module
    middlewares/auth.ts      authenticate (who is calling) and authorize (is the role allowed)
    middlewares/security.ts  security headers, CORS, rate limits
    validator.ts             validateBody / validateQuery / validateParams (Joi)
    field-rules.ts           rules for single fields (email, title, enum values, ...)
    pagination.ts, where.ts  paging and optional filters for list endpoints
    http-error.ts, jwt.ts, mail.ts, public-user.ts, db-*.ts
  prisma/              schema.prisma (the tables), db.ts (the connection), seed*.ts
                       (seed-data.ts: content written for the project; seed-mock-tests-data.ts: real IELTS tests;
                       seed-media.ts: transcripts and scripts of the lesson recordings and videos)
  config/              bkt-params.json: the fitted BKT parameters (written by ml/fit_bkt.py)
  docs/openapi.yaml    the API contract
  test/                helpers for tests (empty the database, create users, ...)
migrations/            database migrations (generated, never edit by hand)
ml/                    Python: fits the BKT parameters offline (ml/README.md); not in the Docker image
media-gen/             Python: builds the seed courses' recordings and videos (media-gen/README.md)
```

Inside a module the file names say what each file does:

| File | Job |
| --- | --- |
| `*.routes.ts` | Lists the URLs, and for each one: who may call it, how to validate it, which controller handles it |
| `*.schemas.ts` | The Joi schemas for request bodies and query strings |
| `*.controller.ts` | Reads the request, calls services, sends the JSON response. No business rules |
| `*.service.ts` | Business rules and database queries. Throws `httpError(status, message)` on a problem |
| `*-views.ts` | Turns database rows into the shapes the API returns |
| `*.integration.test.ts` / `*.unit.test.ts` | Tests against a real database / pure functions |

| Module | Endpoints (under `/api/v1`) | What it covers |
| --- | --- | --- |
| `auth` | `/auth/*` | Register, login, forgot / reset password |
| `profile` | `/me`, `/me/enrollments`, `/me/attempts`, `/me/notifications` | My profile and history |
| `courses` | `/courses/*` | Catalog (search, paging), authoring, review flow, enrol / leave |
| `lessons` | `/lessons/*` | Lessons, progress, lesson comments |
| `content` | `/passages/*`, `/uploads` | Reading texts, audio, video, file uploads |
| `skills` | `/skills` | The 20 micro-skills |
| `questions` | `/questions/*` | Question bank with skill tags (Q-matrix) |
| `quizzes` | `/quizzes/*`, `/diagnostic` | Quizzes and the placement quiz |
| `attempts` | `/attempts/*` | Taking a quiz: autosave, submit, time limit, review |
| `adaptive` | `/me/mastery*`, `/recommendations*`, `/progress/me`, `/courses/:id/gates` | **BKT, recommender, lesson gating, evaluation** |
| `grading` | `/instructor/*` | Submission queue, feedback, my learners |
| `community` | `/comments/*`, `/reports` | Discussion, content reports, notifications |
| `admin` | `/admin/*` | Users, review queue, stats, audit log, reports, evaluation |

### The adaptive module (the advanced component)

| File | What it does |
| --- | --- |
| `bkt-params.ts` | Loads the per-skill parameters from `config/bkt-params.json` (fitted by [`ml/`](ml/README.md)) |
| `bkt.service.ts` | The BKT update, run inside the submit transaction; mastery and its history |
| `recommender.service.ts` | Scores lessons for the weak skills and saves the top three with a reason |
| `gating.service.ts` | Which lessons are unlocked; who may open a lesson |
| `learner-lock.ts` | Stops two requests from updating one learner's mastery at the same time |
| `simulator.ts`, `evaluation.service.ts` | The simulated comparison with the baselines (`npm run eval`, `/admin/evaluation`) |

## 3. How a request is handled

Take `POST /api/v1/courses/12/enroll`:

1. **`app.ts`** sends every `/api/v1/courses/*` request to `modules/courses/courses.routes.ts`.
2. **The route** runs `authenticate` (reads the token, loads the user), `authorize("learner")`
   (only learners enrol) and `validateParams(idSchema, "courseId")` (12 is a positive integer).
3. **The controller** (`courses.controller.ts`, `enrollInCourse`) calls the service and answers
   `201` with the enrolment.
4. **The service** checks the rules (the course must be approved) and writes to the database.
5. Anything that goes wrong is thrown as `httpError(404, "Course not found")` and turned into
   `{ "error": { "message": "Course not found" } }` by the error handler at the end of `app.ts`.

Every response is `{ <resource>, message }` on success and `{ error: { message, details? } }` on
failure. Status codes: `400` invalid input (`details` lists each field), `401` not logged in,
`403` not allowed, `404` not found (also for content you may not see), `409` conflicts with the
current state, `429` too many attempts.

## 4. Adding an endpoint, step by step

1. **Contract first.** Describe the endpoint in `src/docs/openapi.yaml` so the frontend can start.
2. **Schema.** Add a Joi schema for its body or query in the module's `*.schemas.ts`.
3. **Service.** Write the rule and the query in `*.service.ts`; throw `httpError` for errors.
4. **Controller.** Add a short function in `*.controller.ts` that calls the service and responds.
5. **Route.** Register it in `*.routes.ts` with `authenticate`, `authorize(...)` and the validator.
6. **Test.** Add a case to the module's `*.integration.test.ts` (look at a neighbour for the
   helpers in `src/test/db.ts`), then run `npm test`.

## 5. Changing the database

1. Edit `src/prisma/schema.prisma`.
2. `npm run contract:emit` updates `schema.json` and `schema.d.ts` (the types).
3. `npm run migration:plan -- --name <short-name>` writes a new folder in `migrations/app/`.
4. `npm run db:migrate` applies it to your database; the tests migrate theirs on their own.
5. Update `docs/ERD.md`, and add new tables to `resetDb()` in `src/test/db.ts`.

Never edit a migration that other people may have applied: write a new one instead.

## 6. Tests

```bash
npm test                              # everything
npx vitest run src/modules/attempts   # one module
```

Tests run against `TEST_DATABASE_URL`, migrate it first, and empty it before each test. They run
one file at a time because they share that database.

## 7. Rules worth knowing

- **Roles:** everyone registers as a `learner`; an admin promotes instructors. Admins can't change
  their own account. A deactivated account gets `401` everywhere.
- **Course review flow:** `draft` → `pending_review` (instructor submits) → `approved` (visible to
  learners) or `rejected` (with feedback). Only `draft` and `rejected` courses can be edited; an
  approved course is withdrawn to `draft` first. Any course can be archived. Only a draft that no
  learner ever enrolled in can be deleted; anything else is archived.
- **Lessons open in order:** the next core lesson unlocks when the previous one is completed or its
  skills reach 0.65 mastery. Remedial lessons of approved courses are open to everyone.
- **Quizzes:** learners never receive answer keys. One open attempt per quiz; the placement quiz
  can be completed once. Answers autosave; when the time limit passes, the answers saved before
  the deadline are graded. Submitting, saving the answers, the BKT update and the recommendations
  happen in **one transaction**.
- **Security:** passwords are hashed with bcrypt; reset links are single-use, expire after 30
  minutes and are stored only as a hash; changing the password logs out other sessions; login and
  reset are rate limited.

More detail: [`../docs/ERD.md`](../docs/ERD.md) (data model and invariants) and
[`src/docs/openapi.yaml`](src/docs/openapi.yaml).

## 8. Troubleshooting

| Problem | Fix |
| --- | --- |
| `ERR_UNKNOWN_FILE_EXTENSION` for `.ts`, or `Temporal is not defined` | Node.js is too old: install 26.8.2+ |
| `JWT_SECRET is not set` / `TEST_DATABASE_URL is not set` | Add it to `backend/.env` |
| `TEST_DATABASE_URL must point at a different database` | Use a separate test database: tests wipe it |
| `Could not migrate the test database` … `MARKER_MISMATCH` | The test database was migrated with an older migration. Drop and recreate it (`dropdb ieltstudy-test && createdb ieltstudy-test`) |
| `Seed only runs on a freshly migrated database` | Drop and recreate the database, then `db:migrate` and `seed` again |
| `Supabase Storage is not configured` | Set the three `SUPABASE_*` variables, or ignore it if you don't need uploads |
| Types out of date after editing `schema.prisma` | `npm run contract:emit` (section 5) |

Deploying: see [`../docs/DEPLOYMENT.md`](../docs/DEPLOYMENT.md).
