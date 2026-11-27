import { describe, expect, it } from "vitest";
import {
  BKT_PARAMS_META,
  DEFAULT_BKT_PARAMS,
  SEED_SKILL_CODES,
  getBktParams,
} from "../config/bkt-params.ts";
import bktParamsJson from "../config/bkt-params.json" with { type: "json" };
import { runSimulation } from "../eval/simulator.ts";
import { skills as seedSkills } from "../prisma/seed-data.ts";
import { computeBktStep } from "./bkt.ts";

describe("computeBktStep", () => {
  it("raises mastery on a correct answer and lowers it on a wrong one", () => {
    const params = getBktParams("W_INVERSION");
    const afterCorrect = computeBktStep(params.pInit, true, 1.0, params, false);
    const afterWrong = computeBktStep(params.pInit, false, 1.0, params, true);

    expect(afterCorrect).toBeGreaterThan(params.pInit);
    expect(afterWrong).toBeLessThan(params.pInit);
  });

  it("matches a hand-computed update", () => {
    const params = { pLearn: 0.15, pSlip: 0.1, pGuess: 0.25, pForget: 0 };
    // Posterior 0.3 * 0.9 / (0.3 * 0.9 + 0.7 * 0.25) = 0.60674, then 0.60674 + 0.39326 * 0.15
    expect(computeBktStep(0.3, true, 1, params, false)).toBeCloseTo(0.6657, 4);
    // Half weight blends the posterior halfway, and no transitions for the diagnostic
    expect(computeBktStep(0.3, true, 0.5, params, true)).toBeCloseTo(0.4534, 4);
  });

  it("keeps the result inside the allowed range", () => {
    const params = getBktParams("R_TFNG");
    let mastery = 0.5;
    for (let i = 0; i < 200; i++) mastery = computeBktStep(mastery, true, 1, params, false);
    expect(mastery).toBeLessThanOrEqual(0.99);
    for (let i = 0; i < 200; i++) mastery = computeBktStep(mastery, false, 1, params, true);
    expect(mastery).toBeGreaterThanOrEqual(0.01);
  });
});

// bkt-params.json is produced by ml/fit_bkt.py. These checks stop a bad export from shipping.
describe("bkt-params.json", () => {
  it("has usable parameters for every seeded skill", () => {
    for (const skill of seedSkills) {
      const p = getBktParams(skill.code);
      expect(p.pGuess, skill.code).toBeLessThanOrEqual(0.5);
      expect(p.pSlip, skill.code).toBeLessThanOrEqual(0.5);
      expect(p.pLearn, skill.code).toBeGreaterThan(0);
      expect(p.pInit, skill.code).toBeGreaterThan(0);
      expect(p.pInit, skill.code).toBeLessThan(1);
      // The file lists every skill explicitly, so a typo in a code is caught here
      expect(Object.keys(bktParamsJson.skills), skill.code).toContain(skill.code);
    }
  });

  it("lists no skill that is not seeded", () => {
    const seeded = new Set(seedSkills.map((s) => s.code));
    for (const code of Object.keys(bktParamsJson.skills)) {
      expect(seeded.has(code), code).toBe(true);
    }
  });

  it("keeps the simulator's skill list in step with the seed", () => {
    expect(SEED_SKILL_CODES.map((s) => s.code).sort()).toEqual(
      seedSkills.map((s) => s.code).sort(),
    );
  });

  it("falls back to the defaults for an unknown skill", () => {
    expect(getBktParams("NOT_A_SKILL")).toEqual(DEFAULT_BKT_PARAMS);
    expect(["hand-tuned", "pybkt"]).toContain(BKT_PARAMS_META.source);
  });
});

describe("evaluation simulator", () => {
  // The size the report uses. Small runs are noise: P@3 flips between seeds at 50 learners.
  it("evaluates Hybrid higher than the Sequential baseline on seed 42", () => {
    const results = runSimulation(42, 200, 40);
    expect(results.hybrid.normalizedGain).toBeGreaterThan(results.sequential.normalizedGain);
    expect(results.hybrid.precisionAt3).toBeGreaterThan(results.sequential.precisionAt3);
  });
});
