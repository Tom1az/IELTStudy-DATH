// Access rules for quizzes, used by controllers/quizzes.ts. They come from the API contract and
// docs/ERD.md ("Content edit rights", "Locked content").
import { db } from "../../prisma/db.ts";
import { httpError } from "../../shared/http-error.ts";
import type { PublicUser } from "../../shared/public-user.ts";
import { assertCanOpenLesson } from "../adaptive/gating.service.ts";
import {
  assertEditable,
  canSeeCourse,
  canSeeLesson,
  isCourseOwner,
} from "../courses/courses.service.ts";
import type { LessonStatus } from "../courses/courses.service.ts";
import type { CourseRow } from "../courses/courses.service.ts";
const orm = db.orm.public;

// The model collections we write to. Inside a transaction we use tx.orm.public, which has the same type.
type Orm = typeof db.orm.public;

export type QuizKind = "diagnostic" | "lesson" | "practice";

// A quiz row as the database returns it
export type QuizRow = {
  quizId: number;
  kind: QuizKind;
  lessonId: number | null;
  createdById: number;
  title: string;
  description: string | null;
  timeLimitSeconds: number | null;
};

// "author" includes answers, explanations and skill weights; "learner" leaves them out
export type QuizView = "author" | "learner";

// Loads a quiz and the course of its lesson (null for the diagnostic, which has no lesson).
// A quiz in a course the user may not see gets the same 404 as a missing one.
export const findVisibleQuiz = async (quizId: number, user: PublicUser) => {
  const quiz = await orm.Quizzes.first({ quizId });
  if (!quiz) {
    throw httpError(404, "Quiz not found");
  }
  if (quiz.lessonId === null) {
    return { quiz, course: null, lesson: null };
  }

  const lesson = await orm.Lessons.first({ lessonId: quiz.lessonId });
  const course = lesson ? await orm.Courses.first({ courseId: lesson.courseId }) : null;
  if (!lesson || !course || !canSeeCourse(course, user) || !canSeeLesson(lesson, course, user)) {
    throw httpError(404, "Quiz not found");
  }
  return { quiz, course, lesson };
};

// Who sees the answers: the quiz's creator, the instructor who owns its course, and admins
const isQuizAuthor = (quiz: QuizRow, course: CourseRow | null, user: PublicUser) => {
  if (user.role === "admin") return true;
  if (quiz.createdById === user.userId) return true;
  return course !== null && isCourseOwner(course, user);
};

// Loads a quiz for GET /quizzes/{id} and decides which view the caller gets. Everyone who isn't
// an author gets the learner view, with the same rule as opening the quiz's lesson: learners
// must be enrolled. Anyone may see the diagnostic's learner view.
export const findQuizForViewer = async (quizId: number, user: PublicUser) => {
  const { quiz, course } = await findVisibleQuiz(quizId, user);

  let view: QuizView = "author";
  if (!isQuizAuthor(quiz, course, user)) {
    if (course !== null) {
      const lesson = (await db.orm.public.Lessons.first({ lessonId: quiz.lessonId! }))!;
      await assertCanOpenLesson(lesson, course, user);
    }
    view = "learner";
  }
  return { quiz, view };
};

// Quizzes are edited by their creator or an admin (docs/ERD.md, "Content edit rights")
export const findOwnQuiz = async (quizId: number, user: PublicUser) => {
  const { quiz, course, lesson } = await findVisibleQuiz(quizId, user);
  if (user.role !== "admin" && quiz.createdById !== user.userId) {
    throw httpError(403, "Only the quiz's creator or an admin can do this");
  }
  return { quiz, course, lesson };
};

// Locked content: a quiz changes only while its lesson can (courses.service, assertEditable; the
// diagnostic has no course). A quiz learners have taken can change too: its past attempts keep
// the questions they were taken with (freezeAttempts), so their grades and reviews stay as they were.
export const assertQuizEditable = async (
  _quiz: QuizRow,
  course: CourseRow | null,
  lesson: { status: LessonStatus } | null = null,
) => {
  if (course !== null) {
    assertEditable(course, lesson ?? undefined);
  }
};

// Before a quiz's question list changes: attempts from before quiz_attempts.question_ids get the
// list they were taken with (the quiz's current one, which couldn't change until now), and
// unfinished attempts are discarded: they hold no graded answers, and the learner starts again
// on the new questions.
export const freezeAttempts = async (tx: Orm, quizId: number) => {
  const current = (
    await tx.QuizQuestions.where({ quizId })
      .orderBy((qq) => qq.orderIndex.asc())
      .all()
  ).map((link) => link.questionId);
  const attempts = await tx.QuizAttempts.where({ quizId }).all();
  for (const attempt of attempts) {
    if (attempt.completedAt === null) {
      await tx.QuizAttempts.where({ attemptId: attempt.attemptId }).delete();
    } else if (!Array.isArray(attempt.questionIds)) {
      await tx.QuizAttempts.where({ attemptId: attempt.attemptId }).update({
        questionIds: current,
      });
    }
  }
  return current;
};

// Every question must exist (400 otherwise), and instructors may only use questions they created
export const assertCanUseQuestions = async (questionIds: number[], user: PublicUser) => {
  const questions = await orm.Questions.where((q) => q.questionId.in(questionIds))
    .select("questionId", "createdById")
    .all();

  const creatorById = new Map<number, number>();
  for (const question of questions) {
    creatorById.set(question.questionId, question.createdById);
  }

  for (const questionId of questionIds) {
    const creatorId = creatorById.get(questionId);
    if (creatorId === undefined) {
      throw httpError(400, `Unknown question id: ${questionId}`);
    }
    if (user.role !== "admin" && creatorId !== user.userId) {
      throw httpError(403, `You can only use your own questions (question ${questionId})`);
    }
  }
};

// Replaces a quiz's whole question list. The position in `questionIds` is the question's order.
export const replaceQuizQuestions = async (tx: Orm, quizId: number, questionIds: number[]) => {
  const current = await freezeAttempts(tx, quizId);
  if (current.length === questionIds.length && current.every((id, i) => id === questionIds[i])) {
    return;
  }
  await tx.QuizQuestions.where({ quizId }).deleteAll();
  for (let index = 0; index < questionIds.length; index++) {
    await tx.QuizQuestions.create({ quizId, questionId: questionIds[index]!, orderIndex: index });
  }
};
