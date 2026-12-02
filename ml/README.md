# ml/ — offline BKT calibration

Offline pipeline. Use the repo-root virtualenv:

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r ml/requirements.txt
```

## BKT parameters (Phase 3)

```bash
python ml/fit_bkt.py                       # simulated learners only
python ml/fit_bkt.py --responses real.csv  # plus real responses exported from Postgres
```

Writes `ml/output/bkt_params.json`: per skill `pInit`, `pLearn`, `pGuess`, `pSlip`, `pForget`
(forgetting is not fitted, so it is 0), keyed by `skills.skill_code`. The script also writes an identical
`backend/src/config/bkt-params.json`, which the backend reads at start-up
(`backend/src/modules/adaptive/bkt-params.ts`; the Docker image only contains `backend/`). CI checks the two
files match. A skill missing from it uses `defaults`. Commit both after re-fitting.

**Data.** The platform has too few real answers to fit 20 skills, so each skill gets 300 simulated
learners who follow standard BKT with the assumed parameters in `simulation_params.json`
(optionally calibrated on EdNet, below; jittered
±25 % per learner) and answer 6–20 questions. Real responses, when exported (the SQL is in the
docstring of `fit_bkt.py`), are added to the same skill's data. pyBKT fits each skill with EM
(5 restarts) and the results are clamped to plausible ranges (guess ≤ 0.4, slip ≤ 0.3), so a
degenerate fit can't invert the model.

**EdNet calibration.** As the proposal plans, the simulation can be calibrated on EdNet-KT1
(TOEIC learners' answer logs, Riiid; https://github.com/riiid/ednet):

1. Download **EdNet-KT1** and **EdNet-Contents** from the links in that repository's README and
   unzip them under `ml/data/` (git-ignored; KT1 has one CSV per user, about 780,000 files).
2. Run:
   ```bash
   python ml/fit_bkt.py --ednet-kt1 ml/data/EdNet-KT1/KT1 \
                        --ednet-questions ml/data/EdNet-Contents/contents/questions.csv
   ```
   Add `--no-write` first to look at the results without changing the committed parameters.

pyBKT fits one model per TOEIC part on a sample of users (`--ednet-users`, 2000 by default; at most
`--ednet-max-rows` answers per part, 20,000 by default, to bound the run time). Parts stand in for
IELTS categories: 1–4 → Listening, 5–6 (grammar, vocabulary, text completion) → Writing, 7 → Reading;
Speaking has no TOEIC counterpart and takes the mean of all parts. Each skill's simulated learners
are then generated from `(1 − w)·assumed + w·EdNet category` (`--ednet-weight`, 0.5). The output
JSON keeps the EdNet fit per part and per category under `data.ednet`. TOEIC is not IELTS, so EdNet
calibrates the simulation rather than replacing it; say so in the report.

**Compatibility.** pyBKT 1.4.3 predates scikit-learn 1.9 and NumPy 2.4; `fit_bkt.py` works around
both at import time (see `_import_pybkt`), so no package in `site-packages` is edited.

## Evaluation (Phase 6)

`backend/src/modules/adaptive/simulator.ts` (moved from `advanced/`) compares the BKT recommender with a
sequential curriculum and a popularity baseline: `cd backend && npm run eval`.
