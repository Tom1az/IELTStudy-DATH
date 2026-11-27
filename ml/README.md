# ml/ — offline BKT calibration

Fits one BKT model per micro-skill with [pyBKT](https://github.com/CAHLR/pyBKT) and exports the parameters.
Nothing here runs in production: the backend only reads the exported JSON.

```
ml/
  fit_bkt.py          the fit (this README)
  requirements.txt    pyBKT, pandas, numpy
  output/
    bkt_params.json   source of truth, committed
```

The backend loads `backend/src/config/bkt-params.json`, a **copy** of `ml/output/bkt_params.json`. Docker builds only
`backend/`, so it cannot read `../ml` at run time. `--copy-to` writes both; CI should `diff` them.

## Run

```bash
cd ml
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt

# 1. Check the pipeline on data with known answers (prints the error against the true parameters)
python fit_bkt.py --source synthetic --out /tmp/bkt_synthetic.json

# 2. Real fit, then copy into the backend
python fit_bkt.py --source ednet --ednet-dir /data/EdNet/KT1 --questions /data/EdNet/contents/questions.csv \
  --copy-to ../backend/src/config/bkt-params.json
```

`--source csv --csv responses.csv` takes our own logs: columns `user_id, skill_name, correct[, order_id]`, where
`skill_name` is a `skill_code` (e.g. `W_INVERSION`) and `correct` is 0/1, in answer order per student. Export from Postgres with:

```sql
SELECT a.user_id, s.skill_code AS skill_name, r.is_correct::int AS correct
FROM question_responses r
JOIN quiz_attempts a   ON a.attempt_id = r.attempt_id
JOIN question_skills qs ON qs.question_id = r.question_id
JOIN skills s           ON s.skill_id = qs.skill_id
ORDER BY a.user_id, a.completed_at, r.attempt_order;
```

## What the output means

| Field in JSON | pyBKT name | Meaning |
| --- | --- | --- |
| `pInit` | prior | P(knows the skill before the first answer). Also the cold-start value for a skill the diagnostic did not test |
| `pLearn` | learns | P(learns it after an answer) |
| `pSlip` | slips | P(wrong although known) |
| `pGuess` | guesses | P(right although not known) |
| `pForget` | forgets | 0 unless `--forgets` is passed |

A fit is **replaced by the previous values** (and listed under `warnings`) when it is degenerate: guess or slip above 0.5,
learn near 0, or fewer than `--min-students` students (default 30). The backend applies the same rules again when it loads the file.

## Be honest about the data (for the report)

- **EdNet is TOEIC.** Its seven parts are mapped to our skill families (`EDNET_PART_TO_SKILLS`) and a question's first tag
  picks one skill in the family. The fit gives realistic guess / slip / learn **rates per family**; it does not
  measure our individual micro-skills. State it as "calibrated on EdNet", not "validated on IELTS".
- **Speaking has no EdNet counterpart.** `S_*` keep their hand-tuned values (they are not in `fittedSkills`).
- Real IELTStudy logs replace EdNet as soon as there are enough of them (`--source csv`).
