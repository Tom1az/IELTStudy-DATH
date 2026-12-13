# IELTStudy

**An adaptive IELTS learning platform.** Learners take a placement quiz, study courses at three
levels across the four IELTS skills, and after every quiz the platform works out which
micro-skills they are weak in and recommends short lessons to fix them.

CO3103 Programming Integration Project (Software Engineering), semester 261, HCMUT.

---

## Contents

1. [What it does](#1-what-it-does)
2. [Run it on your machine](#2-run-it-on-your-machine)
3. [Deploy: sync the Supabase database and Render](#3-deploy-sync-the-supabase-database-and-render)
4. [How the code is organised](#4-how-the-code-is-organised)
5. [How the adaptive part works](#5-how-the-adaptive-part-works)
6. [Tests](#6-tests)
7. [Documentation](#7-documentation)
8. [Team](#8-team)
9. [Third-party services](#9-third-party-services)

---

## 1. What it does

| Role | Can do |
| --- | --- |
| **Learner** | Take the 30-question placement quiz · enrol in and leave courses · study lessons in order · take timed quizzes (answers autosave) · see results, a skill map and recommendations · comment on lessons · report content · get notifications |
| **Instructor** | Build courses, lessons, reading/listening/video material and quizzes · tag every question with the micro-skills it tests · send a course for review · grade submissions and write feedback · follow learners' progress |
| **Admin** | Approve or reject courses · manage users and roles · handle reported content · see completion and learning statistics · see the recommender's evaluation · read the audit log |

**Advanced component (Direction 2, personalised learning paths):** Bayesian Knowledge Tracing
(BKT) estimates, for each of 20 micro-skills, how likely the learner is to know it. Whenever a
skill falls below 0.65, the recommender picks the lessons that train it best and explains why.
It is evaluated against a sequential curriculum and a popularity baseline
([`docs/EVALUATION.md`](docs/EVALUATION.md)).

## 2. Run it on your machine

You need **Node.js 26** (the version is in `.node-version`) and **PostgreSQL 15 or newer**.
Python is only needed to re-fit the BKT parameters.

```bash
# 1. Get the code and install the packages. The last argument names the folder;
#    if you cloned it under another name, cd into that folder instead.
git clone https://github.com/Tom1az/IELTStudy-DATH.git ieltstudy && cd ieltstudy
cd backend && npm install && cd ../frontend && npm install && cd ..

# 2. Create two empty databases: one to use, one that the tests wipe
createdb ieltstudy
createdb ieltstudy-test

# 3. Configure the backend: open backend/.env and fill in DATABASE_URL, TEST_DATABASE_URL,
#    JWT_SECRET and SEED_PASSWORD (backend/README.md explains each one)
cp backend/.env.example backend/.env

# 4. Create the tables and load the sample data
cd backend
npm run db:migrate
npm run seed          # skills, the placement quiz, 3 courses, 4 IELTS mock tests, one account per role
npm run seed:demo     # optional: 6 learners with history, feedback, a discussion, a report

# 5. Start both servers (two terminals)
npm run dev                         # API on http://localhost:3000 (docs: /api-docs)
cd ../frontend && npm run dev       # website on http://localhost:3001
```

Log in at <http://localhost:3001> with the password you put in `SEED_PASSWORD`:

| Role | Email |
| --- | --- |
| Admin | `admin@ieltstudy.dev` |
| Instructor | `instructor@ieltstudy.dev` |
| Learner (new, no history) | `learner@ieltstudy.dev` |
| Learner (with history, after `seed:demo`) | `linh@demo.ieltstudy.dev` |

Uploads need Supabase keys and email needs a Brevo key. Without them everything else works, and
the password-reset link is printed in the backend's terminal instead of being emailed.

## 3. Deploy: sync the Supabase database and Render

The API runs on Render (Docker, `render.yaml`) and uses a PostgreSQL database on Supabase.
Production follows `main` and staging follows `develop`; each has its own Supabase project and its
own Render service. The full one-time setup (Vercel, Brevo, GitHub secrets) is in
[`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md). This section covers the two steps you repeat.

### 3.1 Sync the database on Supabase

Use the **session pooler** connection string (Supabase → Connect → Session pooler). The direct
connection is IPv6 only and does not work from GitHub runners or most home networks.

```bash
cd backend
export DATABASE_URL="<session pooler url>"

# Apply every migration in backend/migrations/ that the database doesn't have yet
npx prisma db migrate --db "$DATABASE_URL" --yes

# First time only, on an empty database (it refuses to run on one that already has data)
SEED_PASSWORD="<at least 8 characters>" npm run seed
SEED_PASSWORD="<same password>" npm run seed:demo      # optional, demo learners and history

# On a database seeded earlier, when the seed content has changed
npm run seed:mock-tests      # adds the IELTS test courses it doesn't have yet
npm run seed:sync-content    # updates questions, recordings and mock-test texts in place
```

All of these are safe to run twice: migrations already applied are skipped, `seed:mock-tests`
skips a course whose title exists, and `seed:sync-content` keeps accounts and learning history.

You rarely need to migrate by hand: once CD is turned on, every deploy migrates the database
**before** the new API starts (`.github/workflows/cd.yml` for `main`, `cd-staging.yml` for
`develop`, which also seeds an empty staging database once). Run the commands above when you set
up a new Supabase project, or to add new seed content to a database that already has data.

To add a schema change: edit `backend/src/prisma/schema.prisma`, create the migration locally
with `npm run db:migrate`, and commit the new folder in `backend/migrations/`. CI checks that
every migration applies to an empty database.

### 3.2 Deploy the API on Render

1. **First time:** Render → New → Blueprint → pick this repository. `render.yaml` creates
   `ieltstudy-backend` (branch `main`) and `ieltstudy-backend-staging` (branch `develop`), both in
   Singapore on the free plan. Fill in the variables it asks for:

   | Variable | Value |
   | --- | --- |
   | `DATABASE_URL` | the Supabase session pooler URL (from 3.1) |
   | `JWT_SECRET` | a long random string, different for each service |
   | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET` | Supabase → Project Settings → API, and the private bucket (`media`) |
   | `APP_URL` | the website's URL, no trailing slash |
   | `MAIL_API_KEY`, `MAIL_FROM` | from Brevo; leave empty to only log emails |
   | `CORS_ORIGINS` | empty (the website calls the API through its `/api/v1` proxy) |
   | `TRUST_PROXY` | `2`, already set by the Blueprint |

2. **Each deploy:** automatic deploys are off (`autoDeployTrigger: "off"`), so a push alone does
   nothing. After CI passes, CD migrates the database (3.1) and then calls the service's Deploy
   Hook (secrets `RENDER_BACKEND_DEPLOY_HOOK` and `RENDER_STAGING_DEPLOY_HOOK`). To deploy by
   hand, sync the database first, then press **Manual Deploy** on the service or run
   `curl -X POST "<deploy hook url>"`. Never deploy code whose migrations are not applied yet.
3. **Check it:** open `https://<service>.onrender.com/health`. It answers 200 when the API is up
   and 503 when it can't reach the database (usually a wrong `DATABASE_URL`, or a paused Supabase
   project). Render uses the same path as its health check.

On the free plan the service sleeps after 15 minutes without traffic and needs about a minute to
wake up. `.github/workflows/keep-alive.yml` pings `/health` every 10 minutes once the repository
variable `KEEPALIVE_URL` is set to the production URL; that also keeps the free Supabase project
from pausing. Point it at production only: 750 free hours a month cover one always-on service.

## 4. How the code is organised

```
backend/                 REST API: Express + TypeScript, Prisma 8, PostgreSQL
  src/app.ts             wires middleware and every module's routes together
  src/modules/           one folder per feature (auth, courses, lessons, quizzes, attempts,
                         adaptive, grading, community, admin, ...), each with its
                         routes → controller → service and its tests
  src/shared/            used by every module: validation, auth middleware, paging, errors
  src/prisma/            database schema, connection, seed data
  src/config/            the fitted BKT parameters (bkt-params.json)
  src/docs/openapi.yaml  the API contract (Swagger UI at /api-docs)
  migrations/            database migrations
  ml/                    offline pyBKT fitting for the adaptive module (Python, not in the API image)
  media-gen/             builds the seed courses' recordings and videos (Python, not in the API image)
frontend/                Website: Next.js 14 + Tailwind CSS
  src/app/               one folder per page (learner site, instructor studio, admin panel)
  src/components/        reusable UI: layout, quiz player, studio editors, learning, community
  src/lib/api/           one file per area that calls the API
  e2e/                   end-to-end tests (Playwright)
docs/                    Data model, deployment, evaluation, roadmap; docs/archive = old plans
```

Each part has its own README: [`backend/`](backend/README.md), [`frontend/`](frontend/README.md),
[`backend/ml/`](backend/ml/README.md).

**Where things run:** the browser talks only to the website (Vercel), which forwards `/api/v1/*`
to the API (Render, Docker). The API uses PostgreSQL and file storage on Supabase and sends email
through Brevo. The BKT parameters are fitted offline and shipped with the API as a JSON file.

```
Browser ──► Next.js website ──/api/v1──► Express API ──► PostgreSQL + Storage (Supabase)
                                              │
                                              └── bkt-params.json ◄── backend/ml/fit_bkt.py (pyBKT, EdNet)
```

## 5. How the adaptive part works

1. **Placement quiz.** 30 questions cover the four skills. Every question is tagged with the
   micro-skills it tests and a weight for each (the *Q-matrix*). The answers give every skill a
   starting mastery; a skill the quiz didn't measure starts at its category's average.
2. **BKT after every quiz.** Each answer moves the mastery of the skills tagged on the question,
   using four parameters per skill (start, learn, guess, slip) fitted with pyBKT.
   Code: `backend/src/modules/adaptive/bkt.service.ts`.
3. **Recommendations.** Skills below 0.65 form a "need" vector. Every lesson the learner can open
   gets a score: how well its skill tags match the need (cosine similarity), how urgent the gap
   is, and a few bonuses. The top three are shown with a reason, e.g. *"your mastery of
   'Conditionals' is 0.42, below 0.65"*. Code: `recommender.service.ts`.
4. **Lesson gating.** The next core lesson of a course unlocks when the previous one is completed
   or its skills reach 0.65. Remedial lessons are always open. Code: `gating.service.ts`.
5. **Evaluation.** A simulation compares the recommender with a sequential curriculum and a
   popularity baseline (learning gain, Precision@3, MRR, time). Run `npm run eval` in `backend/`,
   or open **Admin → Recommender evaluation**.

The submit, the BKT update and the new recommendations are saved in one database transaction,
and `GET /recommendations` answers in a few milliseconds (target: under 300 ms).

## 6. Tests

| What | Command | Where |
| --- | --- | --- |
| API unit + integration tests (real PostgreSQL) | `cd backend && npm test` | next to the code, `*.test.ts` |
| Recommender evaluation | `cd backend && npm run eval` | `backend/src/modules/adaptive/simulator.ts` |
| Website unit tests | `cd frontend && npm test` | `frontend/src/**/*.test.ts` |
| End-to-end (browser) | `cd frontend && npm run test:e2e` | `frontend/e2e/` |

GitHub Actions runs all of them on every push and pull request, checks that every migration
applies to an empty database, and starts the Docker image (`.github/workflows/ci.yml`).

## 7. Documentation

| Document | Read it for |
| --- | --- |
| [`specs.md`](specs.md) | The product specification |
| [`docs/ERD.md`](docs/ERD.md) | The data model and the rules the database enforces |
| [`backend/src/docs/openapi.yaml`](backend/src/docs/openapi.yaml) | Every endpoint, request and response (Swagger UI at `/api-docs`) |
| [`docs/userflow.md`](docs/userflow.md) | The main user flows of each role |
| [`docs/EVALUATION.md`](docs/EVALUATION.md) | BKT fit, recommender evaluation, latency, test results |
| [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) | Deploying to Render, Vercel and Supabase; staging; demo accounts |
| [`docs/ROADMAP.md`](docs/ROADMAP.md) | Phases, decisions and what is done |
| [`docs/archive/`](docs/archive/) | Earlier planning documents |

## 8. Team

| Member | Role |
| --- | --- |
| Trần Duy Phước Nghĩa | Backend: accounts, attempts, grading, audit log, schema |
| Phan Hải Phong | Backend: search and paging, discussion, notifications, reports, statistics |
| Võ Thái Kiệt | Frontend: account, grading and BKT screens |
| Võ Hoàng Tuấn Kiệt | Frontend: catalog, notifications, discussion, reports, statistics screens |
| Bùi Trung Hải | BKT engine, recommender, pyBKT model |
| Trần Minh Tâm | DevOps: email, migrations, CI, security, staging |

## 9. Third-party services

| Service / library | Used for |
| --- | --- |
| Supabase | PostgreSQL database and file storage (audio, video) |
| Render · Vercel | Hosting the API (Docker) and the website |
| Brevo | Password-reset email |
| pyBKT · EdNet-KT1 (Riiid) | Fitting the BKT parameters; EdNet calibrates the simulated learners and is not included in this repository |
| Piper neural voices · Whisper | Speaking the seed courses' recordings and videos, and checking them (licences in [`backend/media-gen/README.md`](backend/media-gen/README.md)) |
| Express, Prisma, Joi, Next.js, Tailwind CSS, Vitest, Playwright | See each `package.json` |

The four "IELTS Mock Test" courses in the seed are real IELTS practice-test material from
**Cambridge IELTS 18 Academic** (Cambridge University Press & Assessment, 2023), entered by the team
for study within this course project; the copyright stays with Cambridge. The Listening recordings
are the book's tracks 05–08 (Test 2) and, with the map and chart pictures, are stored in
`frontend/public/media/seed/mock-tests/`. Reading and Listening are marked automatically; Writing
and Speaking are prompts. The
other seed content (placement quiz, the three courses) was written for this project with AI help;
its recordings and videos are synthetic speech generated from those scripts.
Estimated bands are practice indicators, not official IELTS scores.