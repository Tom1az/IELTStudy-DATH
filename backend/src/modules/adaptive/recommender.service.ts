// The recommender: which lessons to study next, and why.
//
// Content-based filtering on top of BKT. The learner's weak skills (mastery below 0.65) form a
// "need" vector; every lesson has a skill-tag vector (lesson_skills). Each lesson the learner can
// open gets a score (SCORE below), the best three are picked with a penalty for repeating a skill,
// and the batch is saved in `recommendations` with a sentence explaining each pick. The saved rows
// are what Precision@3 and MRR are measured on (clicked_at).
//
// Which lessons can be recommended: unlocked ones (gating.service.ts); core lessons only from
// courses the learner is enrolled in, remedial lessons from any approved course (anyone may open
// those). Decided 2026-11-24; the formula is also in openapi.yaml, GET /recommendations.
import { and } from "@prisma/orm-postgres/orm-client";
import { db } from "../../prisma/db.ts";
import { httpError } from "../../shared/http-error.ts";
import { MASTERY_THRESHOLD } from "./bkt-params.ts";
import { gateCourseLessons } from "./gating.service.ts";
import { lockLearner } from "./learner-lock.ts";

type Orm = typeof db.orm.public;

type RecommendationRow = {
  recommendationId: number;
  userId: number;
  lessonId: number | null;
  quizId: number | null;
  skillId: number;
  masteryProb: number;
  rank: number;
  score: number;
  rationale: string;
  sourceAttemptId: number | null;
  createdAt: Temporal.Instant;
  clickedAt: Temporal.Instant | null;
};

// How many lessons one batch recommends
export const TOP_K = 3;

// score = similarity·0.50 + urgency·0.25 + the bonuses that apply − the penalty that applies
const SCORE = {
  similarity: 0.5, // cosine(need vector, lesson tags): does the lesson train what I lack?
  urgency: 0.25, // how far the main weak skill is below 0.65 (0 to 1)
  remedialLesson: 0.2, // short targeted lessons first...
  coreLesson: 0.05, // ...over full course lessons
  levelFitsTarget: 0.1, // the course level matches my target band
  enrolled: 0.08, // a course I'm already in
  justPractised: 0.12, // the skill was in the quiz I just took
  alreadyCompleted: -0.35, // I finished this lesson before
  sameSkillAgain: -0.15, // applied while picking: favour a list that covers several skills
};
// A skill in the quiz just taken counts this much more in the need vector
const JUST_PRACTISED_NEED_BOOST = 1.25;

type SkillTag = { skillId: number; weight: number };
type WeakSkill = { skillId: number; name: string; masteryProb: number };
type Candidate = { lessonId: number; primary: WeakSkill; baseScore: number };

const preferredLevel = (targetBand: number | null): "beginner" | "intermediate" | "advanced" => {
  if (targetBand === null || targetBand < 6.0) return "beginner";
  if (targetBand < 7.0) return "intermediate";
  return "advanced";
};

// cos(a, b) = a·b / (|a|·|b|): 1 when the lesson trains exactly what is missing, 0 when unrelated
const cosineSimilarity = (need: Map<number, number>, tags: SkillTag[]): number => {
  if (need.size === 0 || tags.length === 0) return 0;
  let dot = 0;
  let tagNormSq = 0;
  for (const tag of tags) {
    dot += (need.get(tag.skillId) ?? 0) * tag.weight;
    tagNormSq += tag.weight * tag.weight;
  }
  let needNormSq = 0;
  for (const value of need.values()) needNormSq += value * value;
  const denom = Math.sqrt(needNormSq) * Math.sqrt(tagNormSq);
  return denom > 0 ? dot / denom : 0;
};

// The skills tagged on the questions of an attempt's quiz
const skillsOfAttempt = async (orm: Orm, attemptId: number) => {
  const skills = new Set<number>();
  const attempt = await orm.QuizAttempts.first({ attemptId });
  if (!attempt) return skills;
  // The quiz's questions when the attempt started (null on attempts from before that was kept)
  const questionIds = Array.isArray(attempt.questionIds)
    ? (attempt.questionIds as number[])
    : (await orm.QuizQuestions.where({ quizId: attempt.quizId }).all()).map((l) => l.questionId);
  if (questionIds.length === 0) return skills;
  const tags = await orm.QuestionSkills.where((qs) => qs.questionId.in(questionIds)).all();
  for (const tag of tags) skills.add(tag.skillId);
  return skills;
};

// Picks the best TOP_K candidates one at a time. After a skill is picked, other lessons for the
// same skill lose SCORE.sameSkillAgain, so three lessons on one skill rarely fill the list.
const pickTopK = (candidates: Candidate[]) => {
  const picked: Array<Candidate & { finalScore: number }> = [];
  const usedSkills = new Set<number>();
  const pool = [...candidates];
  while (picked.length < TOP_K && pool.length > 0) {
    let bestIdx = 0;
    let bestScore = -Infinity;
    for (let i = 0; i < pool.length; i++) {
      const penalty = usedSkills.has(pool[i]!.primary.skillId) ? -SCORE.sameSkillAgain : 0;
      const adjusted = pool[i]!.baseScore - penalty;
      if (adjusted > bestScore) {
        bestScore = adjusted;
        bestIdx = i;
      }
    }
    const [choice] = pool.splice(bestIdx, 1);
    usedSkills.add(choice!.primary.skillId);
    picked.push({ ...choice!, finalScore: Math.max(0.01, Math.round(bestScore * 100) / 100) });
  }
  return picked;
};

// Builds and saves one batch. Runs inside the caller's transaction, which holds the learner's
// lock. An attempt gets one batch only: a second call for the same attempt returns the first.
export const generateRecommendationRows = async (
  orm: Orm,
  userId: number,
  sourceAttemptId?: number,
): Promise<RecommendationRow[]> => {
  if (sourceAttemptId !== undefined) {
    const existing = await orm.Recommendations.where({ userId, sourceAttemptId })
      .orderBy((r) => r.rank.asc())
      .all();
    if (existing.length > 0) return existing;
  }
  const user = await orm.Users.first({ userId });
  if (!user) return [];

  // 1. Weak skills (below 0.65), weakest first. None: nothing to recommend.
  const masteryRows = await orm.UserSkillMastery.where({ userId })
    .include("skill", (s) => s.select("skillId", "skillCode", "name", "category"))
    .all();
  const weakSkills = masteryRows
    .filter((m) => m.skill !== null && m.masteryProb < MASTERY_THRESHOLD)
    .sort((a, b) => a.masteryProb - b.masteryProb);
  if (weakSkills.length === 0) return [];

  // 2. The need vector: how far each weak skill is below 0.65, boosted for the skills of the quiz
  //    just taken (the learner is working on them right now)
  const justPractised =
    sourceAttemptId !== undefined ? await skillsOfAttempt(orm, sourceAttemptId) : new Set<number>();
  const need = new Map<number, number>();
  const weakById = new Map<number, WeakSkill>();
  for (const weak of weakSkills) {
    const gap = Math.max(0.01, MASTERY_THRESHOLD - weak.masteryProb);
    need.set(weak.skillId, gap * (justPractised.has(weak.skillId) ? JUST_PRACTISED_NEED_BOOST : 1));
    weakById.set(weak.skillId, {
      skillId: weak.skillId,
      name: weak.skill!.name,
      masteryProb: weak.masteryProb,
    });
  }

  // 3. The lessons of approved courses, their skill tags, and what this learner has done
  const courses = await orm.Courses.where({ status: "approved" }).all();
  if (courses.length === 0) return [];
  const courseById = new Map(courses.map((c) => [c.courseId, c]));
  const courseIds = courses.map((c) => c.courseId);
  const [lessons, enrollments, progress] = await Promise.all([
    orm.Lessons.where((l) => and(l.courseId.in(courseIds), l.status.eq("published"))).all(),
    orm.Enrollments.where({ userId }).all(),
    orm.LessonProgress.where({ userId }).all(),
  ]);
  if (lessons.length === 0) return [];
  const lessonSkills = await orm.LessonSkills.where((ls) =>
    ls.lessonId.in(lessons.map((l) => l.lessonId)),
  ).all();
  const tagsByLesson = new Map<number, SkillTag[]>();
  for (const ls of lessonSkills) {
    const list = tagsByLesson.get(ls.lessonId) ?? [];
    list.push({ skillId: ls.skillId, weight: ls.weight });
    tagsByLesson.set(ls.lessonId, list);
  }
  const enrolled = new Set(enrollments.map((e) => e.courseId));
  const completed = new Set(
    progress.filter((p) => p.status === "completed").map((p) => p.lessonId),
  );

  // 4. Locked lessons can't be opened, so recommending one would be a dead end
  const masteryBySkill = new Map(masteryRows.map((m) => [m.skillId, m.masteryProb]));
  const locked = new Set<number>();
  for (const courseId of courseIds) {
    const gates = gateCourseLessons(
      lessons.filter((l) => l.courseId === courseId),
      completed,
      masteryBySkill,
      tagsByLesson,
    );
    for (const gate of gates.values()) if (gate.locked) locked.add(gate.lessonId);
  }

  // 5. Score every lesson the learner can open that trains at least one weak skill
  const level = preferredLevel(user.targetBand);
  const candidates: Candidate[] = [];
  for (const lesson of lessons) {
    const course = courseById.get(lesson.courseId)!;
    if (locked.has(lesson.lessonId)) continue;
    if (lesson.kind === "core" && !enrolled.has(course.courseId)) continue; // core lessons need an enrolment

    const tags = tagsByLesson.get(lesson.lessonId) ?? [];
    // The lesson's main weak skill: the largest (gap × tag weight)
    const matching = tags
      .map((tag) => ({ tag, weak: weakById.get(tag.skillId) }))
      .filter((x): x is { tag: SkillTag; weak: WeakSkill } => !!x.weak);
    if (matching.length === 0) continue;
    matching.sort(
      (a, b) =>
        (MASTERY_THRESHOLD - b.weak.masteryProb) * b.tag.weight -
        (MASTERY_THRESHOLD - a.weak.masteryProb) * a.tag.weight,
    );
    const primary = matching[0]!.weak;

    const raw =
      SCORE.similarity * cosineSimilarity(need, tags) +
      SCORE.urgency * ((MASTERY_THRESHOLD - primary.masteryProb) / MASTERY_THRESHOLD) +
      (lesson.kind === "remedial" ? SCORE.remedialLesson : SCORE.coreLesson) +
      (course.targetLevel === level ? SCORE.levelFitsTarget : 0) +
      (enrolled.has(course.courseId) ? SCORE.enrolled : 0) +
      (justPractised.has(primary.skillId) ? SCORE.justPractised : 0) +
      (completed.has(lesson.lessonId) ? SCORE.alreadyCompleted : 0);
    candidates.push({
      lessonId: lesson.lessonId,
      primary,
      baseScore: Math.max(0.01, Math.min(0.99, Math.round(raw * 100) / 100)),
    });
  }

  // 6. The top three, saved with a plain-language reason
  const rows: RecommendationRow[] = [];
  for (const [index, item] of pickTopK(candidates).entries()) {
    rows.push(
      await orm.Recommendations.create({
        userId,
        skillId: item.primary.skillId,
        lessonId: item.lessonId,
        quizId: null,
        sourceAttemptId: sourceAttemptId ?? null,
        masteryProb: item.primary.masteryProb,
        rank: index + 1,
        score: item.finalScore,
        rationale: `Recommended because your mastery of '${item.primary.name}' is ${item.primary.masteryProb.toFixed(2)}, below ${MASTERY_THRESHOLD}.`,
      }),
    );
  }
  return rows;
};

// A new batch outside a submit (GET /recommendations with nothing current)
const generateInOwnTransaction = async (userId: number) => {
  const rows = await db.transaction(async (tx) => {
    await lockLearner(tx, userId);
    return generateRecommendationRows(tx.orm.public, userId);
  });
  return buildRecommendationViews(rows);
};

// GET /recommendations: the newest batch, without the items that no longer apply (the skill was
// mastered since, or the lesson was completed after it was recommended). If nothing is left, a
// new batch is made. A batch is the rows of one generation: newest first, until the source
// attempt changes or a rank repeats.
export const getLatestRecommendations = async (userId: number) => {
  const orm = db.orm.public;
  const masteryRows = await orm.UserSkillMastery.where({ userId }).all();
  if (masteryRows.length === 0) return [];

  const rows = await orm.Recommendations.where({ userId })
    .orderBy((r) => r.recommendationId.desc())
    .limit(TOP_K * 4)
    .all();
  if (rows.length === 0) return generateInOwnTransaction(userId);

  const batch: RecommendationRow[] = [];
  const ranks = new Set<number>();
  for (const row of rows) {
    if (row.sourceAttemptId !== rows[0]!.sourceAttemptId || ranks.has(row.rank)) break;
    ranks.add(row.rank);
    batch.push(row);
  }

  const masteryBySkill = new Map(masteryRows.map((m) => [m.skillId, m.masteryProb]));
  const lessonIds = batch.map((r) => r.lessonId).filter((id): id is number => id !== null);
  const progress =
    lessonIds.length > 0
      ? await orm.LessonProgress.where((p) =>
          and(p.userId.eq(userId), p.lessonId.in(lessonIds), p.completedAt.isNotNull()),
        ).all()
      : [];
  const completedAt = new Map(progress.map((p) => [p.lessonId, p.completedAt!]));

  const stillValid = batch.filter((row) => {
    if ((masteryBySkill.get(row.skillId) ?? 0) >= MASTERY_THRESHOLD) return false;
    const done = row.lessonId !== null ? completedAt.get(row.lessonId) : undefined;
    // A lesson finished before the recommendation was made stays: the recommender chose to repeat it
    return !done || Temporal.Instant.compare(done, row.createdAt) < 0;
  });
  if (stillValid.length === 0) return generateInOwnTransaction(userId);

  stillValid.sort((a, b) => a.rank - b.rank);
  return buildRecommendationViews(stillValid);
};

// The recommendations an attempt produced, for its result page
export const getAttemptRecommendations = async (userId: number, attemptId: number) => {
  const rows = await db.orm.public.Recommendations.where({ userId, sourceAttemptId: attemptId })
    .orderBy((r) => r.rank.asc())
    .all();
  return buildRecommendationViews(rows);
};

export const markRecommendationClicked = async (recommendationId: number, userId: number) => {
  const orm = db.orm.public;
  const rec = await orm.Recommendations.first({ recommendationId });
  if (!rec) {
    throw httpError(404, "Recommendation not found");
  }
  if (rec.userId !== userId) {
    throw httpError(403, "You don't have permission to do this");
  }
  if (rec.clickedAt === null) {
    await orm.Recommendations.where({ recommendationId }).update({
      clickedAt: Temporal.Now.instant(),
    });
  }
};

// The contract's Recommendation
export const buildRecommendationViews = async (rows: RecommendationRow[]) => {
  if (rows.length === 0) return [];
  const orm = db.orm.public;

  const lessonIds = rows.map((r) => r.lessonId).filter((id): id is number => id !== null);
  const quizIds = rows.map((r) => r.quizId).filter((id): id is number => id !== null);
  const [lessons, quizzes, skills, enrollments] = await Promise.all([
    lessonIds.length > 0 ? orm.Lessons.where((l) => l.lessonId.in(lessonIds)).all() : [],
    quizIds.length > 0 ? orm.Quizzes.where((q) => q.quizId.in(quizIds)).all() : [],
    orm.Skills.where((s) => s.skillId.in(rows.map((r) => r.skillId))).all(),
    orm.Enrollments.where({ userId: rows[0]!.userId }).all(),
  ]);
  const courseIds = lessons.map((l) => l.courseId);
  const courses =
    courseIds.length > 0 ? await orm.Courses.where((c) => c.courseId.in(courseIds)).all() : [];

  const courseById = new Map(courses.map((c) => [c.courseId, c]));
  const lessonById = new Map(lessons.map((l) => [l.lessonId, l]));
  const quizById = new Map(quizzes.map((q) => [q.quizId, q]));
  const skillById = new Map(skills.map((s) => [s.skillId, s]));
  const enrolled = new Set(enrollments.map((e) => e.courseId));

  return rows.map((row) => {
    const lesson = row.lessonId !== null ? lessonById.get(row.lessonId) : undefined;
    const course = lesson ? courseById.get(lesson.courseId) : undefined;
    const quiz = row.quizId !== null ? quizById.get(row.quizId) : undefined;
    const skill = skillById.get(row.skillId);
    return {
      recommendationId: row.recommendationId,
      type: row.lessonId !== null ? ("lesson" as const) : ("quiz" as const),
      lesson:
        lesson && course
          ? {
              lessonId: lesson.lessonId,
              title: lesson.title,
              courseId: course.courseId,
              courseTitle: course.title,
              isEnrolled: enrolled.has(course.courseId),
            }
          : null,
      quiz: quiz ? { quizId: quiz.quizId, title: quiz.title } : null,
      skill: {
        skillId: row.skillId,
        skillCode: skill?.skillCode ?? "UNKNOWN",
        name: skill?.name ?? "Unknown skill",
      },
      masteryProb: row.masteryProb,
      rank: row.rank,
      score: row.score,
      rationale: row.rationale,
      createdAt: row.createdAt,
      clickedAt: row.clickedAt,
    };
  });
};
