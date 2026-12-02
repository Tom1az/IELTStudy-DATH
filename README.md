# IELTStudy

An adaptive IELTS learning platform (CO3103, HK261). Learners take a 30-question placement quiz,
study four-skill courses at three levels, and get remedial lessons chosen by Bayesian Knowledge
Tracing whenever a micro-skill falls below 0.65 mastery. Instructors author courses and grade
attempts; admins review courses, manage users and moderate content.

Advanced component: **Direction 2, personalised learning paths and recommendations**
(BKT + content-based ranking, evaluated against a sequential curriculum and a popularity baseline).

| Document | What it covers |
| --- | --- |
| [`specs.md`](specs.md) | Product spec |
| [`docs/ROADMAP.md`](docs/ROADMAP.md) | Phases, decisions, what is done |
| [`docs/ERD.md`](docs/ERD.md) | Data model and the rules the database and the app enforce |
| [`backend/src/docs/openapi.yaml`](backend/src/docs/openapi.yaml) | API contract (served at `/api-docs`) |
| [`docs/EVALUATION.md`](docs/EVALUATION.md) | BKT fit, recommender evaluation, latency, tests |
| [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) | Production and staging deploy, demo accounts |

## Repository layout

```
backend/    Express + TypeScript REST API (Node ≥ 26.8.2), Prisma 8, PostgreSQL
  src/routes, controllers   HTTP layer (validation in shared/validator.ts)
  src/services              business rules: courses, attempts, grading, bkt, recommender,
                            gating, notifications, comments, reports, stats, audit
  src/config/bkt-params.json   fitted BKT parameters (copy of ml/output/)
  src/modules/adaptive/simulator.ts     simulated A/B evaluation (npm run eval)
  migrations/               Prisma migrations
frontend/   Next.js 14 + Tailwind; calls the API through its own /api/v1 proxy
  e2e/                      Playwright end-to-end tests
ml/         pyBKT fitting pipeline (fit_bkt.py → ml/output/bkt_params.json)
docs/       roadmap, data model, deployment, evaluation
```

## Run it locally

Prerequisites: Node 26 (see `.node-version`), PostgreSQL 15+, and Python 3.12+ only if you want to
re-fit the BKT parameters.

```bash
# 1. Backend
cd backend
cp .env.example .env          # set DATABASE_URL, TEST_DATABASE_URL, JWT_SECRET, SEED_PASSWORD
npm install
npx prisma db migrate --db "$DATABASE_URL" --yes   # or: npm run db:migrate
npm run seed                  # 3 accounts, 20 skills, the diagnostic, 3 courses
npm run seed:demo             # optional: 6 learners with history, a discussion, a report…
npm run dev                   # http://localhost:3000, API docs at /api-docs

# 2. Frontend (another terminal)
cd frontend
cp .env.example .env          # BACKEND_URL=http://localhost:3000
npm install
npm run dev                   # http://localhost:3001
```

Without Supabase keys, uploads are disabled; without `MAIL_API_KEY`, the password-reset link is
printed in the backend log. Everything else works offline.

### Accounts

All seeded accounts use the `SEED_PASSWORD` you set.

| Role | Email |
| --- | --- |
| Admin | `admin@ieltstudy.dev` |
| Instructor | `instructor@ieltstudy.dev` |
| Learner | `learner@ieltstudy.dev` (new) or `linh@demo.ieltstudy.dev` (with history, after `seed:demo`) |

## Tests

```bash
cd backend && npm test                    # unit + integration, against TEST_DATABASE_URL
cd backend && npm run eval                # recommender vs baselines (simulation)
cd frontend && npm test                   # unit
cd frontend && npm run test:e2e           # Playwright; backend running with the seed loaded
                                          # and RATE_LIMIT_DISABLED=1
```

CI (`.github/workflows/ci.yml`) runs all of these, migrates and seeds an empty database, and
builds the Docker image on every push and pull request.

## Re-fitting the BKT parameters

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r ml/requirements.txt
python ml/fit_bkt.py          # writes ml/output/bkt_params.json and backend/src/config/bkt-params.json
# Calibrated on EdNet-KT1 (download it into ml/data/ first, see ml/README.md):
python ml/fit_bkt.py --ednet-kt1 ml/data/EdNet-KT1/KT1 \
                     --ednet-questions ml/data/EdNet-Contents/contents/questions.csv
```

## Third-party services and libraries

| Service / library | Used for |
| --- | --- |
| Supabase (PostgreSQL, Storage) | database; audio and video files |
| Render | backend hosting (Docker) |
| Vercel | frontend hosting |
| Brevo | password-reset email (HTTP API) |
| pyBKT | fitting the BKT parameters offline |
| EdNet-KT1 (Riiid, research data set) | calibrating the simulated learners (not redistributed in this repository) |
| Express, Prisma 8, Joi, helmet, express-rate-limit, Next.js, Tailwind CSS, lucide-react, Playwright, Vitest | see each `package.json` |

Course content in the seed was written for this project.
