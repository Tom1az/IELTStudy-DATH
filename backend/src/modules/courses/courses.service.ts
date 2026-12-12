// Access rules for courses and the lessons inside them, shared by the course, lesson and
// passage controllers. The rules come from the API contract and docs/ERD.md
// ("Course status transitions", "Content edit rights", "Locked content").
import { and } from "@prisma/orm-postgres/orm-client";
import { db } from "../../prisma/db.ts";
import { httpError } from "../../shared/http-error.ts";
import type { PublicUser } from "../../shared/public-user.ts";
import { varchar } from "../../shared/db-types.ts";
import { notify } from "../community/notifications.service.ts";

const Courses = db.orm.public.Courses;
const Lessons = db.orm.public.Lessons;
const Enrollments = db.orm.public.Enrollments;

export type CourseStatus = "draft" | "pending_review" | "approved" | "rejected" | "archived";
export type CourseLevel = "beginner" | "intermediate" | "advanced";

// A course row as the database returns it
export type CourseRow = {
  courseId: number;
  instructorId: number;
  title: string;
  description: string | null;
  targetLevel: CourseLevel;
  status: CourseStatus;
  reviewFeedback: string | null;
  reviewedById: number | null;
  submittedAt: Temporal.Instant | null;
  reviewedAt: Temporal.Instant | null;
  createdAt: Temporal.Instant;
  updatedAt: Temporal.Instant;
};

export type LessonRow = {
  lessonId: number;
  courseId: number;
  title: string;
  content: string | null;
  kind: "core" | "remedial";
  orderIndex: number;
  status: LessonStatus;
  reviewFeedback: string | null;
  submittedAt: Temporal.Instant | null;
  createdAt: Temporal.Instant;
  updatedAt: Temporal.Instant;
};

// Content inside a course (lessons, passages, quizzes) may only change in these statuses
export const EDITABLE_STATUSES: CourseStatus[] = ["draft", "rejected"];

// A lesson's own review state (schema.prisma, LessonStatus). Only lessons added to an approved
// course use it: they are drafts until an admin approves them.
export type LessonStatus = "published" | "draft" | "pending_review" | "rejected";

// Learners and guests see published lessons only; the owner and admins see every lesson
export const canSeeLesson = (
  lesson: { status: LessonStatus },
  course: CourseRow,
  user: PublicUser | undefined,
) => {
  if (lesson.status === "published") return true;
  if (!user) return false;
  return user.role === "admin" || isCourseOwner(course, user);
};

export const isCourseOwner = (course: CourseRow, user: PublicUser) => {
  return course.instructorId === user.userId;
};

// Everyone sees approved courses, guests (no user) included. Other statuses are visible only to
// the owner and admins.
export const canSeeCourse = (course: CourseRow, user: PublicUser | undefined) => {
  if (course.status === "approved") return true;
  if (!user) return false;
  if (user.role === "admin") return true;
  return isCourseOwner(course, user);
};

// Loads a course the user may see. A course they may not see gets the same 404 as a missing
// one, so the API doesn't reveal that it exists.
export const findVisibleCourse = async (courseId: number, user: PublicUser | undefined) => {
  const course = await Courses.first({ courseId });
  if (!course || !canSeeCourse(course, user)) {
    throw httpError(404, "Course not found");
  }
  return course;
};

// Loads a lesson and its course, with the same visibility rule as the course
export const findVisibleLesson = async (lessonId: number, user: PublicUser) => {
  const lesson = await Lessons.first({ lessonId });
  if (!lesson) {
    throw httpError(404, "Lesson not found");
  }

  const course = await Courses.first({ courseId: lesson.courseId });
  if (!course || !canSeeCourse(course, user) || !canSeeLesson(lesson, course, user)) {
    throw httpError(404, "Lesson not found");
  }

  return { lesson, course };
};

export const assertCourseOwner = (course: CourseRow, user: PublicUser) => {
  if (!isCourseOwner(course, user)) {
    throw httpError(403, "Only the course's instructor can do this");
  }
};

// Who may change content, and when (docs/ERD.md, "Locked content"): a course can be edited while
// it is a draft or was rejected. In a live (approved) course the course details can still be
// edited (admins hear about it, noteLiveEdit), but a lesson only while it is a draft or was sent
// back: a published lesson is unpublished first (lesson-review.controller, unpublishLesson), and
// learners see it again once an admin approves the changes. Content is locked while an admin
// reviews it and once the course is archived. Learners' history has its own locks: answered
// questions and attempted quizzes never change (questions.service, quizzes.service).
export const assertEditable = (course: CourseRow, lesson?: { status: LessonStatus }) => {
  if (EDITABLE_STATUSES.includes(course.status)) return;
  if (course.status === "approved") {
    if (!lesson || lesson.status === "draft" || lesson.status === "rejected") return;
    throw httpError(
      409,
      lesson.status === "published"
        ? "This lesson is live. Unpublish it to edit it: learners see it again once an admin approves your changes"
        : "This lesson is waiting for an admin's review, so it is locked. Withdraw it to edit it",
    );
  }
  throw httpError(
    409,
    course.status === "pending_review"
      ? "The course is waiting for an admin's review, so it is locked. Withdraw it to draft to edit it"
      : "An archived course can't be edited",
  );
};

// After an edit to a live course's details: tell the admins, so they can look at it. At most
// one notification per course per admin an hour, however many saves there are.
export const noteLiveEdit = async (course: CourseRow, editor: PublicUser, what: string) => {
  if (course.status !== "approved") return;
  try {
    const link = varchar<1024>(`/admin/courses/${course.courseId}`);
    const since = Temporal.Now.instant().subtract({ hours: 1 });
    const admins = await db.orm.public.Users.where({ role: "admin", isActive: true })
      .select("userId")
      .all();
    for (const { userId } of admins) {
      const recent = await db.orm.public.Notifications.where((n) =>
        and(n.userId.eq(userId), n.link.eq(link), n.createdAt.gte(since)),
      ).first();
      if (recent) continue;
      await notify(db.orm.public, userId, {
        type: "course.live_edit",
        title: `${editor.fullName} edited the live course "${course.title}"`,
        body: `Changed: ${what}. Learners already see it.`,
        link,
      });
    }
  } catch (err) {
    // The edit itself is saved; a missed notification mustn't fail it
    console.warn("Could not notify admins of a live edit:", err);
  }
};

export const isEnrolled = async (userId: number, courseId: number) => {
  const enrollment = await Enrollments.first({ userId, courseId });
  return enrollment !== null;
};

// Learners' access to a lesson's content (enrolment, remedial lessons, gating) is decided in
// modules/adaptive/gating.service.ts (assertCanOpenLesson).

type StatusChanges = {
  status: CourseStatus;
  reviewFeedback?: string | null;
  reviewedById?: number | null;
  submittedAt?: Temporal.Instant;
  reviewedAt?: Temporal.Instant;
};

// Moves a course to a new status, but only if its status is one of `from`.
// The status is checked twice:
// 1. on the row we already loaded, to answer with a clear 409;
// 2. in the UPDATE's WHERE clause. If another request changed the status in between (say an
//    admin approved the course while the owner withdrew it), the UPDATE matches no row, so
//    this request gets a 409 instead of overwriting the other change.
// Step 2 must be ONE SQL statement, so it uses updateAndCount. The ORM's update() reads the
// matching row first and then updates it by id alone, which lets two parallel changes both
// pass the check (backend/CLAUDE.md, Prisma notes).
// `afterChange` runs in the same transaction, after the update: the audit log entry and the
// notifications that announce the change are saved with it or not at all.
export const changeCourseStatus = async (
  course: CourseRow,
  from: CourseStatus[],
  changes: StatusChanges,
  conflictMessage: string,
  afterChange?: (orm: typeof db.orm.public, updated: CourseRow) => Promise<void>,
) => {
  if (!from.includes(course.status)) {
    throw httpError(409, conflictMessage);
  }

  return db.transaction(async (tx) => {
    const orm = tx.orm.public;
    const updatedCount = await orm.Courses.where((c) =>
      and(c.courseId.eq(course.courseId), c.status.in(from)),
    ).updateAndCount(changes);

    if (updatedCount === 0) {
      throw httpError(409, conflictMessage);
    }
    // We updated this row a moment ago, so it exists
    const updated = (await orm.Courses.first({ courseId: course.courseId }))!;
    if (afterChange) await afterChange(orm, updated);
    return updated;
  });
};
