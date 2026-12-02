"""Fit per-skill BKT parameters with pyBKT and export them for the Node backend.

    source .venv/bin/activate
    python ml/fit_bkt.py                       # simulated learners only
    python ml/fit_bkt.py --responses real.csv  # plus real responses exported from Postgres
    python ml/fit_bkt.py --ednet-kt1 ml/data/EdNet-KT1/KT1 \
                         --ednet-questions ml/data/EdNet-Contents/contents/questions.csv
                                               # calibrate the simulation on EdNet first
    python ml/fit_bkt.py ... --no-write        # print the results, change no file

Output: ml/output/bkt_params.json, copied to backend/src/config/bkt-params.json, which
backend/src/modules/adaptive/bkt-params.ts reads.

Data
----
The platform has too few real answers to fit 20 skills, so each skill gets a cohort of simulated
learners. A simulated learner follows standard BKT with the assumed parameters in
simulation_params.json, each jittered per learner (so the cohort isn't uniform), and answers 6-20
questions on that skill. Real responses, when given, are appended to the same skill's data, so
they pull the fit towards what learners really did.

EdNet calibration (optional)
----------------------------
EdNet-KT1 (Choi et al., 2020; https://github.com/riiid/ednet) logs TOEIC learners' answers: one CSV
per user (timestamp, solving_id, question_id, user_answer, elapsed_time) and
contents/questions.csv (question_id, ..., correct_answer, part, tags, ...). TOEIC is not IELTS and
its tags are not our micro-skills, so EdNet does not replace our data; it calibrates the
simulation, as the proposal plans:

1. A random sample of users (--ednet-users) is read; each answer is right when it equals the
   question's correct_answer. pyBKT fits one model per TOEIC part.
2. Each part stands in for the IELTS skill category it tests (EDNET_PART_CATEGORY): parts 1-4
   (photos, question-response, conversations, talks) for Listening, parts 5-6 (incomplete
   sentences, text completion: grammar, vocabulary and cohesion) for Writing, whose questions are
   error recognition and cohesion, and part 7 (reading comprehension) for Reading. Speaking has no
   TOEIC counterpart and takes the mean over all parts. A category's parameters are the means of
   its parts, weighted by their number of answers.
3. The parameters that generate a skill's simulated learners become
   (1 - w) * assumed + w * EdNet category, with w = --ednet-weight (0.5 by default).

The output records the EdNet fit per part and per category, so the report can show both.

The real-response CSV has the columns user_id, skill_code, attempt_id, attempt_order, correct (0/1).
Export it with (one row per question-skill tag):

    \\copy (SELECT a.user_id, s.skill_code, r.attempt_id, r.attempt_order, r.is_correct::int AS correct
            FROM question_responses r
            JOIN quiz_attempts a ON a.attempt_id = r.attempt_id
            JOIN question_skills qs ON qs.question_id = r.question_id
            JOIN skills s ON s.skill_id = qs.skill_id
            ORDER BY a.user_id, r.attempt_id, r.attempt_order) TO 'real.csv' CSV HEADER
"""

from __future__ import annotations

import argparse
import json
import warnings
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import pandas as pd


def _import_pybkt():
    """pyBKT 1.4.3 probes every sklearn metric at import time and only expects a TypeError from the
    ones it can't use. Newer scikit-learn raises AttributeError or ValueError instead, which aborts
    the import. Wrap the probed functions so those errors read as TypeError while pyBKT imports,
    then put the originals back. pyBKT's own metrics (accuracy, auc, rmse) are unaffected."""
    import re

    from sklearn.metrics import _classification, _regression

    originals = []
    for module in (_classification, _regression):
        for name in dir(module):
            fn = getattr(module, name)
            if not callable(fn) or not re.search("_loss$|_score$|_error$", name):
                continue

            def guarded(*args, _fn=fn, **kwargs):
                try:
                    return _fn(*args, **kwargs)
                except (AttributeError, ValueError) as err:
                    raise TypeError(str(err)) from err

            originals.append((module, name, fn))
            setattr(module, name, guarded)
    try:
        from pyBKT.fit import EM_fit
        from pyBKT.models import Model
    finally:
        for module, name, fn in originals:
            setattr(module, name, fn)

    # EM_fit stores the (1, 1) log-likelihood array into a scalar slot, which NumPy >= 2.4 refuses.
    # Hand it a plain float instead; nothing else reads that value.
    run = EM_fit.run

    def run_with_scalar_loglike(*args, **kwargs):
        result = run(*args, **kwargs)
        result["total_loglike"] = float(np.asarray(result["total_loglike"]).reshape(-1)[0])
        return result

    EM_fit.run = run_with_scalar_loglike
    return Model


Model = _import_pybkt()

HERE = Path(__file__).resolve().parent
SIM_PARAMS = HERE / "simulation_params.json"
OUTPUT = HERE / "output" / "bkt_params.json"
# The backend's Docker image only contains backend/, so it reads its own copy (CI checks they match)
BACKEND_COPY = HERE.parent / "backend" / "src" / "config" / "bkt-params.json"

# Plausible ranges. EM can drift into degenerate solutions (e.g. guess > 0.5, where "knowing"
# the skill makes a right answer less likely); clamping keeps the runtime model meaningful.
BOUNDS = {
    "pInit": (0.05, 0.95),
    "pLearn": (0.01, 0.5),
    "pGuess": (0.01, 0.4),
    "pSlip": (0.01, 0.3),
    "pForget": (0.0, 0.1),
}


def simulate(skill: str, params: dict, learners: int, rng: np.random.Generator) -> pd.DataFrame:
    rows = []
    for learner in range(learners):
        # Each learner's own parameters: the skill's values, jittered by up to ±25 %
        p = {k: float(np.clip(v * rng.uniform(0.75, 1.25), 0.01, 0.95)) for k, v in params.items()}
        known = rng.random() < p["pInit"]
        for step in range(int(rng.integers(6, 21))):
            correct = (rng.random() >= p["pSlip"]) if known else (rng.random() < p["pGuess"])
            rows.append({"user_id": f"sim-{learner}", "skill_name": skill, "correct": int(correct), "step": step})
            if not known and rng.random() < p["pLearn"]:
                known = True
    return pd.DataFrame(rows)


def load_real(path: Path) -> pd.DataFrame:
    df = pd.read_csv(path)
    df = df.sort_values(["user_id", "attempt_id", "attempt_order"])
    return pd.DataFrame({
        "user_id": "real-" + df["user_id"].astype(str),
        "skill_name": df["skill_code"],
        "correct": df["correct"].astype(int),
        "step": df.groupby(["user_id", "skill_code"]).cumcount(),
    })


# ---------------------------------------------------------------------------------------------
# EdNet calibration (see the docstring)
# ---------------------------------------------------------------------------------------------

# TOEIC part -> the IELTS skill category it calibrates
EDNET_PART_CATEGORY = {1: "listening", 2: "listening", 3: "listening", 4: "listening",
                       5: "writing", 6: "writing", 7: "reading"}
# Our skill codes start with the category's letter (L_, R_, W_, S_)
CATEGORY_OF_PREFIX = {"L": "listening", "R": "reading", "W": "writing", "S": "speaking"}
FITTED_KEYS = ("pInit", "pLearn", "pGuess", "pSlip")


def load_ednet(kt1_dir: Path, questions_csv: Path, users: int, max_rows_per_part: int,
               rng: np.random.Generator) -> pd.DataFrame:
    """Answers of a random sample of EdNet-KT1 users, as rows of (user_id, skill_name=PART_<n>,
    correct, step). Each part keeps whole users' sequences up to max_rows_per_part answers, which
    bounds pyBKT's run time."""
    if not kt1_dir.is_dir():
        raise SystemExit(f"--ednet-kt1: {kt1_dir} is not a directory")
    if not questions_csv.is_file():
        raise SystemExit(f"--ednet-questions: {questions_csv} is not a file")
    files = sorted(kt1_dir.rglob("u*.csv"))
    if not files:
        raise SystemExit(f"--ednet-kt1: no u<id>.csv user files under {kt1_dir}")

    questions = pd.read_csv(questions_csv, usecols=["question_id", "correct_answer", "part"])
    questions = questions[questions["part"].isin(EDNET_PART_CATEGORY.keys())]

    chosen = rng.choice(len(files), size=min(users, len(files)), replace=False)
    frames = []
    for index in sorted(chosen):
        log = pd.read_csv(files[index], usecols=["timestamp", "question_id", "user_answer"])
        log["user_id"] = files[index].stem
        frames.append(log)
    answers = pd.concat(frames, ignore_index=True).merge(questions, on="question_id", how="inner")
    if answers.empty:
        raise SystemExit("EdNet: none of the sampled answers matches a question in questions.csv")

    # A missing answer (the user skipped) compares unequal, so it counts as wrong
    answers["correct"] = (answers["user_answer"] == answers["correct_answer"]).astype(int)
    answers["skill_name"] = "PART_" + answers["part"].astype(int).astype(str)
    answers = answers.sort_values(["user_id", "timestamp"], kind="stable")
    answers["step"] = answers.groupby(["user_id", "skill_name"]).cumcount()

    kept = []
    for _, part in answers.groupby("skill_name"):
        per_user = part.groupby("user_id").size().cumsum()
        users_kept = per_user[per_user <= max_rows_per_part].index
        if len(users_kept) == 0:
            users_kept = per_user.index[:1]
        kept.append(part[part["user_id"].isin(users_kept)])
    return pd.concat(kept, ignore_index=True)[["user_id", "skill_name", "correct", "step"]]


def fit_ednet(answers: pd.DataFrame, seed: int) -> dict:
    """pyBKT parameters and answer count per TOEIC part, then per IELTS category."""
    parts = {}
    for name, data in answers.groupby("skill_name"):
        part = int(name.split("_")[1])
        parts[part] = {"answers": int(len(data)), "users": int(data["user_id"].nunique()), **fit_skill(data, seed)}

    def weighted_mean(selected: list[int]) -> dict:
        total = sum(parts[p]["answers"] for p in selected)
        return {k: round(sum(parts[p][k] * parts[p]["answers"] for p in selected) / total, 4) for k in FITTED_KEYS}

    categories = {}
    for category in ("listening", "reading", "writing"):
        selected = [p for p, c in EDNET_PART_CATEGORY.items() if c == category and p in parts]
        if selected:
            categories[category] = {"parts": selected, **weighted_mean(selected)}
    # Speaking has no TOEIC part: the mean over every part
    categories["speaking"] = {"parts": sorted(parts), **weighted_mean(sorted(parts))}
    for category in ("listening", "reading", "writing"):
        categories.setdefault(category, categories["speaking"])
    return {"parts": parts, "categories": categories}


def calibrate(assumed: dict, ednet_category: dict, weight: float) -> dict:
    """The simulation's generating parameters: the assumed ones pulled towards EdNet's."""
    out = dict(assumed)
    for k in FITTED_KEYS:
        out[k] = round(float(np.clip((1 - weight) * assumed[k] + weight * ednet_category[k], *BOUNDS[k])), 4)
    return out


# ---------------------------------------------------------------------------------------------
# Fitting our skills
# ---------------------------------------------------------------------------------------------

def fit_skill(data: pd.DataFrame, seed: int) -> dict:
    data = data.sort_values(["user_id", "step"]).reset_index(drop=True)
    data["order_id"] = np.arange(len(data))
    model = Model(seed=seed, num_fits=5, parallel=False)
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        model.fit(data=data[["order_id", "user_id", "skill_name", "correct"]], forgets=False)
    p = model.params().reset_index()
    value = lambda name: float(p.loc[p["param"] == name, "value"].iloc[0])
    fitted = {
        "pInit": value("prior"),
        "pLearn": value("learns"),
        "pGuess": value("guesses"),
        "pSlip": value("slips"),
        "pForget": 0.0,
    }
    return {k: round(float(np.clip(v, *BOUNDS[k])), 4) for k, v in fitted.items()}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--responses", type=Path, help="CSV of real responses (see the docstring)")
    parser.add_argument("--learners", type=int, default=300, help="simulated learners per skill")
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--ednet-kt1", type=Path, help="EdNet-KT1 folder with the u<id>.csv user files")
    parser.add_argument("--ednet-questions", type=Path, help="EdNet contents/questions.csv")
    parser.add_argument("--ednet-users", type=int, default=2000, help="EdNet users sampled (default 2000)")
    parser.add_argument("--ednet-max-rows", type=int, default=20000,
                        help="EdNet answers kept per TOEIC part, to bound the fit's run time (default 20000)")
    parser.add_argument("--ednet-weight", type=float, default=0.5,
                        help="how far EdNet pulls the simulation's parameters, 0 to 1 (default 0.5)")
    parser.add_argument("--no-write", action="store_true", help="print the results without writing any file")
    args = parser.parse_args()
    if (args.ednet_kt1 is None) != (args.ednet_questions is None):
        parser.error("--ednet-kt1 and --ednet-questions go together")
    if not 0 <= args.ednet_weight <= 1:
        parser.error("--ednet-weight must be between 0 and 1")

    sim = json.loads(SIM_PARAMS.read_text())
    defaults = sim["defaults"]
    rng = np.random.default_rng(args.seed)
    real = load_real(args.responses) if args.responses else pd.DataFrame(columns=["user_id", "skill_name", "correct", "step"])

    ednet = None
    if args.ednet_kt1:
        answers = load_ednet(args.ednet_kt1, args.ednet_questions, args.ednet_users, args.ednet_max_rows, rng)
        print(f"EdNet: {answers['user_id'].nunique()} users, {len(answers)} answers; fitting each TOEIC part...")
        ednet = fit_ednet(answers, args.seed)
        print(f"{'part':<6} {'category':<10} {'answers':>8} {'pInit':>7} {'pLearn':>7} {'pGuess':>7} {'pSlip':>7}")
        for part, p in sorted(ednet["parts"].items()):
            print(f"{part:<6} {EDNET_PART_CATEGORY[part]:<10} {p['answers']:>8} "
                  + " ".join(f"{p[k]:>7.3f}" for k in FITTED_KEYS))
        print()

    skills = {}
    report = []
    for code, overrides in sim["skills"].items():
        assumed = {k: v for k, v in {**defaults, **overrides}.items() if k != "pForget"}
        if ednet:
            assumed = calibrate(assumed, ednet["categories"][CATEGORY_OF_PREFIX[code[0]]], args.ednet_weight)
        data = pd.concat([simulate(code, assumed, args.learners, rng), real[real["skill_name"] == code]], ignore_index=True)
        fitted = fit_skill(data, args.seed)
        skills[code] = fitted
        report.append((code, assumed, fitted, int((real["skill_name"] == code).sum())))

    data = {
        "simulatedLearnersPerSkill": args.learners,
        "realResponses": int(len(real)),
        "seed": args.seed,
    }
    if ednet:
        data["ednet"] = {
            "usersSampled": args.ednet_users,
            "maxAnswersPerPart": args.ednet_max_rows,
            "weight": args.ednet_weight,
            "partToCategory": {str(p): c for p, c in EDNET_PART_CATEGORY.items()},
            "parts": {str(p): v for p, v in sorted(ednet["parts"].items())},
            "categories": ednet["categories"],
        }
    payload = json.dumps({
        "generatedAt": datetime.now(timezone.utc).replace(microsecond=0).isoformat(),
        "method": "pyBKT EM fit per skill (no forgetting), 5 restarts"
        + (", simulation calibrated on EdNet-KT1" if ednet else ""),
        "data": data,
        "defaults": defaults,
        "skills": skills,
    }, indent=2) + "\n"

    label = "simulated with (assumed, EdNet-calibrated) -> fitted" if ednet else "assumed -> fitted"
    print(f"{label}\n{'skill':<22} {'pInit':>13} {'pLearn':>13} {'pGuess':>13} {'pSlip':>13}   real")
    for code, assumed, fitted, n_real in report:
        cells = " ".join(f"{assumed[k]:.2f}->{fitted[k]:.2f}".rjust(13) for k in ("pInit", "pLearn", "pGuess", "pSlip"))
        print(f"{code:<22} {cells}   {n_real}")

    if args.no_write:
        print("\n--no-write: no file changed")
        return
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(payload)
    BACKEND_COPY.write_text(payload)
    print(f"\nWrote {OUTPUT.relative_to(HERE.parent)} and {BACKEND_COPY.relative_to(HERE.parent)}")


if __name__ == "__main__":
    main()
