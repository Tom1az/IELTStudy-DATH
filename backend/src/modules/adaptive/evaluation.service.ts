// The advanced component's evidence, for GET /admin/evaluation:
// - `simulation`: the BKT recommender against the sequential curriculum and a popularity baseline
//   on simulated learners (modules/adaptive/simulator.ts, the same run as `npm run eval`);
// - `live`: how real learners used the recommendations served so far (the recommendations log).
import { db } from "../../prisma/db.ts";
import { runSimulation } from "./simulator.ts";

// Targets from the proposal (specs.md): learning gain >= 15 % over sequential, 20–30 % less time
const GAIN_TARGET_PERCENT = 15;
const TIME_TARGET_PERCENT = 20;

type Simulation = ReturnType<typeof runSimulation>;

// The simulation is pure and deterministic, so each (seed, learners) runs once per process
const cache = new Map<string, Simulation>();

const percentChange = (value: number, baseline: number) =>
  baseline === 0 ? null : Math.round(((value - baseline) / baseline) * 1000) / 10;

export const getEvaluation = async (seed: number, learners: number) => {
  const key = `${seed}:${learners}`;
  let results = cache.get(key);
  if (!results) {
    results = runSimulation(seed, learners, 40);
    cache.set(key, results);
  }

  const gain = percentChange(results.hybrid.normalizedGain, results.sequential.normalizedGain);
  const timeChange = percentChange(
    results.hybrid.censoredTimeMinutes,
    results.sequential.censoredTimeMinutes,
  );

  return {
    simulation: {
      seed,
      learners,
      maxSteps: 40,
      strategies: results,
      targets: {
        learningGainVsSequentialPercent: gain,
        learningGainTargetPercent: GAIN_TARGET_PERCENT,
        learningGainMet: gain !== null && gain >= GAIN_TARGET_PERCENT,
        timeReductionVsSequentialPercent: timeChange === null ? null : -timeChange,
        timeReductionTargetPercent: TIME_TARGET_PERCENT,
        timeReductionMet: timeChange !== null && -timeChange >= TIME_TARGET_PERCENT,
      },
    },
    live: await getLiveRecommendationStats(),
  };
};

// From the recommendations log: how many were served and opened, and the mean reciprocal rank of
// the first opened item in each batch (a batch = the rows of one learner and source attempt).
const getLiveRecommendationStats = async () => {
  const rows = await db.orm.public.Recommendations.select(
    "userId",
    "sourceAttemptId",
    "createdAt",
    "rank",
    "clickedAt",
  ).all();

  const batches = new Map<string, Array<{ rank: number; clicked: boolean }>>();
  for (const row of rows) {
    const key = `${row.userId}:${row.sourceAttemptId ?? `t${row.createdAt.epochMilliseconds}`}`;
    const list = batches.get(key) ?? [];
    list.push({ rank: row.rank, clicked: row.clickedAt !== null });
    batches.set(key, list);
  }

  let clickedBatches = 0;
  let reciprocalSum = 0;
  for (const items of batches.values()) {
    const first = items.filter((i) => i.clicked).sort((a, b) => a.rank - b.rank)[0];
    if (!first) continue;
    clickedBatches += 1;
    reciprocalSum += 1 / first.rank;
  }
  const clicked = rows.filter((r) => r.clickedAt !== null).length;

  return {
    recommendationsServed: rows.length,
    batches: batches.size,
    clicked,
    clickThroughRatePercent:
      rows.length === 0 ? null : Math.round((clicked / rows.length) * 1000) / 10,
    // Over batches with at least one click
    mrr: clickedBatches === 0 ? null : Math.round((reciprocalSum / clickedBatches) * 1000) / 1000,
  };
};
