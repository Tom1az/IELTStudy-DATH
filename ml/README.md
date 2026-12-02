# IELTStudy — ML (BKT parameters)

The backend's Bayesian Knowledge Tracing needs four numbers per micro-skill. This folder fits them
**offline** with [pyBKT](https://github.com/CAHLR/pyBKT) and exports them as JSON for the API.

| Parameter | Meaning |
| --- | --- |
| `pInit` | Chance the learner already knows the skill before any evidence |
| `pLearn` | Chance of learning it from one practice opportunity |
| `pGuess` | Chance of a right answer without knowing it |
| `pSlip` | Chance of a wrong answer although knowing it |

`pForget` is not fitted and stays 0.

## Files

| File | What it is |
| --- | --- |
| `fit_bkt.py` | The fitting script |
| `simulation_params.json` | Assumed starting parameters per skill, used to generate simulated learners |
| `output/bkt_params.json` | The result. The script writes an identical copy to `backend/src/config/bkt-params.json`, which the API reads (the API's Docker image only contains `backend/`); CI checks the two match |
| `requirements.txt` | Python packages |
| `data/` | Downloaded data sets (EdNet), not committed |

## Run it

```bash
python3 -m venv .venv && source .venv/bin/activate     # from the repository root
pip install -r ml/requirements.txt

python ml/fit_bkt.py                                   # simulated learners only
python ml/fit_bkt.py --ednet-kt1 ml/data/EdNet-KT1/KT1 \
                     --ednet-questions ml/data/EdNet-Contents/contents/questions.csv
                                                       # calibrated on EdNet (recommended)
python ml/fit_bkt.py ... --no-write                    # only print, change no file
python ml/fit_bkt.py --responses real.csv              # add real answers from the database
```

After re-fitting, commit **both** JSON files, then run `cd backend && npm run eval` to see the
effect on the recommender.

## How the fit works

The platform does not have enough real answers yet to fit 20 skills, so:

1. **Calibrate on EdNet (optional, recommended).** EdNet-KT1 is a public log of TOEIC learners'
   answers (Riiid). The script reads a random sample of users (`--ednet-users`, default 2000),
   marks each answer right or wrong, and fits pyBKT once per TOEIC part. Each part stands in for
   an IELTS skill category:

   | TOEIC part | Tests | Calibrates |
   | --- | --- | --- |
   | 1–4 | photos, question-response, conversations, talks | Listening skills |
   | 5–6 | grammar and vocabulary in sentences and texts | Writing skills (our writing questions are error recognition and cohesion) |
   | 7 | reading comprehension | Reading skills |
   | all parts | — | Speaking skills (TOEIC has no speaking part) |

   The assumed parameters are then moved halfway towards EdNet's (`--ednet-weight`, 0.5):
   `parameter = 0.5 × assumed + 0.5 × EdNet`.

2. **Simulate learners.** For each skill, 300 simulated learners answer 6–20 questions following
   BKT with those parameters (each learner's values vary by up to ±25 %).
3. **Fit.** pyBKT fits each skill on its simulated answers (plus real answers, if given). The
   results are kept in sensible ranges (guess ≤ 0.4, slip ≤ 0.3) so a bad fit can't turn the
   model upside down.

The output JSON records how it was made under `data` (including EdNet's fit per part and per
category), so the report can quote it. TOEIC is not IELTS: EdNet shapes the simulated learners,
it does not measure IELTS learners. Results: [`../docs/EVALUATION.md`](../docs/EVALUATION.md).

## Getting EdNet

Download **EdNet-KT1** and **EdNet-Contents** from the links in
<https://github.com/riiid/ednet> and unzip them so you have `ml/data/EdNet-KT1/KT1/u*.csv` (about
780,000 files) and `ml/data/EdNet-Contents/contents/questions.csv`.

## Compatibility note

pyBKT 1.4.3 is older than scikit-learn 1.9 and NumPy 2.4. `fit_bkt.py` works around both when it
imports pyBKT (`_import_pybkt`), so nothing in `site-packages` has to be edited.
