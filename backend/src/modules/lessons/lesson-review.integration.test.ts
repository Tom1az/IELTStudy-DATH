import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";

import app from "../../app.ts";
import { db } from "../../prisma/db.ts";
import {
  authHeader,
  createTestCourse,
  createTestLesson,
  createTestQuestion,
  createTestSkill,
  createTestUser,
  enrollTestUser,
  resetDb,
} from "../../test/db.ts";

beforeEach(async () => {
  await resetDb();
});

const as = (userId: number) => ({ Authorization: authHeader(userId) });

const setUp = async () => {
  const { user: instructor } = await createTestUser({ role: "instructor" });
  const { user: admin } = await createTestUser({ role: "admin" });
  const { user: learner } = await createTestUser();
  const skill = await createTestSkill();
  const course = await createTestCourse({ instructorId: instructor.userId, status: "approved" });
  const live = await createTestLesson({ courseId: course.courseId, skillIds: [skill.skillId] });
  await enrollTestUser(learner.userId, course.courseId);

  const created = await request(app)
    .post(`/api/v1/courses/${course.courseId}/lessons`)
    .set(as(instructor.userId))
    .send({
      title: "New lesson",
      content: "Fresh content",
      kind: "core",
      orderIndex: 1,
      skills: [{ skillId: skill.skillId, weight: 1 }],
    });
  expect(created.status).toBe(201);
  return {
    instructor,
    admin,
    learner,
    course,
    live,
    draftId: created.body.lesson.lessonId as number,
  };
};

const lessonIdsOf = (res: request.Response) =>
  res.body.lessons.map((l: { lessonId: number }) => l.lessonId);

describe("lessons added to an approved course", () => {
  it("stay hidden from learners and editable by the owner until an admin approves them", async () => {
    const { instructor, admin, learner, course, live, draftId } = await setUp();

    // Learners see only the live lesson; the owner and admins see the draft too
    const learnerList = await request(app)
      .get(`/api/v1/courses/${course.courseId}/lessons`)
      .set(as(learner.userId));
    expect(lessonIdsOf(learnerList)).toEqual([live.lessonId]);
    const ownerList = await request(app)
      .get(`/api/v1/courses/${course.courseId}/lessons`)
      .set(as(instructor.userId));
    expect(lessonIdsOf(ownerList)).toEqual([live.lessonId, draftId]);
    expect(ownerList.body.lessons[1].status).toBe("draft");
    expect(
      (await request(app).get(`/api/v1/lessons/${draftId}`).set(as(learner.userId))).status,
    ).toBe(404);
    expect(
      (await request(app).get(`/api/v1/lessons/${draftId}`).set(as(admin.userId))).status,
    ).toBe(200);

    // The draft takes a passage and a quiz
    const passage = await request(app).post("/api/v1/passages").set(as(instructor.userId)).send({
      lessonId: draftId,
      type: "reading_text",
      title: "Text",
      content: "Read me",
      orderIndex: 0,
    });
    expect(passage.status).toBe(201);
    const question = await createTestQuestion({ createdById: instructor.userId });
    const quiz = await request(app)
      .post("/api/v1/quizzes")
      .set(as(instructor.userId))
      .send({
        kind: "lesson",
        lessonId: draftId,
        title: "Check",
        questionIds: [question.questionId],
      });
    expect(quiz.status).toBe(201);
    // The published lesson is locked until it is unpublished
    const lockedEdit = await request(app)
      .patch(`/api/v1/lessons/${live.lessonId}`)
      .set(as(instructor.userId))
      .send({ title: "Changed" });
    expect(lockedEdit.status).toBe(409);

    // Submitted: locked for the owner, in the admin's queue
    const submitted = await request(app)
      .post(`/api/v1/lessons/${draftId}/submit`)
      .set(as(instructor.userId));
    expect(submitted.status).toBe(200);
    expect(submitted.body.lesson.status).toBe("pending_review");
    expect(
      (
        await request(app)
          .patch(`/api/v1/lessons/${draftId}`)
          .set(as(instructor.userId))
          .send({ title: "Too late" })
      ).status,
    ).toBe(409);
    const queue = await request(app).get("/api/v1/admin/lessons").set(as(admin.userId));
    expect(queue.body.lessons).toMatchObject([
      { lessonId: draftId, course: { courseId: course.courseId } },
    ]);

    // Rejected with feedback: the owner hears about it and can edit again
    expect(
      (await request(app).post(`/api/v1/lessons/${draftId}/reject`).set(as(admin.userId)).send({}))
        .status,
    ).toBe(400);
    const rejected = await request(app)
      .post(`/api/v1/lessons/${draftId}/reject`)
      .set(as(admin.userId))
      .send({ feedback: "Add an example" });
    expect(rejected.body.lesson).toMatchObject({
      status: "rejected",
      reviewFeedback: "Add an example",
    });
    expect(
      (
        await request(app)
          .patch(`/api/v1/lessons/${draftId}`)
          .set(as(instructor.userId))
          .send({ content: "Fresh content, with an example" })
      ).status,
    ).toBe(200);

    // Approved: live for learners, who are told about it
    await request(app).post(`/api/v1/lessons/${draftId}/submit`).set(as(instructor.userId));
    const approved = await request(app)
      .post(`/api/v1/lessons/${draftId}/approve`)
      .set(as(admin.userId))
      .send({});
    expect(approved.status).toBe(200);
    expect(approved.body.lesson.status).toBe("published");
    const after = await request(app)
      .get(`/api/v1/courses/${course.courseId}/lessons`)
      .set(as(learner.userId));
    expect(lessonIdsOf(after)).toEqual([live.lessonId, draftId]);

    const learnerNotes = await db.orm.public.Notifications.where({ userId: learner.userId }).all();
    expect(learnerNotes.map((n) => n.type)).toEqual(["course.new_lessons"]);
    const instructorNotes = await db.orm.public.Notifications.where({
      userId: instructor.userId,
    }).all();
    expect(instructorNotes.map((n) => n.type).sort()).toEqual([
      "lesson.approved",
      "lesson.rejected",
    ]);
    const audit = await db.orm.public.AdminAuditLogs.where({ actorId: admin.userId }).all();
    expect(audit.map((a) => a.action).sort()).toEqual(["lesson.approve", "lesson.reject"]);
  });

  it("refuses review steps out of order, by the wrong person, or in a course that isn't live", async () => {
    const { instructor, admin, learner, draftId } = await setUp();
    expect(
      (await request(app).post(`/api/v1/lessons/${draftId}/approve`).set(as(admin.userId)).send({}))
        .status,
    ).toBe(409);
    expect(
      (await request(app).post(`/api/v1/lessons/${draftId}/submit`).set(as(learner.userId))).status,
    ).toBe(403);
    await request(app).post(`/api/v1/lessons/${draftId}/submit`).set(as(instructor.userId));
    expect(
      (
        await request(app)
          .post(`/api/v1/lessons/${draftId}/approve`)
          .set(as(instructor.userId))
          .send({})
      ).status,
    ).toBe(403);
    const withdrawn = await request(app)
      .post(`/api/v1/lessons/${draftId}/withdraw`)
      .set(as(instructor.userId));
    expect(withdrawn.body.lesson.status).toBe("draft");

    const draftCourse = await createTestCourse({ instructorId: instructor.userId });
    const lesson = await createTestLesson({ courseId: draftCourse.courseId });
    expect(
      (
        await request(app)
          .post(`/api/v1/lessons/${lesson.lessonId}/submit`)
          .set(as(instructor.userId))
      ).status,
    ).toBe(409);
  });

  it("unpublishes a live lesson to change it, and puts it back once an admin approves", async () => {
    const { instructor, admin, learner, course, live } = await setUp();
    await db.orm.public.LessonProgress.create({
      userId: learner.userId,
      lessonId: live.lessonId,
      status: "in_progress",
    });

    // Only the owner, only a published lesson
    expect(
      (
        await request(app)
          .post(`/api/v1/lessons/${live.lessonId}/unpublish`)
          .set(as(learner.userId))
      ).status,
    ).toBe(403);
    const unpublished = await request(app)
      .post(`/api/v1/lessons/${live.lessonId}/unpublish`)
      .set(as(instructor.userId));
    expect(unpublished.status).toBe(200);
    expect(unpublished.body.lesson.status).toBe("draft");
    expect(
      (
        await request(app)
          .post(`/api/v1/lessons/${live.lessonId}/unpublish`)
          .set(as(instructor.userId))
      ).status,
    ).toBe(409);

    // Learners stop seeing it; the owner edits it, but can't delete what learners studied
    const learnerList = await request(app)
      .get(`/api/v1/courses/${course.courseId}/lessons`)
      .set(as(learner.userId));
    expect(lessonIdsOf(learnerList)).not.toContain(live.lessonId);
    const edited = await request(app)
      .patch(`/api/v1/lessons/${live.lessonId}`)
      .set(as(instructor.userId))
      .send({ title: "Clearer title" });
    expect(edited.status).toBe(200);
    expect(
      (await request(app).delete(`/api/v1/lessons/${live.lessonId}`).set(as(instructor.userId)))
        .status,
    ).toBe(409);

    await request(app).post(`/api/v1/lessons/${live.lessonId}/submit`).set(as(instructor.userId));
    const approved = await request(app)
      .post(`/api/v1/lessons/${live.lessonId}/approve`)
      .set(as(admin.userId))
      .send({});
    expect(approved.body.lesson.status).toBe("published");
    expect(approved.body.lesson.title).toBe("Clearer title");
    const notes = await db.orm.public.Notifications.where({ userId: learner.userId }).all();
    expect(notes.map((n) => n.title)).toEqual([`Updated lesson in "${course.title}"`]);
  });

  it("publishes every lesson when the whole course is approved again", async () => {
    const { instructor, admin, course, draftId } = await setUp();
    await request(app)
      .post(`/api/v1/courses/${course.courseId}/withdraw`)
      .set(as(instructor.userId));
    await request(app).post(`/api/v1/courses/${course.courseId}/submit`).set(as(instructor.userId));
    const approved = await request(app)
      .post(`/api/v1/courses/${course.courseId}/approve`)
      .set(as(admin.userId))
      .send({});
    expect(approved.status).toBe(200);
    const lesson = await db.orm.public.Lessons.first({ lessonId: draftId });
    expect(lesson!.status).toBe("published");
  });
});
