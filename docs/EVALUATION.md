# Evaluation (Phase 6)

Numbers from 02/12/2026. Every result here can be reproduced with the commands given, and CI
reruns the simulation (`npm run eval`) on every push.

## 1. BKT parameters (pyBKT, calibrated on EdNet)

`cd backend && python ml/fit_bkt.py --ednet-kt1 … --ednet-questions …` (details in
`backend/ml/README.md`):

1. **EdNet-KT1.** A random sample of 2,000 users is read; per TOEIC part at most 20,000 answers are
   kept (whole users' sequences), which left 1,116 users and 120,909 answers. pyBKT fits each part.
2. **Calibration.** Each part stands in for an IELTS category (parts 1–4 → Listening, 5–6 →
   Writing, 7 → Reading, all parts → Speaking). The assumed parameters in
   `backend/ml/simulation_params.json` are moved halfway towards the category's EdNet values.
3. **Fit.** For each of the 20 micro-skills, 300 simulated learners are generated from those
   parameters (±25 % per learner) and pyBKT fits the skill (EM, 5 restarts, no forgetting).

**EdNet fit per TOEIC part** (values at a bound are the clamp: `pGuess` ≤ 0.40, `pLearn` ≥ 0.01):

| Part | Category | Answers | pInit | pLearn | pGuess | pSlip |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 1 | Listening | 18,330 | 0.275 | 0.027 | 0.400 | 0.184 |
| 2 | Listening | 19,965 | 0.685 | 0.011 | 0.400 | 0.234 |
| 3 | Listening | 17,908 | 0.079 | 0.012 | 0.400 | 0.205 |
| 4 | Listening | 16,046 | 0.100 | 0.041 | 0.303 | 0.284 |
| 5 | Writing | 19,431 | 0.202 | 0.010 | 0.392 | 0.300 |
| 6 | Writing | 19,942 | 0.414 | 0.010 | 0.400 | 0.279 |
| 7 | Reading | 9,287 | 0.246 | 0.010 | 0.400 | 0.211 |

**What it tells us.** A TOEIC part mixes many sub-skills, so for pyBKT one answer says little:
guessing and slipping are high and learning per question is slow; several parts hit the clamp.
After the 50/50 blend, the generating parameters are more cautious than the hand-tuned ones:
`pLearn` about 0.09 instead of 0.15, `pSlip` about 0.17 instead of 0.10, `pGuess` about 0.32
instead of 0.25. The final fit recovers those generating parameters closely (largest gap 0.08 in
`pInit`, 0.03 in the others), which shows the pipeline works; it does not measure IELTS learners.
TOEIC is not IELTS, and the part → category mapping is an assumption to state in the report.

The committed parameters (`backend/src/config/bkt-params.json`) are the EdNet-calibrated ones; the JSON records the per-part and per-category fit under `data.ednet`.

## 2. Recommender vs baselines (simulation)

`cd backend && npm run eval` runs `src/modules/adaptive/simulator.ts` with seed 42, 200 simulated
learners and 40 steps each. The same run is in the product: **Admin → Recommender evaluation**
(`GET /admin/evaluation`), which also shows live click data from the recommendations log.

- **hybrid**: the BKT recommender (ranking formula in `openapi.yaml`, `GET /recommendations`).
- **sequential**: the next lesson in course order.
- **popularity**: the most-taken lessons.

The BKT parameters only change the hybrid strategy's *estimate* of each learner's mastery; the
simulated learners and the two baselines don't use them, which is why only the hybrid row moves.

**With the EdNet-calibrated parameters (committed):**

| Strategy | Normalised learning gain | Precision@3 | MRR | Time used (min, capped) | Reached mastery |
| --- | ---: | ---: | ---: | ---: | ---: |
| hybrid | **0.437** | **0.857** | 0.863 | **459** | 0 % |
| sequential | 0.392 | 0.772 | 0.856 | 800 | 0 % |
| popularity | 0.434 | 0.818 | **0.910** | 580 | 0 % |

**With the hand-tuned parameters (before EdNet), for comparison:**

| Strategy | Normalised learning gain | Precision@3 | MRR | Time used (min, capped) | Reached mastery |
| --- | ---: | ---: | ---: | ---: | ---: |
| hybrid | 0.457 | 0.890 | 0.890 | 450 | 0.5 % |
| sequential | 0.392 | 0.772 | 0.856 | 800 | 0 % |
| popularity | 0.434 | 0.818 | 0.910 | 580 | 0 % |

Compared with the targets in `specs.md`:

| Target | EdNet-calibrated (committed) | Hand-tuned |
| --- | --- | --- |
| Learning gain ≥ 15 % over sequential | (0.437 − 0.392) / 0.392 = **+11.5 % — not met** | +16.6 % — met |
| Time 20–30 % shorter than sequential | 459 vs 800 = **−42.6 % — met** | −43.8 % — met |
| Precision@3 and MRR | P@3 0.857 (sequential 0.772); MRR 0.863 (popularity 0.910) | P@3 0.890; MRR 0.890 |

**Analysis to state in the report:**

- With EdNet-like evidence (more guessing and slipping), each answer moves the BKT estimate less,
  so the recommender targets weak skills less precisely: the gain over the sequential curriculum
  drops from +16.6 % to +11.5 %, below the 15 % target, and hybrid is now level with popularity on
  gain (0.437 vs 0.434). It still beats both baselines on Precision@3 and study time. The
  parameters were not tuned to reach the target.
- The simulated learners follow the same BKT model the recommender uses, which favours it.
- "Time" is capped at 40 steps, so it measures pace, not real time to full mastery; within the cap
  no simulated learner reaches mastery in every skill.
- Popularity has the highest MRR because the most popular lessons often hit a weak skill first.
- Ways to close the gap: real platform answers (`--responses`) instead of TOEIC data, more
  remedial lessons per weak skill, or more questions per skill in each quiz (more evidence).

## 3. Latency

`backend/src/modules/adaptive/recommendations.latency.integration.test.ts` sends 60 requests to
`GET /api/v1/recommendations` through the real app and Postgres. The data set is the size of
the seed (20 skills, 3 courses, 21 lessons). Half the requests also generate and save a new
batch, which is the slower path.

| p50 | p95 | Target |
| --- | --- | --- |
| 5.2 ms | 6.8 ms | p95 < 300 ms ✔ |

These numbers are from a local Postgres. On Render's free plan, add network time to Supabase.
The first request after the service wakes takes about a minute.

## 4. Tests

| Suite | Count | Command |
| --- | --- | --- |
| Backend unit + integration (real Postgres) | 284 tests, 31 files | `cd backend && npm test` |
| Frontend unit | 24 tests, 4 files | `cd frontend && npm test` |
| End-to-end (Playwright, desktop + mobile) | 14 tests | `cd frontend && npm run test:e2e` (backend running, seed loaded, `RATE_LIMIT_DISABLED=1`) |

CI also migrates an empty database and runs the seed, so every migration is checked from scratch.
