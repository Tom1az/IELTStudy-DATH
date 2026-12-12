// Building blocks shared by the seed scripts: create lessons, and quizzes with their passages,
// questions and skill tags. Each takes the ORM of the running transaction.
import { db } from "./db.ts";
import { varchar } from "../shared/db-types.ts";
import type { QuestionGroup, SeedLesson, SeedPassage } from "./seed-data.ts";

// The model collections we write to. Inside a transaction we use tx.orm.public, which has the same type.
export type Orm = typeof db.orm.public;

// skill code -> skill_id; throws for a code that is not in the skills table
export type SkillIdOf = (code: string) => number;

// Reads the skills table into a lookup, for scripts that run after the skills exist
export const loadSkillIds = async (orm: Orm): Promise<SkillIdOf> => {
  const ids = new Map<string, number>();
  for (const skill of await orm.Skills.all()) {
    ids.set(skill.skillCode, skill.skillId);
  }
  return (code) => {
    const id = ids.get(code);
    if (id === undefined) {
      throw new Error(`Seed data uses an unknown skill code: ${code}`);
    }
    return id;
  };
};

// Creates the passages and questions of a quiz, tags each question with its skills (the Q-matrix)
// and adds it to the quiz in order
export const createQuizQuestions = async (
  orm: Orm,
  skillIdOf: SkillIdOf,
  quizId: number,
  groups: QuestionGroup[],
  createdById: number,
  lessonId: number | null,
) => {
  let orderIndex = 0;

  for (const group of groups) {
    let passageId: number | null = null;
    if (group.passage) {
      const passage = await orm.PassagesMedia.create({
        lessonId,
        createdById,
        type: group.passage.type,
        title: varchar<255>(group.passage.title),
        content: group.passage.content,
        mediaPath: group.passage.mediaPath ? varchar<1024>(group.passage.mediaPath) : null,
      });
      passageId = passage.passageId;
    }

    for (const question of group.questions) {
      const row = await orm.Questions.create({
        passageId,
        createdById,
        questionType: question.type,
        questionText: question.text,
        options: question.options ?? null,
        answerKey: question.answer,
        explanation: question.explanation ?? null,
        difficulty: question.difficulty ?? 3,
      });

      for (const code in question.skills) {
        await orm.QuestionSkills.create({
          questionId: row.questionId,
          skillId: skillIdOf(code),
          weight: question.skills[code],
        });
      }

      await orm.QuizQuestions.create({ quizId, questionId: row.questionId, orderIndex });
      orderIndex++;
    }
  }
};

// Creates one lesson with its skill tags and media, and returns its id.
// `createdById` owns the media passages; it is needed only when the lesson has media.
export const createLesson = async (
  orm: Orm,
  skillIdOf: SkillIdOf,
  courseId: number,
  lesson: SeedLesson,
  kind: "core" | "remedial",
  orderIndex: number,
  createdById?: number,
) => {
  const row = await orm.Lessons.create({
    courseId,
    title: varchar<255>(lesson.title),
    content: lesson.content,
    kind,
    orderIndex,
  });

  for (const code in lesson.skills) {
    await orm.LessonSkills.create({
      lessonId: row.lessonId,
      skillId: skillIdOf(code),
      weight: lesson.skills[code],
    });
  }

  for (const [index, media] of (lesson.media ?? []).entries()) {
    if (createdById === undefined) {
      throw new Error(`Lesson "${lesson.title}" has media but no owner for it`);
    }
    await createLessonPassage(orm, row.lessonId, createdById, media, index);
  }
  return row.lessonId;
};

// Adds a reading text, recording or video to a lesson page
export const createLessonPassage = (
  orm: Orm,
  lessonId: number,
  createdById: number,
  passage: SeedPassage,
  orderIndex: number,
) =>
  orm.PassagesMedia.create({
    lessonId,
    createdById,
    type: passage.type,
    title: varchar<255>(passage.title),
    content: passage.content,
    mediaPath: passage.mediaPath ? varchar<1024>(passage.mediaPath) : null,
    orderIndex,
  });
