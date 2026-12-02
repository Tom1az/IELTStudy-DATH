# Phase 3 — BKT and recommender: decisions and port notes

Owner: Bùi Trung Hải. For group review, per `docs/ROADMAP.md` ("Open decisions", Phase 3 gate).

## 1. Is `mastery_changes` enough for the mastery chart? (due 07/11)

**Yes. No `mastery_history` table is needed.**

`quiz_attempts.mastery_changes` stores, for every finished attempt that has answers, one entry per
skill the attempt touched: `{ skillId, before, after }`. Together with `completed_at` on the same row
that is a full time series per skill: `(completed_at, before, after)`.

- It is already written in the same transaction as the answers (modules/attempts/attempts.service.ts), so it cannot
  disagree with `user_skill_mastery`.
- The series is small (at most 20 skills per attempt) and read per learner, so no JSONB index is needed.
- Limits, and why they do not matter for the MVP: only skills an attempt touched appear (the chart
  draws a line only where a skill was measured); there is no history before the first attempt; and
  a retroactive change of BKT parameters does not rewrite history (correct, history is a record).
- `GET /me/mastery/history[?skillId=]` (new, contract in `openapi.yaml`) returns the series
  so Thái Kiệt can draw the progress chart without a schema change. Nghĩa and Tâm: **nothing to add to
  the merged migration for Phase 3.**

If the group later wants "mastery per day regardless of attempts" or history for skills updated outside
attempts, add `mastery_history` then. Not needed for the report.

## 2. Ranking formula (due 09/11) — proposal: keep, document, tune in the simulation

For a learner, a skill is **weak** when its mastery is below `0.65`. A candidate is a lesson tagged with
at least one weak skill, in an approved course, **not locked** for this learner.

```
need(skill)  = max(0.01, 0.65 − mastery) × (1.25 if the skill was just practised, else 1)
score        = 0.50 · cosine(need, lesson skill weights)
             + 0.25 · (0.65 − mastery_primary) / 0.65          // urgency of the main weak skill
             + 0.20 (remedial lesson) or 0.05 (core lesson)
             + 0.10 if the course level matches the target band (<6 beginner, <7 intermediate, else advanced)
             + 0.08 if the learner is enrolled in the course
             + 0.12 if the main skill was moved by the attempt that triggered this batch
             − 0.35 if the learner already completed the lesson
```

Then take the top 3, one at a time, subtracting `0.15` from a candidate whose main skill is already
chosen (diversity), so three recommendations do not all teach the same skill. Each one stores a rationale
("Recommended because your mastery of 'X' is 0.41, below 0.65").

Why this shape: cosine on the **gap** (not on mastery) is the content-based filter from the proposal;
urgency and the remedial bonus make "weakest skill, with a lesson made for repair" win; the repeat penalty
stops the same lesson coming back after it was finished.

The weights are heuristics, not fitted. They are fixed here so the A/B simulation (Phase 6, `ml/simulate.py`)
can compare "this formula" with sequential and popularity baselines; if the simulation shows a weight is
harmful it is changed once, here, and in `modules/adaptive/recommender.service.ts` (all weights are literals in `generateRows`).

## 3. Rule that unlocks the next module (due 09/11)

Current rule (implemented in `modules/adaptive/gating.service.ts`, `gateCourseLessons`): remedial lessons are always open;
the first core lesson is open; core lesson *N+1* opens when lesson *N* is **completed, or** all of *N*'s skills
are at or above 0.65.

**Proposal: keep it.** The "or" matters:

- "Completed" alone would let a learner click through.
- "Mastered" alone can dead-end: mastery changes only when a quiz is answered, so a learner who finished
  a lesson and has no quiz for its skills could never move on.

Stricter alternative if the group prefers the proposal's wording ("weak scores trigger remedial review
**before** moving forward"): open *N+1* only when *N* is completed **and** (its skills are mastered **or** the
learner has completed a remedial lesson for each still-weak skill). It is about 10 lines in `gateCourseLessons`.
It is not implemented, because the escape hatch ("did the remedial") needs a decision on what counts as done.

## 4. Can learners open remedial lessons outside their enrolled courses? (due 09/11)

Today the recommender may recommend a remedial lesson from a course the learner is not enrolled in
(the card shows `isEnrolled: false`), but `assertCanStudy` answers **403 "Enrol in this course"** when they
open it. That is a dead end in the UI.

**Proposal:** a learner may **read a remedial lesson and take its quiz** in any *approved* course, without
enrolling. Core lessons still need enrolment. Progress on a remedial lesson is recorded as usual (the
enrolment completion rule only counts core lessons).

Not implemented here because it changes `assertCanStudy` in `modules/courses/courses.service.ts` (Nghĩa's area, and Phong's
comment access rule copies it). If approved it is one extra branch: `if (lesson.kind === "remedial" && course.status === "approved") return;`
in the lesson/quiz entry points. Until it is approved, do not demo a recommendation from a course the demo
learner is not enrolled in: seed the demo learner into the courses that hold the remedial lessons.

## 5. What the port changed

| Before (`advanced/`, port 4001) | After (`backend/`) |
| --- | --- |
| `backend/src/services/advanced-client.ts` calls it over HTTP, fails soft | deleted; `modules/adaptive/bkt.service.ts`, `gating.ts`, `recommender.ts`, `learner-lock.ts` are called directly |
| Mastery updated by a second request after the submit commits | `applyAttemptMastery` runs **inside** the `submitAttempt` transaction; a failure rolls the submit back |
| Gates fetched per request from Advanced | `computeCourseLessonGates` in-process |
| Parameters hard-coded in `bkt-params.ts` | `config/bkt-params.json`, written by `ml/fit_bkt.py`, validated at load |
| Prototype endpoints (`/mastery/placement`, `/mastery/attempts/*`, `/progress/me`, `/courses/:id/gates`) | removed: nothing in the frontend called them, and the diagnostic is now a normal submit |
| Own copy of `schema.json` | none; the backend's contract is the only one |

Behaviour that changed on purpose:

- A BKT failure now makes the submit fail (500) instead of being swallowed. The learner can submit again.
- Recommendations are generated right **after** the submit commits and never fail the submit; if they fail,
  `GET /attempts/{id}` or `GET /recommendations` makes them.
- Locking order is always learner lock first, then the attempt row (`modules/attempts/attempts.service.ts`).

Not ported on purpose: `getLearnerGoalAndProgress` (`goalReadinessPercent`, from `/progress/me`). Its
`targetBand / 9` formula has no basis in the proposal and the frontend does not call it.

## 6. Handover to the rest of the group

- **Nghĩa (#10 autosave):** when the time limit closes an attempt with saved answers, those answers must also go
  through `applyAttemptMastery(tx.orm.public, attemptId)` inside the same transaction, after `lockLearner(tx, userId)`.
  Reuse the code path in `submitAttempt`; do not copy it. Rebase on this PR before starting (as planned, 17/11).
- **Phong (#9 stats):** per-skill mean mastery is `SELECT skill_id, AVG(mastery_prob) FROM user_skill_mastery GROUP BY skill_id`.
- **Thái Kiệt (#11):** `/me/mastery`, `/recommendations`, `/recommendations/{id}/click` keep their paths and shapes.
  Locked lessons come from `GET /courses/{id}/lessons` (`locked: true`) as before. Remove the `NotAvailable` fallbacks.
  The Next.js rewrites to port 4001 are gone (`frontend/next.config.mjs`).
- **Tâm:** remove the `advanced` job from `.github/workflows/ci.yml`, the Advanced deploy hook from `cd.yml`, the
  `ieltstudy-advanced` service from `render.yaml`, `ADVANCED_SERVICE_URL` / `ADVANCED_URL` from Render and Vercel,
  and the Advanced rows of `docs/DEPLOYMENT.md`. Add a CI step: `diff ml/output/bkt_params.json backend/src/config/bkt-params.json`.
