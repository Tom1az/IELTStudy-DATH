// Bayesian Knowledge Tracing (BKT): how likely a learner is to know each micro-skill.
//
// For every skill we keep one number, the mastery P(known), between 0 and 1. Each skill has four
// parameters (fitted with pyBKT, see bkt-params.ts):
//   pInit   chance the learner already knows the skill before any evidence
//   pLearn  chance of learning it from one practice opportunity
//   pGuess  chance of a right answer without knowing it
//   pSlip   chance of a wrong answer although knowing it
//
// After every submitted attempt, applyAttemptMastery() replays the answers in order and moves the
// mastery of each skill the question is tagged with. It runs inside the submit transaction
// (attempts/attempts.service.ts, finishAttempt), so the grade, the answers and the new mastery
// are saved together or not at all.
import { and } from "@prisma/orm-postgres/orm-client";
import { db } from "../../prisma/db.ts";
import type { Json } from "../questions/questions.service.ts";
import { DEFAULT_BKT_PARAMS, getBktParams, PROB_MAX, PROB_MIN } from "./bkt-params.ts";

type Orm = typeof db.orm.public;

export type MasteryChange = {
  skillId: number;
  skillCode: string;
  name: string;
  before: number | null;
  after: number;
};

// What quiz_attempts.mastery_changes stores (docs/ERD.md, "JSONB shapes")
type StoredChange = { skillId: number; before: number | null; after: number };

// Mastery stays strictly between 0 and 1 (so one answer can always move it), rounded to 4 places
const clampProb = (p: number): number => {
  const clamped = Math.max(PROB_MIN, Math.min(PROB_MAX, p));
  return Math.round(clamped * 10000) / 10000;
};

// One BKT update for one answer.
//
// 1. Bayes' rule: given the answer, how likely is it that the learner knows the skill?
//      right answer:  P(known | right) = P·(1 − slip) / (P·(1 − slip) + (1 − P)·guess)
//      wrong answer:  P(known | wrong) = P·slip       / (P·slip       + (1 − P)·(1 − guess))
// 2. Q-matrix weight: a question tagged 0.5 with this skill moves mastery only half of the way.
// 3. Learning: practising may teach the skill, P' = P·(1 − forget) + (1 − P)·learn (also weighted).
//    The placement quiz (diagnostic) only measures, so it skips this step.
export const computeBktStep = (
  prior: number,
  isCorrect: boolean,
  weight: number,
  params: { pLearn: number; pSlip: number; pGuess: number; pForget: number },
  disableTransitions: boolean,
): number => {
  const { pLearn, pSlip, pGuess, pForget } = params;

  // Step 1: Bayes' rule
  const likelihoodIfKnown = isCorrect ? 1 - pSlip : pSlip;
  const likelihoodIfUnknown = isCorrect ? pGuess : 1 - pGuess;
  const evidence = prior * likelihoodIfKnown + (1 - prior) * likelihoodIfUnknown;
  const posterior = evidence > 0 ? (prior * likelihoodIfKnown) / evidence : prior;

  // Step 2: only `weight` of the way
  const weighted = prior + weight * (posterior - prior);
  if (disableTransitions) return clampProb(weighted);

  // Step 3: learning (and forgetting) from this practice opportunity
  const learn = pLearn * weight;
  const forget = pForget * weight;
  return clampProb(weighted * (1 - forget) + (1 - weighted) * learn);
};

// The stored changes with each skill's code and name, for the attempt result page
export const describeChanges = async (orm: Orm, stored: Json | null): Promise<MasteryChange[]> => {
  const changes = (Array.isArray(stored) ? stored : []) as unknown as StoredChange[];
  if (changes.length === 0) return [];
  const skills = await orm.Skills.where((s) => s.skillId.in(changes.map((c) => c.skillId))).all();
  const skillById = new Map(skills.map((s) => [s.skillId, s]));
  const result: MasteryChange[] = [];
  for (const change of changes) {
    const skill = skillById.get(change.skillId);
    if (!skill) continue;
    result.push({ ...change, skillCode: skill.skillCode, name: skill.name });
  }
  return result;
};

type SkillRow = { skillId: number; skillCode: string; name: string; category: string };
type ExistingMastery = { masteryProb: number; observations: number };
type Observation = { questionId: number; isCorrect: boolean };
// One skill while an attempt is being replayed
type SkillState = { before: number | null; current: number; observations: number };

// The Q-matrix rows of some questions: questionId -> [{ skillId, weight }]. A question's weights
// normally add up to 1; if they add up to more, they are scaled down so they do.
const loadQMatrix = async (orm: Orm, questionIds: number[]) => {
  const rows = await orm.QuestionSkills.where((qs) => qs.questionId.in(questionIds))
    .orderBy((qs) => qs.skillId.asc())
    .all();
  const matrix = new Map<number, Array<{ skillId: number; weight: number }>>();
  for (const row of rows) {
    const list = matrix.get(row.questionId) ?? [];
    list.push({ skillId: row.skillId, weight: row.weight });
    matrix.set(row.questionId, list);
  }
  for (const [questionId, list] of matrix) {
    const sum = list.reduce((acc, item) => acc + item.weight, 0);
    if (sum > 1)
      matrix.set(
        questionId,
        list.map((item) => ({ ...item, weight: item.weight / sum })),
      );
  }
  return matrix;
};

// The answers in the order the learner gave them, then every skipped question as a wrong answer
const observationsOf = (
  responses: Array<{ questionId: number; isCorrect: boolean }>,
  questionIds: number[],
): Observation[] => {
  const observations = responses.map((r) => ({ questionId: r.questionId, isCorrect: r.isCorrect }));
  const answered = new Set(responses.map((r) => r.questionId));
  for (const questionId of questionIds) {
    if (!answered.has(questionId)) observations.push({ questionId, isCorrect: false });
  }
  return observations;
};

// Runs one BKT step per (answer, tagged skill). A skill starts from the learner's saved mastery,
// or from its pInit the first time it is measured.
const replayAnswers = (
  observations: Observation[],
  qMatrix: Map<number, Array<{ skillId: number; weight: number }>>,
  skillById: Map<number, SkillRow>,
  existing: Map<number, ExistingMastery>,
  isDiagnostic: boolean,
) => {
  const states = new Map<number, SkillState>();
  for (const answer of observations) {
    for (const tag of qMatrix.get(answer.questionId) ?? []) {
      const skill = skillById.get(tag.skillId);
      if (!skill) continue;
      const params = getBktParams(skill.skillCode);

      let state = states.get(tag.skillId);
      if (!state) {
        const saved = existing.get(tag.skillId);
        state = saved
          ? {
              before: saved.masteryProb,
              current: saved.masteryProb,
              observations: saved.observations,
            }
          : { before: null, current: params.pInit, observations: 0 };
        states.set(tag.skillId, state);
      }
      state.current = computeBktStep(
        state.current,
        answer.isCorrect,
        tag.weight,
        params,
        isDiagnostic,
      );
      state.observations += 1;
    }
  }
  return states;
};

// Cold start (placement quiz only): a skill the diagnostic didn't measure, and that has no mastery
// yet, starts at the average of the measured skills in its category (or at its pInit).
const fillUnmeasuredSkills = (
  states: Map<number, SkillState>,
  allSkills: SkillRow[],
  skillById: Map<number, SkillRow>,
  existing: Map<number, ExistingMastery>,
) => {
  const byCategory = new Map<string, { sum: number; n: number }>();
  for (const [skillId, state] of states) {
    const category = skillById.get(skillId)!.category;
    const entry = byCategory.get(category) ?? { sum: 0, n: 0 };
    entry.sum += state.current;
    entry.n += 1;
    byCategory.set(category, entry);
  }
  for (const skill of allSkills) {
    if (states.has(skill.skillId) || existing.has(skill.skillId)) continue;
    const average = byCategory.get(skill.category);
    states.set(skill.skillId, {
      before: null,
      current:
        average && average.n > 0
          ? clampProb(average.sum / average.n)
          : getBktParams(skill.skillCode).pInit,
      observations: 1,
    });
  }
};

// Applies a submitted attempt to the learner's mastery, once: an attempt that already has
// mastery_changes returns them as stored. The caller holds the learner's lock (learner-lock.ts).
// An attempt without any answer (closed by the time limit) is no evidence, so nothing changes.
export const applyAttemptMastery = async (
  orm: Orm,
  attemptId: number,
): Promise<MasteryChange[]> => {
  // 1. The attempt, its quiz and its answers
  const attempt = await orm.QuizAttempts.first({ attemptId });
  if (!attempt || attempt.completedAt === null) return [];
  if (Array.isArray(attempt.masteryChanges) && attempt.masteryChanges.length > 0) {
    return describeChanges(orm, attempt.masteryChanges);
  }
  const quiz = await orm.Quizzes.first({ quizId: attempt.quizId });
  if (!quiz) return [];
  const responses = await orm.QuestionResponses.where({ attemptId })
    .orderBy((r) => r.attemptOrder.asc())
    .all();
  if (responses.length === 0) return [];
  // The quiz's questions when the attempt started (null on attempts from before that was kept)
  const questionIds = Array.isArray(attempt.questionIds)
    ? (attempt.questionIds as number[])
    : (
        await orm.QuizQuestions.where({ quizId: quiz.quizId })
          .orderBy((qq) => qq.orderIndex.asc())
          .all()
      ).map((qq) => qq.questionId);
  if (questionIds.length === 0) return [];

  // 2. The skills, the Q-matrix of these questions and the learner's current mastery
  const [allSkills, qMatrix, existingRows] = await Promise.all([
    orm.Skills.orderBy((s) => s.skillId.asc()).all(),
    loadQMatrix(orm, questionIds),
    orm.UserSkillMastery.where({ userId: attempt.userId }).all(),
  ]);
  const skillById = new Map(allSkills.map((s) => [s.skillId, s]));
  const existing = new Map(existingRows.map((r) => [r.skillId, r]));

  // 3. Replay the answers through BKT
  const isDiagnostic = quiz.kind === "diagnostic";
  const states = replayAnswers(
    observationsOf(responses, questionIds),
    qMatrix,
    skillById,
    existing,
    isDiagnostic,
  );

  // 4. Placement quiz: give every unmeasured skill a starting value
  if (isDiagnostic) fillUnmeasuredSkills(states, allSkills, skillById, existing);

  // 5. Save the new mastery, and the before/after per skill for the result page
  const skillIds = Array.from(states.keys()).sort((a, b) => a - b);
  for (const skillId of skillIds) {
    const state = states.get(skillId)!;
    const values = {
      masteryProb: state.current ?? DEFAULT_BKT_PARAMS.pInit,
      observations: state.observations,
    };
    if (existing.has(skillId)) {
      await orm.UserSkillMastery.where({ userId: attempt.userId, skillId }).update(values);
    } else {
      await orm.UserSkillMastery.create({ userId: attempt.userId, skillId, ...values });
    }
  }
  const stored: StoredChange[] = skillIds.map((skillId) => ({
    skillId,
    before: states.get(skillId)!.before,
    after: states.get(skillId)!.current,
  }));
  await orm.QuizAttempts.where({ attemptId }).update({ masteryChanges: stored as unknown as Json });

  return stored.map((change) => {
    const skill = skillById.get(change.skillId)!;
    return { ...change, skillCode: skill.skillCode, name: skill.name };
  });
};

// GET /me/mastery
export const getLearnerMastery = async (userId: number) => {
  const rows = await db.orm.public.UserSkillMastery.where({ userId })
    .include("skill", (s) => s.select("skillCode", "name", "category"))
    .orderBy((m) => m.skillId.asc())
    .all();

  return rows
    .filter((r) => r.skill !== null)
    .map((r) => ({
      skillId: r.skillId,
      skillCode: r.skill!.skillCode,
      name: r.skill!.name,
      category: r.skill!.category,
      masteryProb: r.masteryProb,
      observations: r.observations,
      updatedAt: r.updatedAt,
    }));
};

// GET /me/mastery/history: one point per skill per finished attempt, oldest first, rebuilt from
// quiz_attempts.mastery_changes (no separate history table, docs/ROADMAP.md "Mastery history")
export const getMasteryHistory = async (userId: number, skillId?: number) => {
  const attempts = await db.orm.public.QuizAttempts.where((a) =>
    and(a.userId.eq(userId), a.completedAt.isNotNull()),
  )
    .orderBy([(a) => a.completedAt.asc(), (a) => a.attemptId.asc()])
    .all();

  const points = [];
  for (const attempt of attempts) {
    const changes = (Array.isArray(attempt.masteryChanges)
      ? attempt.masteryChanges
      : []) as unknown as StoredChange[];
    for (const change of changes) {
      if (skillId !== undefined && change.skillId !== skillId) continue;
      points.push({
        attemptId: attempt.attemptId,
        skillId: change.skillId,
        before: change.before,
        after: change.after,
        completedAt: attempt.completedAt!,
      });
    }
  }
  return points;
};
