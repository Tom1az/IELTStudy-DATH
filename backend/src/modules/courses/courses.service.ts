// Access rules for courses and the lessons inside them, shared by the course, lesson and
// passage controllers. The rules come from the API contract and docs/ERD.md
// ("Course status transitions", "Content edit rights", "Locked content").
import { and } from "@prisma/orm-postgres/orm-client";
import { db } from "../../prisma/db.ts";
import { httpError } from "../../shared/http-error.ts";
import type { PublicUser } from "../../shared/public-user.ts";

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

// The statuses in which a lesson of an approved course can still be edited by its owner
export const LESSON_DRAFT_STATUSES: LessonStatus[] = ["draft", "rejected"];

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

// Locked content: an approved course must be withdrawn to draft before it can change. The one
// exception is a lesson added to the approved course that is still a draft (or was rejected):
// pass that lesson, and its content can change until it is submitted for review.
export const assertEditable = (course: CourseRow, lesson?: { status: LessonStatus }) => {
  if (EDITABLE_STATUSES.includes(course.status)) return;
  if (course.status === "approved" && lesson && LESSON_DRAFT_STATUSES.includes(lesson.status)) {
    return;
  }
  throw httpError(
    409,
    course.status === "approved" && lesson
      ? "This lesson is live or waiting for review, so it is locked. Add a new lesson, or withdraw the course to draft"
      : "Only draft or rejected courses can be edited",
  );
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
