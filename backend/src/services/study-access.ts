// Who may open a lesson and take its quiz. One rule on top of assertCanStudy (services/courses.ts):
//
//   A remedial lesson of an APPROVED course is open to every learner, enrolled or not.
//   Everything else (core lessons, anything in a course that isn't approved) still needs enrolment.
//
// Why: the recommender may point a learner at a remedial lesson from a course they haven't joined
// (the card says isEnrolled: false). Without this rule that link ended in 403. docs/plans/
// phase-3-bkt-decisions.md section 4. Locking is separate and unchanged: remedial lessons are never locked.
import { db } from "../prisma/db.ts";
import { httpError } from "../utils/http-error.ts";
import type { PublicUser } from "../utils/public-user.ts";
import { assertCanStudy } from "./courses.ts";
import type { CourseRow } from "./courses.ts";

const orm = db.orm.public;

export const assertCanStudyLesson = async (
  course: CourseRow,
  lesson: { kind: "core" | "remedial" },
  user: PublicUser,
) => {
  if (user.role === "learner" && lesson.kind === "remedial" && course.status === "approved") {
    return;
  }
  await assertCanStudy(course, user);
};

// Same rule for a quiz that belongs to a lesson (quiz view and starting an attempt)
export const assertCanStudyQuiz = async (
  course: CourseRow,
  quiz: { lessonId: number | null },
  user: PublicUser,
) => {
  const lesson = quiz.lessonId === null ? null : await orm.Lessons.first({ lessonId: quiz.lessonId });
  if (!lesson) throw httpError(404, "Quiz not found");
  await assertCanStudyLesson(course, lesson, user);
};
