# IELTStudy — Project Roadmap

Source of truth for project progress. Tick each task as it lands. A phase ends at its **Gate**, which needs approval before the next phase starts.
Shared mirror for the team: https://claude.ai/artifact/3b61Q33D5viLAdrYKdKATs

## Context

IELTStudy is an adaptive IELTS platform (see `specs.md`). A 30-question diagnostic seeds per-skill BKT mastery. Any skill below 0.65 triggers remedial lessons in under 300 ms (`GET /api/v1/recommendations`). Roles: Learner, Instructor, Admin.

**Stack:** Next.js + Tailwind (Vercel) · Express + TypeScript REST API with JWT/RBAC (Docker) · PostgreSQL + Storage on Supabase · offline pyBKT pipeline exporting JSON parameters to Node. Team of 6, weeks 39–50, interim milestone week 44.

## Decisions

| Topic | Choice | Status | Needed by |
| --- | --- | --- | --- |
| Repo layout | Monorepo: `backend/` (with the pyBKT fitting in `backend/ml/`), `frontend/`, `docs/` | Decided (`ml/` moved into `backend/` on 2026-12-02) | Phase 0 |
| Backend language | TypeScript (strict, run natively by Node ≥ 26.8.2, which also ships the `Temporal` API Prisma 8 timestamps need; `tsc --noEmit` to check) | Decided | Phase 0 |
| API docs | Swagger: contract-first `openapi.yaml`, served at `/api-docs`; frontend mocks with Prism | Decided | Phase 0 |
| ORM | Keep Prisma 8 contract API (pinned: orm-postgres rc.17, CLI rc.22) | Decided | Phase 0 |
| Module unit | A lesson is a module: courses are ordered `core` lessons, gated one by one | Decided | Phase 1 |
| Remedial content | `lessons.kind = remedial`: outside the gated sequence, reached only through recommendations | Decided | Phase 1 |
| Course editing after approval | Approved courses are locked; the instructor withdraws to draft, edits and resubmits | Decided | Phase 2 |
| Auth tokens | JWT in the response body, 1 day, no refresh token; the user is reloaded from the database on every request | Decided | Phase 2 |
| Mock-test media | The Cambridge recordings and pictures are committed with the other seed media instead of linked on Google Drive, so the tests don't depend on one person's Drive. They are copyrighted: keep the repository private, or remove `frontend/public/media/seed/mock-tests/` before making it public | Decided (2026-12-11) | Backlog |
| Seed media | The seed courses' recordings and videos are committed under `frontend/public/media/seed/` (about 23 MB) and served by the frontend; their passages use `seed/...` paths, which the backend turns into `/media/...` URLs instead of signing them | Decided (2026-12-11) | Backlog |
| Public catalog | Guests may read the approved catalog without logging in: `GET /courses`, `GET /courses/{id}`, its lesson outline (no content) and `GET /skills`. A token, if sent, must be valid. Enrolling, lessons and quizzes still need an account | Decided (2026-12-11) | Backlog |
| Practice quizzes | Need a lesson (API rule), so they follow the lesson's access and lock rules | Decided | Phase 2 |
| Recommender ranking | Keep the hybrid score from `advanced/`: `0.50·cos(need, tags) + 0.25·urgency + kind bonus (remedial 0.20, core 0.05) + level 0.10 + enrolled 0.08 + post-quiz 0.12 − 0.35 if completed`, top 3 with a −0.15 same-skill penalty (full text in `openapi.yaml`, `GET /recommendations`) | Decided (2026-11-24) | Phase 3 |
| Unlock rule | The next core lesson opens when the previous core lesson is completed **or** all its skills reach mastery ≥ 0.65. The first core lesson and remedial lessons are always open | Decided (2026-11-24) | Phase 3 |
| Remedial access | A remedial lesson (and its quizzes) of an approved course is open to every learner without enrolling. Core lessons still need an enrolment, so the recommender only suggests core lessons from enrolled courses | Decided (2026-11-24) | Phase 3 |
| BKT parameters | Fitted with pyBKT on simulated response sequences (plus any real responses in the database), per skill, into `backend/src/config/bkt-params.json`; the backend falls back to its defaults for a missing skill | Decided (2026-11-24) | Phase 3 |
| Mastery history | No `mastery_history` table: `quiz_attempts.mastery_changes` (before/after per skill) plus `completed_at` already give the progression over time | Decided (2026-11-24) | Phase 3 |
| Autosave storage | `quiz_attempts.draft_answers` (jsonb: questionId → answer + savedAt) and `draft_saved_at`. Submit and time-up grade from it; `question_responses` still only holds submitted answers | Decided (2026-11-24) | Backlog |
| Backlog API shapes | Follow the shapes the frontend already calls (`/instructor/submissions…`, `{ token, password }` for reset, `{ entries }` for the audit log) | Decided (2026-11-24) | Backlog |
| List paging | `q`, `page`, `pageSize` (default 20, max 100, 400 above) with `{ page, pageSize, total, totalPages }` next to the list | Decided (2026-11-24) | Backlog |
| UI design | Figma file "DATH": sidebar learner layout, Plus Jakarta Sans, palette Celtic Blue / Ivory / Drab Dark Brown / Vanilla, Tea Green used sparingly (`docs/archive/phase-4-frontend.md`) | Decided | Phase 4 |

## Phase 0 — Harness and repo foundation (~1 day)

- [x] Export the plan: `docs/ROADMAP.md` plus the shared doc
- [x] Root `CLAUDE.md`: product summary, roles, folder map, conventions, commands, hard rules
- [x] `.claude/settings.json`: allow `npm run *` and git read commands; ask for commit and migrations; deny push, `.env*` and `rm -rf`; Prettier hook
- [x] Fix `.gitignore` (stop excluding `package.json` and lockfiles)
- [x] Move to monorepo with `git mv`: `backend/`, `frontend/`, `ml/`, `docs/`
- [x] `backend/package.json` + `tsconfig.json` (strict, NodeNext); scripts `dev`, `start`, `typecheck`, `test`, `lint`
- [x] Port backend to TypeScript (Node native type stripping): `req.value`/`req.user` typings, `validator.ts`
- [x] Fix existing bugs (`idSchema`, user controller leaking password and accepting `hashedPass`, `db.sql` comma)
- [x] Remove cart, product and order code (moved here from Phase 2)
- [x] Swagger UI at `/api-docs` from `backend/src/docs/openapi.yaml`
- [x] **Gate:** server starts, typecheck passes, Swagger renders, `GET /api/v1/users` returns 200 against a real DB (all verified)

## Phase 1 — Data model (spec week 40)

- [x] Users (role, target_band), Courses (status, review_feedback), Lessons, PassagesMedia
- [x] Skills, Questions (JSONB options), QuestionSkills (Q-matrix with weight)
- [x] Quizzes, QuizQuestions, QuizAttempts, QuestionResponses
- [x] UserSkillMastery, Enrollments, LessonProgress, Recommendations log
- [x] Indexes: `(user_id, skill_id)`, `(attempt_id)`, JSONB GIN
- [x] Seed: skill taxonomy, 30-question diagnostic, 3 courses
- [x] LessonSkills (skill tags on lessons, for remediation); design notes in `docs/ERD.md`
- [x] **Gate:** ERD reviewed, schema frozen (`docs/ERD.md`, baseline migration `backend/migrations/app/20261023T1815_init/`)

## Phase 2 — Core backend APIs (spec weeks 41–43)

- [x] OpenAPI contract written first for each module (`backend/src/docs/openapi.yaml` v0.2.0; plan and outcome in `docs/archive/phase-2-core-apis.md`)
- [x] **Gate:** API contract approved (v0.2.0, 2026-10-24)
- [x] Auth: register, login, JWT, `authenticate`, `authorize(...roles)`, `GET`/`PATCH /me`; tests run against `TEST_DATABASE_URL` (plan and outcome in `docs/archive/phase-2-core-apis.md`)
- [x] Courses, lessons and media: instructor CRUD, submit for review, admin approve/reject with feedback, learner enroll, lesson progress, passages (plan and outcome in `docs/archive/phase-2-core-apis.md`)
- [x] Uploads via Supabase Storage signed URLs (plan and outcome in `docs/archive/phase-2-core-apis.md`)
- [x] Questions and quizzes with skill tagging (plan and outcome in `docs/archive/phase-2-core-apis.md`)
- [x] Attempts: start, submit, score, log responses (plan and outcome in `docs/archive/phase-2-core-apis.md`)
- [x] Admin: roles and usage stats (plan and outcome in `docs/archive/phase-2-core-apis.md`)

## Phase 3 — BKT and recommender

Ported into the backend on 2026-11-24 (`advanced/` removed): BKT, the recommender and gating run in the API, and the mastery update happens inside the submit transaction.

- [x] `backend/ml/`: fit pyBKT parameters → `backend/src/config/bkt-params.json` (`ml/fit_bkt.py`, simulated + optional real responses)
- [x] `modules/adaptive/bkt.service.ts`: per-response update, Q-matrix weighted split, upsert mastery inside the submit transaction
- [x] Diagnostic sets the starting mastery (cold start: unmeasured skills take their category's average)
- [x] `modules/adaptive/recommender.service.ts`: mastery below 0.65 → tagged lessons, ranked, with a rationale
- [x] `GET /api/v1/recommendations` + module gating (`modules/adaptive/gating.service.ts`, `GET /courses/{id}/gates`)
- [x] Latency test: p95 under 300 ms (`recommendations.latency.integration.test.ts`: p95 ≈ 7 ms locally)
- [x] **Gate:** ranking formula, unlock rule and remedial-lesson access approved (2026-11-24, see Decisions)

## Phase 4 — Frontend (parallel, against Prism mocks)

- [ ] **Gate:** Figma or wireframes approved
- [x] Auth pages (plan and outcome in `docs/archive/phase-4-frontend.md`)
- [ ] Learner: onboarding, diagnostic, dashboard (radar chart, next best step), lesson viewer, quiz player, post-quiz review
- [x] Instructor Studio: course/lesson/media editor, question authoring with skill tags (plan and outcome in `docs/archive/phase-4-frontend.md`)
- [x] Admin panel: review queue, user roles, stats (plan and outcome in `docs/archive/phase-4-frontend.md`)

## Phase 5 — Interim milestone (week 44)

- [ ] End-to-end demo: register → diagnostic → dashboard → quiz → recommendation
- [ ] Interim report

## Phase 6 — Evaluation (spec weeks 45–48)

- [x] Simulation: BKT recommender vs. sequential curriculum vs. popularity baseline (`backend/src/modules/adaptive/simulator.ts`, `npm run eval`, run in CI)
- [x] Report learning gain (target ≥ 15%), Precision@3, MRR, time-to-mastery (target 20–30% less): `docs/EVALUATION.md` (EdNet-calibrated: +11.5 % gain, below the 15 % target; P@3 0.857; −42.6 % time. Hand-tuned: +16.6 %)

## Phase 7 — Hardening and deployment (spec weeks 49–50)

- [x] Dockerfile, GitHub Actions CI, Vercel deploy; staging from `develop` (`cd-staging.yml`, `ieltstudy-backend-staging`); CI migrates a blank database and seeds it
- [x] helmet, CORS, rate limiting (`shared/middlewares/security.ts`: login 10/15 min, forgot 5/h, reset 10/h per IP)
- [ ] `/security-review`
- [x] Demo seed data (`npm run seed:demo`: three roles, see `docs/DEPLOYMENT.md`)
- [ ] Final report

## Backlog (after the interim report, not yet scheduled into a phase)

Required by the course brief (`proposal_VI.md`) but not built yet. Plan each item before starting, and add it to `specs.md` first if the spec does not mention it.

- [x] Server-side search and pagination (brief §4.2). Done 2026-11-24: `shared/pagination.ts`, `q`/`page`/`pageSize` on `/courses` (also matches lesson titles), `/admin/users`, `/admin/courses`, `/me/attempts` (+ `status`); the frontend pages through the API. Today no endpoint paginates: `GET /courses` has only `?level=`, and search and paging run in the frontend over the full list (`frontend/src/app/(site)/courses/page.tsx`). Add `?q=&page=&pageSize=` to `GET /courses`, then `/admin/users`, `/admin/courses` and `/me/attempts`. Responses gain `page`, `totalPages` and `total`. Contract first in `openapi.yaml`, tests, no schema change. Then drop the client-side paging.
- [x] Leave a course (brief §4.3). Done 2026-11-29: `DELETE /courses/{courseId}/enroll` returns 204 in one statement (learner only, 404 when not enrolled), `lesson_progress` is kept. Original plan: `DELETE /courses/{courseId}/enroll`, learner only, only when enrolled. Today `/courses/{courseId}/enroll` has only `POST`. No schema change (delete the `enrollments` row). Decide first whether lesson progress is kept. Add a "Leave" button on the course page.
- [x] Password recovery (brief §4.1). Done 2026-11-24: `POST /auth/forgot-password` and `/auth/reset-password`, SHA-256 token hashes valid 30 minutes, `password_changed_at` logs out older tokens, Brevo mail (logged in development). request and reset endpoints, and wire the existing `/forgot-password` and `/reset-password` pages (5-line placeholders today). Needs a table for reset tokens (schema change, needs approval) and a way to send email (log the token in development; pick a mail service for deployment).
- [x] Instructor review of attempts (brief §4.4). Done 2026-11-24: `/instructor/submissions…`, `/instructor/learners`, `GET /attempts/{id}/feedback`, `attempt_feedback`, the learner is notified. the instructor lists learners' attempts on their quizzes, grades and writes feedback. Needs a feedback column or table (schema change). Wire `/instructor/grading` and `/instructor/learners`, which are placeholders today.
- [x] Lesson discussion or Q&A (brief §4.5). Done 2026-11-24: `lesson_comments`, `GET/POST /lessons/{id}/comments`, `PATCH/DELETE /comments/{id}`, soft delete, one level of replies; the discussion block on the lesson page. new table for comments (schema change), endpoints, and a UI on the lesson page.
- [x] Notifications (brief §4.5). Done 2026-11-24: `notifications`, `notify()` in the triggering transaction (course approved/rejected, new lessons, feedback, replies, handled reports), `/notifications` and the header bell. new table (schema change). Create one when a course is approved or rejected, when new content is published, and when a result or feedback is ready. Wire `/notifications`, a placeholder today.
- [x] Report inappropriate content (brief §4.5). Done 2026-11-24: `content_reports`, `POST /reports`, `/admin/reports` (resolve, dismiss, remove a comment), report buttons on comments, lessons and reviewed questions. new table (schema change), a report button on comments and content, and the admin handling page `/admin/reports` (placeholder today).
- [x] Admin audit log (brief §4.6). Done 2026-11-24: `admin_audit_logs` written in the same transaction as role changes, (de)activations and course approve/reject/archive; `GET /admin/audit`. new table (schema change), written when an admin changes a role, deactivates a user, or approves, rejects or archives a course. Wire `/admin/audit` (placeholder today).
- [x] Admin reports (brief §4.6). Done 2026-11-24: `GET /admin/stats` adds `completion` (per approved course and average) and `learning` (score, mastery per category and skill); shown on `/admin`. check that `GET /admin/stats` covers enrolments, completion rate and learning results; add what is missing.
- [x] Autosave answers while a quiz is open (done 2026-11-24: `PUT`/`GET /attempts/{id}/answers`, `quiz_attempts.draft_answers`; the time limit grades the answers saved before the deadline): the time limit now closes an unsubmitted attempt with score 0 and cannot tell when answers were given (`docs/archive/phase-2-core-apis.md`, "Server-side quiz time limit"). Needs a column or table (schema change).
- [x] BKT and recommender integration into the core app (done 2026-11-24): the existing Phase 3 tasks cover it. Port or adapt `advanced/` to the Prisma schema and JWT, add `mastery_history` if needed, and call it from `submitAttempt`.
  - **Decision (2026-11-01):** until the interim report, BKT and the recommender stay in `advanced/`, a separate service on port 4001 that shares the database and `JWT_SECRET`, and the backend calls it through `services/advanced-client.ts` (fails soft). After the interim, port it into `backend/src/services/` (`bkt.ts`, `recommender.ts`, `gating.ts`) and run the mastery update inside the submit transaction. Why: one Prisma schema instead of a copy, no duplicated auth/JWT code, an atomic update, no extra HTTP hop, one server to deploy, and a failure is visible instead of swallowed. When ported, remove `ADVANCED_SERVICE_URL` and `advanced-client.ts`, and add the code to the backend tests and CI. Mention this as a known limitation and planned step in the interim report.

Several items need schema changes. Send them to the owner as one combined proposal, so there is one migration (`backend/CLAUDE.md`: schema changes need approval).

## Review against the course brief (2026-11-24)

Checked the code against `proposal_VI.pdf` (brief) and `IELTStudyProposal.pdf` (our proposal):

- [x] Deadline notification (brief §4.5): an attempt the time limit closes notifies the learner (`attempt.time_up`)
- [x] Entry requirements on the course page (brief §4.2): band range, entry level and goal per level
- [x] Observability (brief §7): `GET /health` with a database check; Render's health check uses it
- [x] Advanced-component evidence in the product: `/admin/evaluation` (simulation + live click data)
- [x] Installation guide (brief §8.4): root `README.md`, with the third-party services used (brief §6)
- [x] Fixed: `server.ts` imported the dev-only `temporal-polyfill`, so the production image could not start
- [x] Fixed: rate limits keyed on the proxy's address in production (`TRUST_PROXY`, per address and email)
- [x] Removed: `advanced/` leftovers, the root `package.json`, unused placeholder pages and dead "not available" branches
- [x] EdNet calibration in `backend/ml/fit_bkt.py` (`--ednet-kt1`, `--ednet-questions`), as the proposal plans; tested on a synthetic data set in the EdNet-KT1 layout
- [x] EdNet-calibrated fit run on EdNet-KT1 (1,116 users, 120,909 answers) and committed; results and the learning-gain shortfall in `docs/EVALUATION.md`
- [ ] Disclose AI assistance in the final report (brief §6)

## Restructure (2026-12-02)

- [x] Repaired the `develop` merges: the API did not start (duplicate declaration in the audit service), the typecheck failed in backend and frontend, and the frontend rendered mock copies of features next to the real ones
- [x] Backend organised by feature: `src/modules/<feature>/` (routes, schemas, controller, service, tests) and `src/shared/`
- [x] One adaptive router and controller; request schemas next to their routes; BKT and recommender code split into named steps
- [x] Frontend components grouped like the modules (`learning/`, `community/`); mock data removed
- [x] Old planning documents moved to `docs/archive/`; the mock database dump removed (`npm run seed:demo` replaces it)
- [x] READMEs rewritten (root, backend, frontend, ml)
- [x] `ml/` moved to `backend/ml/`, since it only serves the adaptive module; it writes `src/config/bkt-params.json` directly, so the second copy and its CI check are gone

## Real IELTS mock tests (2026-12-04)

- [x] Minh Tâm's four mock tests (branch `dev/minhtam/mockTest`, a database dump) moved into the seed as approved courses: Reading (3 passages, 38 questions), Listening (4 parts, 29 questions), Writing (Task 1 and 2) and Speaking (Parts 1–3); `npm run seed:mock-tests` adds them to an existing database
- [x] Cleaned on the way: the archived duplicate course and 58 duplicate questions dropped; blanks written as `______` so the quiz player puts the input in place; "Choose TWO" questions marked Y/N per option so the order of the two answers no longer matters; OCR slips fixed ("Al" → "AI"); one wrong explanation and a cut-off option corrected
- [x] Recording and picture links (Google Drive) are clickable on lesson pages and in the quiz passage pane
- [ ] Writing and Speaking are prompts only: the platform has no essay or speaking question type
- [x] Source credited (README, course descriptions, report): Cambridge IELTS 18 Academic. The recordings are the book's tracks 05–08 (Test 2)
- [ ] Tâm to confirm which test of the book the Reading, Writing and Speaking parts come from

## Public catalog (2026-12-11)

- [x] Guests browse the approved courses and their lesson outlines; "Enroll" sends them to sign-up first (`optionalAuthenticate` in `shared/middlewares/auth.ts`)
- [x] Drafts, pending and rejected courses stay hidden from guests (404), and lesson content, enrolment and quizzes still need an account
- [x] Backend integration tests and the E2E guest test cover it

## Content quality and media (2026-12-11)

- [x] AI-written questions reviewed: error-identification items show their sentence, answer letters are balanced (was 22 of 27 "B"), every question has an explanation, gap fills accept common variants
- [x] Recordings for the placement test and the Foundations quiz, 7 lesson practice recordings, 10 lesson videos: synthetic speech (Piper) generated from `seed-media.ts`, checked with Whisper (`backend/media-gen/`)
- [x] `seed/` media paths are served by the frontend (`frontend/public/media/seed/`), not Supabase Storage
- [x] Quiz player plays the real file with an exact time bar, seeking and pause/resume; the browser-speech fallback resumes from the last word
- [x] Mock-test Drive recordings, maps and charts play inside the page (Drive preview)
- [x] `npm run seed:sync-content` updates older databases without losing history
- [x] The mock tests' four recordings and two pictures moved from Google Drive into `frontend/public/media/seed/mock-tests/` (2026-12-11): they play in the app's own player and no longer depend on anyone's Drive

## Verification

| Phase | Done when |
| --- | --- |
| 0 | In `backend/`, `npm install && npm run typecheck && npm run dev` runs clean; `GET /` returns 200; `/api-docs` renders; user routes still work |
| 1 | `prisma contract emit` succeeds; migration applies to a fresh Postgres; seed runs |
| 2 | supertest suites pass: auth/RBAC (403 on wrong role), course review flow, attempt submission; manual run against Swagger |
| 3 | BKT unit tests match hand-computed values; a failed quiz drops a skill below 0.65 and a recommendation appears; p95 latency under 300 ms |
| 4–7 | Each role's flow works in the browser; CI green; staging URL live |
