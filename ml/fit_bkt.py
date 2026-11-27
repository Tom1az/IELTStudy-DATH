#!/usr/bin/env python3
"""Fit BKT parameters per micro-skill with pyBKT and export them for the backend.

    python fit_bkt.py --source synthetic                  # smoke test, no real data needed
    python fit_bkt.py --source csv --csv responses.csv    # your own logs (see README)
    python fit_bkt.py --source ednet --ednet-dir EdNet/KT1 --questions contents/questions.csv

Writes ml/output/bkt_params.json (the source of truth) and, with --copy-to, the copy the backend
loads (backend/src/config/bkt-params.json). The backend validates the file at start-up and falls
back to its defaults for any unusable entry, so a bad fit cannot break grading.

pyBKT is imported only when a fit runs, so --help works without it installed.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import shutil
import sys
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import pandas as pd

HERE = Path(__file__).resolve().parent
DEFAULT_OUT = HERE / "output" / "bkt_params.json"

# The 20 seeded skills (backend/src/prisma/seed-data.ts). Keep in sync: the backend unit test
# bkt.unit.test.ts fails if bkt-params.json lists a skill the seed does not have.
SKILLS = {
    "listening": ["L_FORM_COMPLETION", "L_SPECIFIC_DETAIL", "L_MAP_LABELLING", "L_GIST", "L_DISTRACTORS"],
    "reading": ["R_SKIM_HEADINGS", "R_SCAN_DETAIL", "R_TFNG", "R_INFERENCE", "R_VOCAB_CONTEXT"],
    "writing": ["W_TENSES", "W_CONDITIONALS", "W_INVERSION", "W_COHESION", "W_COLLOCATIONS"],
    "speaking": ["S_WORD_STRESS", "S_SOUNDS", "S_INTONATION", "S_DISCOURSE_MARKERS", "S_LEXICAL_RANGE"],
}
ALL_SKILLS = [code for codes in SKILLS.values() for code in codes]

# EdNet is TOEIC, not IELTS: its 7 parts map onto our skill families, and a question's first tag
# picks one skill of the family. This gives realistic guess / slip / learn RATES per family; it is
# a calibration prior, not ground truth for each micro-skill. Speaking has no EdNet counterpart,
# so S_* keeps its hand-tuned values. Override with --skill-map.
EDNET_PART_TO_SKILLS = {
    1: SKILLS["listening"], 2: SKILLS["listening"], 3: SKILLS["listening"], 4: SKILLS["listening"],
    5: ["W_TENSES", "W_CONDITIONALS", "W_INVERSION", "W_COLLOCATIONS"],
    6: ["W_COHESION", "W_TENSES", "W_COLLOCATIONS"],
    7: SKILLS["reading"],
}

BUILTIN_DEFAULT = {"pInit": 0.30, "pLearn": 0.15, "pSlip": 0.10, "pGuess": 0.25, "pForget": 0.0}


# --------------------------------------------------------------------------- data sources
def load_csv(path: Path) -> pd.DataFrame:
    df = pd.read_csv(path)
    missing = {"user_id", "skill_name", "correct"} - set(df.columns)
    if missing:
        sys.exit(f"{path} is missing columns: {sorted(missing)} (needs user_id, skill_name, correct[, order_id])")
    df = df[df["skill_name"].isin(ALL_SKILLS)].copy()
    df["correct"] = df["correct"].astype(int).clip(0, 1)
    return df


def load_ednet(kt1_dir: Path, questions_csv: Path, max_users: int, skill_map: dict[int, list[str]]) -> pd.DataFrame:
    q = pd.read_csv(questions_csv)
    q["first_tag"] = q["tags"].astype(str).str.split(";").str[0]

    def pick(row) -> str | None:
        codes = skill_map.get(int(row["part"]))
        if not codes:
            return None
        # Stable across runs (Python's hash() is salted, md5 is not)
        h = int(hashlib.md5(str(row["first_tag"]).encode()).hexdigest(), 16)
        return codes[h % len(codes)]

    q["skill_name"] = q.apply(pick, axis=1)
    q = q.dropna(subset=["skill_name"])[["question_id", "correct_answer", "skill_name"]]

    frames = []
    for i, f in enumerate(sorted(kt1_dir.glob("u*.csv"))[:max_users]):
        u = pd.read_csv(f)
        u["user_id"] = i
        frames.append(u)
    if not frames:
        sys.exit(f"No u*.csv files in {kt1_dir}")
    df = pd.concat(frames, ignore_index=True).merge(q, on="question_id", how="inner")
    df["correct"] = (df["user_answer"] == df["correct_answer"]).astype(int)
    df = df.sort_values(["user_id", "timestamp"])
    return df[["user_id", "skill_name", "correct"]]


def make_synthetic(n_students: int, per_skill: int, seed: int) -> tuple[pd.DataFrame, dict]:
    """Students that follow a known BKT model, so the fit can be checked against the truth."""
    rng = np.random.default_rng(seed)
    truth = {}
    rows = []
    for s, code in enumerate(ALL_SKILLS):
        p = {
            "pInit": float(rng.uniform(0.15, 0.45)), "pLearn": float(rng.uniform(0.08, 0.30)),
            "pSlip": float(rng.uniform(0.05, 0.18)), "pGuess": float(rng.uniform(0.15, 0.35)),
            "pForget": 0.0,
        }
        truth[code] = p
        for u in range(n_students):
            knows = rng.random() < p["pInit"]
            for _ in range(per_skill):
                right = rng.random() < ((1 - p["pSlip"]) if knows else p["pGuess"])
                rows.append((u, code, int(right)))
                if not knows and rng.random() < p["pLearn"]:
                    knows = True
    return pd.DataFrame(rows, columns=["user_id", "skill_name", "correct"]), truth


# --------------------------------------------------------------------------- fitting
def fit(df: pd.DataFrame, args) -> tuple[dict, list[str], list[str]]:
    from pyBKT.models import Model  # imported here so --help works without pyBKT

    df = df.copy()
    # pyBKT wants order_id: a global, increasing order of the responses
    if "order_id" not in df.columns:
        df = df.reset_index(drop=True)
        df["order_id"] = np.arange(len(df))

    fitted: dict[str, dict] = {}
    warnings: list[str] = []
    counts = df.groupby("skill_name")["user_id"].nunique()

    usable = [s for s in ALL_SKILLS if counts.get(s, 0) >= args.min_students]
    for s in ALL_SKILLS:
        if s not in usable:
            warnings.append(f"{s}: {int(counts.get(s, 0))} students (< {args.min_students}), keeping the base values")
    if not usable:
        sys.exit("No skill has enough students to fit.")

    model = Model(seed=args.seed, num_fits=args.num_fits, parallel=not args.no_parallel)
    model.fit(data=df[df["skill_name"].isin(usable)], skills=usable, forgets=args.forgets)

    p = model.params().reset_index()
    p.columns = [str(c).lower() for c in p.columns]
    value_col = "value" if "value" in p.columns else p.columns[-1]
    for skill, group in p.groupby("skill"):
        by_name = {str(r["param"]).lower(): float(r[value_col]) for _, r in group.iterrows()}
        fitted[str(skill)] = {
            "pInit": by_name.get("prior"),
            "pLearn": by_name.get("learns"),
            "pSlip": by_name.get("slips"),
            "pGuess": by_name.get("guesses"),
            "pForget": by_name.get("forgets", 0.0) if args.forgets else 0.0,
        }
    return fitted, usable, warnings


def sanitise(code: str, p: dict, base: dict, warnings: list[str]) -> dict:
    """Same rules as the backend (config/bkt-params.ts). A degenerate fit is replaced, not shipped."""
    ok = (
        all(isinstance(v, (int, float)) and np.isfinite(v) for v in p.values())
        and 0.01 <= p["pInit"] <= 0.99
        and 0.001 <= p["pLearn"] <= 0.99
        and 0.001 <= p["pSlip"] <= 0.5
        and 0.001 <= p["pGuess"] <= 0.5
        and 0.0 <= p["pForget"] <= 0.5
    )
    if not ok:
        warnings.append(f"{code}: degenerate fit {p}, keeping the base values")
        return base
    return {k: round(float(v), 4) for k, v in p.items()}


# --------------------------------------------------------------------------- main
def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--source", choices=["synthetic", "csv", "ednet"], required=True)
    ap.add_argument("--csv", type=Path)
    ap.add_argument("--ednet-dir", type=Path, help="EdNet KT1 folder with u*.csv")
    ap.add_argument("--questions", type=Path, help="EdNet contents/questions.csv")
    ap.add_argument("--skill-map", type=Path, help="JSON {part: [skill codes]} to replace the default mapping")
    ap.add_argument("--max-users", type=int, default=5000)
    ap.add_argument("--min-students", type=int, default=30)
    ap.add_argument("--num-fits", type=int, default=5, help="random restarts per skill")
    ap.add_argument("--forgets", action="store_true", help="also fit pForget (the backend uses 0 by default)")
    ap.add_argument("--no-parallel", action="store_true")
    ap.add_argument("--seed", type=int, default=42)
    ap.add_argument("--base", type=Path, default=DEFAULT_OUT, help="values kept for skills that cannot be fitted")
    ap.add_argument("--out", type=Path, default=DEFAULT_OUT)
    ap.add_argument("--copy-to", type=Path, help="also write the file here, e.g. ../backend/src/config/bkt-params.json")
    args = ap.parse_args()

    base = {"default": dict(BUILTIN_DEFAULT), "skills": {s: dict(BUILTIN_DEFAULT) for s in ALL_SKILLS}}
    if args.base.exists():
        loaded = json.loads(args.base.read_text())
        base["default"] = {**base["default"], **loaded.get("default", {})}
        for s in ALL_SKILLS:
            base["skills"][s] = {**base["default"], **loaded.get("skills", {}).get(s, {})}

    truth = None
    if args.source == "synthetic":
        df, truth = make_synthetic(n_students=120, per_skill=25, seed=args.seed)
        dataset = "synthetic (known BKT parameters, 120 students x 25 answers per skill)"
    elif args.source == "csv":
        if not args.csv:
            sys.exit("--csv is required")
        df, dataset = load_csv(args.csv), f"csv:{args.csv.name}"
    else:
        if not (args.ednet_dir and args.questions):
            sys.exit("--ednet-dir and --questions are required")
        mapping = EDNET_PART_TO_SKILLS
        if args.skill_map:
            mapping = {int(k): v for k, v in json.loads(args.skill_map.read_text()).items()}
        df = load_ednet(args.ednet_dir, args.questions, args.max_users, mapping)
        dataset = f"EdNet KT1 ({args.max_users} users max, part->skill map: {'custom' if args.skill_map else 'default'})"

    print(f"{len(df):,} responses, {df['user_id'].nunique():,} students, {df['skill_name'].nunique()} skills")
    fitted, usable, warnings = fit(df, args)

    skills_out = {}
    for s in ALL_SKILLS:
        skills_out[s] = sanitise(s, fitted[s], base["skills"][s], warnings) if s in fitted else base["skills"][s]

    # Default for a skill nobody has defined: the mean of the fitted ones
    mean = {k: round(float(np.mean([skills_out[s][k] for s in usable])), 4) for k in BUILTIN_DEFAULT}
    out = {
        "version": 1,
        "source": "pybkt",
        "fittedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "dataset": dataset,
        "fittedSkills": sorted(s for s in usable if skills_out[s] != base["skills"][s]),
        "warnings": warnings,
        "default": mean,
        "skills": skills_out,
    }

    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(out, indent=2) + "\n")
    print(f"wrote {args.out}")
    if args.copy_to:
        args.copy_to.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(args.out, args.copy_to)
        print(f"copied to {args.copy_to}")
    for w in warnings:
        print("warning:", w)

    if truth:
        err = {k: float(np.mean([abs(skills_out[s][k] - truth[s][k]) for s in usable])) for k in ("pInit", "pLearn", "pSlip", "pGuess")}
        print("mean absolute error vs the true parameters:", {k: round(v, 3) for k, v in err.items()})
        print("(pInit/pLearn are the hardest to recover; ~0.05-0.10 is typical for this sample size)")


if __name__ == "__main__":
    main()
