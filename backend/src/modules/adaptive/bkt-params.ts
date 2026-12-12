// Per-skill BKT parameters, fitted offline with pyBKT (backend/ml/fit_bkt.py), which writes
// config/bkt-params.json. A skill missing from the file uses the file's defaults.
import fitted from "../../config/bkt-params.json" with { type: "json" };

export type BktSkillParams = {
  pInit: number;
  pLearn: number;
  pSlip: number;
  pGuess: number;
  pForget: number;
};

// A skill below this mastery is "weak": it gets recommendations and doesn't open the next lesson
export const MASTERY_THRESHOLD = 0.65;
// Mastery never reaches 0 or 1, so one answer can always move it
export const PROB_MIN = 0.01;
export const PROB_MAX = 0.99;

type FittedFile = {
  defaults: Partial<BktSkillParams>;
  skills: Record<string, Partial<BktSkillParams>>;
};

const file = fitted as FittedFile;

const FALLBACK: BktSkillParams = { pInit: 0.3, pLearn: 0.15, pSlip: 0.1, pGuess: 0.25, pForget: 0 };

const inRange = (value: unknown, min: number, max: number) =>
  typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;

// A bad export must not break grading: a parameter set has to be a valid BKT model (guess and
// slip below 0.5, otherwise a right answer would not mean "probably knows it")
const isUsable = (p: Partial<BktSkillParams>): p is BktSkillParams =>
  inRange(p.pInit, 0.01, 0.99) &&
  inRange(p.pLearn, 0.001, 0.99) &&
  inRange(p.pSlip, 0.001, 0.5) &&
  inRange(p.pGuess, 0.001, 0.5) &&
  inRange(p.pForget ?? 0, 0, 0.5);

export const DEFAULT_BKT_PARAMS: BktSkillParams = (() => {
  const merged = { ...FALLBACK, ...file.defaults };
  return isUsable(merged) ? merged : FALLBACK;
})();

export const getBktParams = (skillCode: string): BktSkillParams => {
  const merged = { ...DEFAULT_BKT_PARAMS, ...file.skills[skillCode] };
  return isUsable(merged) ? merged : DEFAULT_BKT_PARAMS;
};

// The skill codes the parameters were fitted for, in file order (used by the evaluation)
export const FITTED_SKILL_CODES = Object.keys(file.skills);
