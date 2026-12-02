// What the post-quiz screen shows next to the graded answers: the skills this attempt moved, and
// the recommendations made from it. submitAttempt has already stored the mastery change in the
// same transaction as the answers (services/attempts.ts); this only reads it, plus two repairs.
import { db } from "../prisma/db.ts";
import { processAttemptMastery } from "./bkt.ts";
import type { MasteryChangeItem } from "./bkt.ts";
import { buildRecommendationViews, generateRecommendationsForLearner } from "./recommender.ts";
import type { RecommendationView } from "./recommender.ts";

const orm = db.orm.public;

type OutcomeAttempt = {
  attemptId: number;
  userId: number;
  completedAt: unknown;
  masteryChanges: unknown;
};

export type AttemptOutcome = {
  masteryChanges: MasteryChangeItem[];
  recommendations: RecommendationView[];
};

// Turns the stored [{ skillId, before, after }] into the contract's MasteryChange items
const toMasteryChanges = async (stored: unknown): Promise<MasteryChangeItem[]> => {
  if (!Array.isArray(stored) || stored.length === 0) return [];
  const changes = stored as Array<{ skillId: number; before: number | null; after: number }>;

  const skills = await orm.Skills.where((s) => s.skillId.in(changes.map((c) => c.skillId))).all();
  const skillById = new Map(skills.map((s) => [s.skillId, s]));

  const items: MasteryChangeItem[] = [];
  for (const change of changes) {
    const skill = skillById.get(change.skillId);
    if (!skill) continue;
    items.push({
      skillId: change.skillId,
      skillCode: skill.skillCode,
      name: skill.name,
      before: change.before,
      after: change.after,
    });
  }
  return items;
};

// Used by POST /attempts/{id}/submit and GET /attempts/{id}. Never throws for a Phase 3 problem:
// the answers are already saved, so a failure here only leaves the two lists empty.
export const buildAttemptOutcome = async (attempt: OutcomeAttempt): Promise<AttemptOutcome> => {
  if (attempt.completedAt === null) return { masteryChanges: [], recommendations: [] };

  try {
    // Nothing stored: an attempt submitted before the port, or one the time limit closed with no
    // answers. processAttemptMastery applies it once under the learner's lock and returns []
    // for an attempt without answers, so repeating it on every read is safe.
    const masteryChanges =
      attempt.masteryChanges === null
        ? await processAttemptMastery(attempt.attemptId)
        : await toMasteryChanges(attempt.masteryChanges);

    // An attempt without evidence changes no mastery, so it has nothing to recommend either
    if (masteryChanges.length === 0) return { masteryChanges, recommendations: [] };

    const saved = await orm.Recommendations.where({
      userId: attempt.userId,
      sourceAttemptId: attempt.attemptId,
    })
      .orderBy((r) => r.rank.asc())
      .all();

    const recommendations =
      saved.length > 0
        ? await buildRecommendationViews(saved)
        : await generateRecommendationsForLearner(attempt.userId, {
            sourceAttemptId: attempt.attemptId,
          });

    return { masteryChanges, recommendations };
  } catch (err) {
    console.error("Could not build the attempt outcome:", err instanceof Error ? err.message : err);
    return { masteryChanges: [], recommendations: [] };
  }
};
