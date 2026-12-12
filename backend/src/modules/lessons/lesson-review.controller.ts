// Review of lessons in an approved course (schema.prisma, LessonStatus). The course stays live
// while its owner writes a new lesson or changes a published one:
//   new lesson:      draft -> pending_review -> published | rejected
//   edit a live one: published -> draft (unpublish, learners stop seeing it) -> the same review
// Lessons of a course that isn't approved yet are reviewed with the whole course instead.
import type { Request, Response } from "express";
import { and } from "@prisma/orm-postgres/orm-client";
import { db } from "../../prisma/db.ts";
import { httpError } from "../../shared/http-error.ts";
import type { PageQuery } from "../../shared/pagination.ts";
import { pageMeta, pageWindow } from "../../shared/pagination.ts";
import { audit } from "../admin/audit.service.ts";
import { notify, notifyMany } from "../community/notifications.service.ts";
import { buildLessonDetail } from "../courses/course-views.ts";
import { assertCourseOwner, findVisibleLesson } from "../courses/courses.service.ts";
import type { CourseRow, LessonStatus } from "../courses/courses.service.ts";

const orm = db.orm.public;
type Orm = typeof db.orm.public;
type LessonRow = NonNullable<Awaited<ReturnType<typeof orm.Lessons.first>>>;

// Moves a lesson to a new status if its status is still one of `from` (checked again in the
// UPDATE, so two requests racing can't both win), then runs `after` in the same transaction
const changeLessonStatus = async (
  lesson: LessonRow,
  from: LessonStatus[],
  changes: {
    status: LessonStatus;
    reviewFeedback?: string | null;
    submittedAt?: Temporal.Instant | null;
  },
  conflictMessage: string,
  after?: (txOrm: Orm, updated: LessonRow) => Promise<void>,
) => {
  if (!from.includes(lesson.status)) throw httpError(409, conflictMessage);
  return db.transaction(async (tx) => {
    const updated = await tx.orm.public.Lessons.where((l) =>
      and(l.lessonId.eq(lesson.lessonId), l.status.in(from)),
    ).update(changes);
    if (!updated) throw httpError(409, conflictMessage);
    if (after) await after(tx.orm.public, updated);
    return updated;
  });
};

const assertLiveCourse = (course: CourseRow) => {
  if (course.status !== "approved") {
    throw httpError(
      409,
      "Lessons are reviewed on their own only in an approved course; submit the course instead",
    );
  }
};

// POST /lessons/{id}/submit (owner): draft | rejected -> pending_review
const submitLesson = async (req: Request, res: Response) => {
  const { lesson, course } = await findVisibleLesson(req.value!.params!.lessonId, req.user!);
  assertCourseOwner(course, req.user!);
  assertLiveCourse(course);

  const [passage, quiz] = await Promise.all([
    orm.PassagesMedia.first({ lessonId: lesson.lessonId }),
    orm.Quizzes.first({ lessonId: lesson.lessonId }),
  ]);
  if (!lesson.content?.trim() && !passage && !quiz) {
    throw httpError(409, "Add the lesson's text, a passage or a quiz before submitting");
  }

  const updated = await changeLessonStatus(
    lesson,
    ["draft", "rejected"],
    { status: "pending_review", submittedAt: Temporal.Now.instant() },
    "Only a draft or rejected lesson can be submitted",
  );
  return res.status(200).json({
    lesson: await buildLessonDetail(updated, req.user!),
    message: "Lesson submitted for review",
  });
};

// POST /lessons/{id}/withdraw (owner): pending_review -> draft, to keep editing
const withdrawLesson = async (req: Request, res: Response) => {
  const { lesson, course } = await findVisibleLesson(req.value!.params!.lessonId, req.user!);
  assertCourseOwner(course, req.user!);

  const updated = await changeLessonStatus(
    lesson,
    ["pending_review"],
    { status: "draft" },
    "Only a lesson waiting for review can be withdrawn",
  );
  return res.status(200).json({
    lesson: await buildLessonDetail(updated, req.user!),
    message: "Lesson withdrawn to draft",
  });
};

// POST /lessons/{id}/unpublish (owner): published -> draft, to change a live lesson. Learners
// stop seeing it until an admin approves the changes; their progress and attempts are kept.
const unpublishLesson = async (req: Request, res: Response) => {
  const { lesson, course } = await findVisibleLesson(req.value!.params!.lessonId, req.user!);
  assertCourseOwner(course, req.user!);
  assertLiveCourse(course);

  const updated = await changeLessonStatus(
    lesson,
    ["published"],
    { status: "draft", reviewFeedback: null },
    "Only a published lesson can be unpublished",
  );
  return res.status(200).json({
    lesson: await buildLessonDetail(updated, req.user!),
    message: "Lesson unpublished. Submit it for review when your changes are ready",
  });
};

// POST /lessons/{id}/approve (admin): pending_review -> published. The course's learners hear
// about the new or updated lesson.
const approveLesson = async (req: Request, res: Response) => {
  const { lesson, course } = await findVisibleLesson(req.value!.params!.lessonId, req.user!);
  assertLiveCourse(course);
  const { feedback }: { feedback?: string } = req.value!.body;
  const admin = req.user!;

  const updated = await changeLessonStatus(
    lesson,
    ["pending_review"],
    { status: "published", reviewFeedback: feedback ? feedback : null },
    "Only a lesson waiting for review can be approved",
    async (txOrm, approved) => {
      await audit(txOrm, admin.userId, {
        action: "lesson.approve",
        targetType: "lesson",
        targetId: approved.lessonId,
        summary: `Approved the lesson "${approved.title}" in "${course.title}"`,
        details: feedback ? { feedback } : null,
      });
      await notify(txOrm, course.instructorId, {
        type: "lesson.approved",
        title: `Your lesson "${approved.title}" is live`,
        body: feedback || null,
        link: `/instructor/lessons/${approved.lessonId}`,
      });
      // A lesson learners have opened before was unpublished to be changed (unpublishLesson)
      const studied = await txOrm.LessonProgress.first({ lessonId: approved.lessonId });
      const enrolled = await txOrm.Enrollments.where({ courseId: course.courseId }).all();
      await notifyMany(
        txOrm,
        enrolled.map((e) => e.userId),
        {
          type: "course.new_lessons",
          title: `${studied ? "Updated" : "New"} lesson in "${course.title}"`,
          body: approved.title,
          link: `/courses/${course.courseId}`,
        },
      );
    },
  );
  return res.status(200).json({
    lesson: await buildLessonDetail(updated, req.user!),
    message: "Lesson approved",
  });
};

// POST /lessons/{id}/reject (admin): pending_review -> rejected, with feedback
const rejectLesson = async (req: Request, res: Response) => {
  const { lesson, course } = await findVisibleLesson(req.value!.params!.lessonId, req.user!);
  assertLiveCourse(course);
  const { feedback }: { feedback: string } = req.value!.body;
  const admin = req.user!;

  const updated = await changeLessonStatus(
    lesson,
    ["pending_review"],
    { status: "rejected", reviewFeedback: feedback },
    "Only a lesson waiting for review can be rejected",
    async (txOrm, rejected) => {
      await audit(txOrm, admin.userId, {
        action: "lesson.reject",
        targetType: "lesson",
        targetId: rejected.lessonId,
        summary: `Rejected the lesson "${rejected.title}" in "${course.title}"`,
        details: { feedback },
      });
      await notify(txOrm, course.instructorId, {
        type: "lesson.rejected",
        title: `Your lesson "${rejected.title}" needs changes`,
        body: feedback,
        link: `/instructor/lessons/${rejected.lessonId}`,
      });
    },
  );
  return res.status(200).json({
    lesson: await buildLessonDetail(updated, req.user!),
    message: "Lesson sent back with feedback",
  });
};

// GET /admin/lessons: lessons of approved courses waiting for review, oldest submission first
const listPendingLessons = async (req: Request, res: Response) => {
  const paging: PageQuery = req.value!.query;
  const pending = orm.Lessons.where({ status: "pending_review" });
  const { limit, offset } = pageWindow(paging);
  const [{ count }, rows] = await Promise.all([
    pending.aggregate((agg) => ({ count: agg.count() })),
    pending
      .orderBy([(l) => l.submittedAt.asc(), (l) => l.lessonId.asc()])
      .limit(limit)
      .offset(offset)
      .all(),
  ]);
  const courses =
    rows.length > 0
      ? await orm.Courses.where((c) => c.courseId.in(rows.map((r) => r.courseId))).all()
      : [];
  const instructors =
    courses.length > 0
      ? await orm.Users.where((u) => u.userId.in(courses.map((c) => c.instructorId))).all()
      : [];
  const courseById = new Map(courses.map((c) => [c.courseId, c]));
  const nameById = new Map(instructors.map((u) => [u.userId, u.fullName]));

  return res.status(200).json({
    lessons: rows.map((l) => {
      const course = courseById.get(l.courseId)!;
      return {
        lessonId: l.lessonId,
        title: l.title,
        kind: l.kind,
        submittedAt: l.submittedAt,
        course: {
          courseId: course.courseId,
          title: course.title,
          instructorName: nameById.get(course.instructorId) ?? null,
        },
      };
    }),
    ...pageMeta(count, paging),
    message: "Lessons waiting for review",
  });
};

export default {
  submitLesson,
  withdrawLesson,
  unpublishLesson,
  approveLesson,
  rejectLesson,
  listPendingLessons,
};
