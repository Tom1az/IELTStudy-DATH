// Course progress: the share of a course's core lessons a learner has completed. Remedial lessons
// don't count. Shared by the learner's enrolments, the instructor's learner list and the admin
// statistics, so all three always agree.
import { and } from "@prisma/orm-postgres/orm-client";
import { db } from "../../prisma/db.ts";

const orm = db.orm.public;

// 0–100, rounded. A course without core lessons counts as 0%, so nobody divides by zero.
export const progressPercent = (completed: number, total: number) =>
  total === 0 ? 0 : Math.round((completed / total) * 100);

// Loads the core lessons of `courseIds` and the completions of `userIds` (every learner when
// omitted) with two queries, and answers per course and per (learner, course).
export const loadCoreProgress = async (courseIds: number[], userIds?: number[]) => {
  const coreLessons =
    courseIds.length > 0
      ? await orm.Lessons.where((l) =>
          and(l.courseId.in(courseIds), l.kind.eq("core"), l.status.eq("published")),
        )
          .select("lessonId", "courseId")
          .all()
      : [];
  const completed =
    coreLessons.length > 0 && (userIds === undefined || userIds.length > 0)
      ? await orm.LessonProgress.where((p) =>
          and(
            p.status.eq("completed"),
            p.lessonId.in(coreLessons.map((l) => l.lessonId)),
            ...(userIds ? [p.userId.in(userIds)] : []),
          ),
        )
          .select("userId", "lessonId")
          .all()
      : [];

  const courseOfLesson = new Map(coreLessons.map((l) => [l.lessonId, l.courseId]));
  const coreCount = new Map<number, number>();
  for (const lesson of coreLessons) {
    coreCount.set(lesson.courseId, (coreCount.get(lesson.courseId) ?? 0) + 1);
  }
  const done = new Map<string, number>();
  for (const row of completed) {
    const key = `${row.userId}:${courseOfLesson.get(row.lessonId)}`;
    done.set(key, (done.get(key) ?? 0) + 1);
  }

  const totalCoreLessons = (courseId: number) => coreCount.get(courseId) ?? 0;
  const completedLessons = (userId: number, courseId: number) =>
    done.get(`${userId}:${courseId}`) ?? 0;
  return {
    totalCoreLessons,
    completedLessons,
    // { completedLessons, totalCoreLessons, progressPercent } for one learner in one course
    of: (userId: number, courseId: number) => {
      const total = totalCoreLessons(courseId);
      const completedCount = Math.min(total, completedLessons(userId, courseId));
      return {
        completedLessons: completedCount,
        totalCoreLessons: total,
        progressPercent: progressPercent(completedCount, total),
      };
    },
  };
};
