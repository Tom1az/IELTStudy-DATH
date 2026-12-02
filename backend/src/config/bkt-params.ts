import bktParamsJson from "./bkt-params.json" with { type: "json" };

// BKT parameters per micro-skill.
//
// The numbers live in bkt-params.json, which is the output of the offline pyBKT fit
// (ml/fit_bkt.py writes ml/output/bkt_params.json and copies it here). Until a fit is exported
// the file holds the hand-tuned starting values. Docker builds only backend/, which is why the
// file is copied into src/config instead of being read from ../ml at run time.

export type BktSkillParams = {
  pInit: number;
  pLearn: number;
  pSlip: number;
  pGuess: number;
  pForget: number;
};

export const MASTERY_THRESHOLD = 0.65;
export const PROB_MIN = 0.01;
export const PROB_MAX = 0.99;

// Used for a skill that has no entry in the JSON, and whenever an entry is unusable
const FALLBACK: BktSkillParams = {
  pInit: 0.3,
  pLearn: 0.15,
  pSlip: 0.1,
  pGuess: 0.25,
  pForget: 0.0,
};

const inRange = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;

// Keeps a bad export from breaking grading: a parameter set must be a valid, identifiable BKT
// model (guess and slip below 0.5, otherwise "correct" would not mean "probably knows it").
const isUsable = (p: Partial<BktSkillParams>): p is BktSkillParams =>
  inRange(p.pInit, 0.01, 0.99) &&
  inRange(p.pLearn, 0.001, 0.99) &&
  inRange(p.pSlip, 0.001, 0.5) &&
  inRange(p.pGuess, 0.001, 0.5) &&
  inRange(p.pForget, 0, 0.5);

export const DEFAULT_BKT_PARAMS: BktSkillParams = isUsable(bktParamsJson.default)
  ? bktParamsJson.default
  : FALLBACK;

export const BKT_PARAMS_META = {
  source: bktParamsJson.source,
  fittedAt: bktParamsJson.fittedAt,
};

const skillParams = bktParamsJson.skills as Record<string, Partial<BktSkillParams>>;

export const getBktParams = (skillCode: string): BktSkillParams => {
  const merged = { ...DEFAULT_BKT_PARAMS, ...skillParams[skillCode] };
  return isUsable(merged) ? merged : DEFAULT_BKT_PARAMS;
};

// The skills seeded by `npm run seed` (src/prisma/seed-data.ts). Only the evaluation simulator
// uses this list; bkt-params.unit.test.ts checks it still matches the seed.
export const SEED_SKILL_CODES: Array<{
  code: string;
  name: string;
  category: "listening" | "reading" | "writing" | "speaking";
}> = [
  { code: "L_FORM_COMPLETION", name: "Form and note completion", category: "listening" },
  { code: "L_SPECIFIC_DETAIL", name: "Listening for specific detail", category: "listening" },
  { code: "L_MAP_LABELLING", name: "Map and plan labelling", category: "listening" },
  { code: "L_GIST", name: "Main idea and speaker purpose", category: "listening" },
  { code: "L_DISTRACTORS", name: "Handling distractors", category: "listening" },
  { code: "R_SKIM_HEADINGS", name: "Skimming for headings", category: "reading" },
  { code: "R_SCAN_DETAIL", name: "Scanning for detail", category: "reading" },
  { code: "R_TFNG", name: "True / False / Not Given", category: "reading" },
  { code: "R_INFERENCE", name: "Inference and writer's view", category: "reading" },
  { code: "R_VOCAB_CONTEXT", name: "Vocabulary in context", category: "reading" },
  { code: "W_TENSES", name: "Grammar: tenses and agreement", category: "writing" },
  { code: "W_CONDITIONALS", name: "Grammar: conditionals", category: "writing" },
  { code: "W_INVERSION", name: "Grammar: inversion", category: "writing" },
  { code: "W_COHESION", name: "Cohesion and linking devices", category: "writing" },
  { code: "W_COLLOCATIONS", name: "Vocabulary: collocations", category: "writing" },
  { code: "S_WORD_STRESS", name: "Pronunciation: word stress", category: "speaking" },
  { code: "S_SOUNDS", name: "Pronunciation: individual sounds", category: "speaking" },
  { code: "S_INTONATION", name: "Intonation and sentence stress", category: "speaking" },
  { code: "S_DISCOURSE_MARKERS", name: "Fluency: discourse markers", category: "speaking" },
  { code: "S_LEXICAL_RANGE", name: "Lexical resource", category: "speaking" },
];
