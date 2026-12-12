import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import app from "../../app.ts";
import { db } from "../../prisma/db.ts";
import {
  authHeader,
  createAnsweredQuiz,
  createTestCourse,
  createTestLesson,
  createTestUser,
  resetDb,
} from "../../test/db.ts";

// Never call Supabase from tests (see src/test/fake-storage.ts)
vi.mock("./storage.service.ts", () => import("../../test/fake-storage.ts"));

beforeEach(async () => {
  await resetDb();
});

// An instructor with a draft course and one lesson in it
const setUpLesson = async () => {
  const { user: instructor } = await createTestUser({ role: "instructor" });
  const course = await createTestCourse({ instructorId: instructor.userId });
  const lesson = await createTestLesson({ courseId: course.courseId });
  return { instructor, course, lesson };
};

describe("POST /api/v1/passages", () => {
  it("creates a reading passage in the instructor's lesson", async () => {
    const { instructor, lesson } = await setUpLesson();

    const res = await request(app)
      .post("/api/v1/passages")
      .set("Authorization", authHeader(instructor.userId))
      .send({
        lessonId: lesson.lessonId,
        type: "reading_text",
        title: "The first coffee houses",
        content: "Coffee was first cultivated in Yemen.",
      });

    expect(res.status).toBe(201);
    expect(res.body.passage).toMatchObject({
      lessonId: lesson.lessonId,
      type: "reading_text",
      content: "Coffee was first cultivated in Yemen.",
      mediaPath: null,
      mediaUrl: null,
      orderIndex: 0,
    });
  });

  it("checks the payload: reading text needs content, audio needs mediaPath", async () => {
    const { instructor, lesson } = await setUpLesson();
    const asInstructor = authHeader(instructor.userId);

    const noContent = await request(app)
      .post("/api/v1/passages")
      .set("Authorization", asInstructor)
      .send({ lessonId: lesson.lessonId, type: "reading_text" });
    expect(noContent.status).toBe(400);

    const noMedia = await request(app)
      .post("/api/v1/passages")
      .set("Authorization", asInstructor)
      .send({ lessonId: lesson.lessonId, type: "listening_audio", content: "Transcript" });
    expect(noMedia.status).toBe(400);

    const audio = await request(app)
      .post("/api/v1/passages")
      .set("Authorization", asInstructor)
      .send({ lessonId: lesson.lessonId, type: "listening_audio", mediaPath: "2/part1.mp3" });
    expect(audio.status).toBe(201);
  });

  it("lets only admins create a passage without a lesson", async () => {
    const { user: instructor } = await createTestUser({ role: "instructor" });
    const { user: admin } = await createTestUser({ role: "admin" });
    const body = { type: "reading_text", content: "Diagnostic passage" };

    const byInstructor = await request(app)
      .post("/api/v1/passages")
      .set("Authorization", authHeader(instructor.userId))
      .send(body);
    expect(byInstructor.status).toBe(403);

    const byAdmin = await request(app)
      .post("/api/v1/passages")
      .set("Authorization", authHeader(admin.userId))
      .send(body);
    expect(byAdmin.status).toBe(201);
    expect(byAdmin.body.passage.lessonId).toBeNull();
  });

  it("refuses someone else's lesson (403), a course in review (409) and learners (403), and tells admins of a live edit", async () => {
    const { user: owner } = await createTestUser({ role: "instructor" });
    const { user: other } = await createTestUser({ role: "instructor" });
    const { user: learner } = await createTestUser();
    const { user: admin } = await createTestUser({ role: "admin" });
    const inReview = await createTestCourse({
      instructorId: owner.userId,
      status: "pending_review",
    });
    const lesson = await createTestLesson({ courseId: inReview.courseId });
    const body = { lessonId: lesson.lessonId, type: "reading_text", content: "Text" };

    // A live (approved) course can be edited: learners see it at once, and admins hear of it
    const live = await createTestCourse({ instructorId: owner.userId, status: "approved" });
    const liveLesson = await createTestLesson({ courseId: live.courseId });
    for (let i = 0; i < 2; i++) {
      const added = await request(app)
        .post("/api/v1/passages")
        .set("Authorization", authHeader(owner.userId))
        .send({ ...body, lessonId: liveLesson.lessonId });
      expect(added.status).toBe(201);
    }
    const notes = (await db.orm.public.Notifications.where({ userId: admin.userId }).all()).filter(
      (n) => n.type === "course.live_edit",
    );
    expect(notes).toHaveLength(1); // two saves, one notification
    expect(notes[0].link).toBe(`/admin/courses/${live.courseId}`);

    const byOther = await request(app)
      .post("/api/v1/passages")
      .set("Authorization", authHeader(other.userId))
      .send({ ...body, lessonId: liveLesson.lessonId });
    expect(byOther.status).toBe(403);

    const locked = await request(app)
      .post("/api/v1/passages")
      .set("Authorization", authHeader(owner.userId))
      .send(body);
    expect(locked.status).toBe(409);

    const byLearner = await request(app)
      .post("/api/v1/passages")
      .set("Authorization", authHeader(learner.userId))
      .send({ ...body, lessonId: liveLesson.lessonId });
    expect(byLearner.status).toBe(403);
  });
});

describe("PATCH and DELETE /api/v1/passages/:passageId", () => {
  it("checks the payload rule on the passage as it will be after the edit", async () => {
    const { instructor, lesson } = await setUpLesson();
    const asInstructor = authHeader(instructor.userId);
    const created = await request(app)
      .post("/api/v1/passages")
      .set("Authorization", asInstructor)
      .send({ lessonId: lesson.lessonId, type: "reading_text", content: "Text" });
    const passageId = created.body.passage.passageId;

    // Becoming audio without a mediaPath would break the rule
    const toAudio = await request(app)
      .patch(`/api/v1/passages/${passageId}`)
      .set("Authorization", asInstructor)
      .send({ type: "listening_audio" });
    expect(toAudio.status).toBe(400);

    const withMedia = await request(app)
      .patch(`/api/v1/passages/${passageId}`)
      .set("Authorization", asInstructor)
      .send({ type: "listening_audio", mediaPath: "2/part1.mp3" });
    expect(withMedia.status).toBe(200);
    expect(withMedia.body.passage).toMatchObject({
      type: "listening_audio",
      mediaPath: "2/part1.mp3",
      mediaUrl: "https://storage.test/sign/2/part1.mp3?token=test",
    });
  });

  it("signs mediaUrl on every read, and gives null for a file that can't be signed", async () => {
    const { instructor, lesson } = await setUpLesson();
    const asInstructor = authHeader(instructor.userId);

    const audio = await request(app)
      .post("/api/v1/passages")
      .set("Authorization", asInstructor)
      .send({ lessonId: lesson.lessonId, type: "listening_audio", mediaPath: "2/part1.mp3" });
    expect(audio.status).toBe(201);
    expect(audio.body.passage.mediaUrl).toBe("https://storage.test/sign/2/part1.mp3?token=test");

    const read = await request(app)
      .get(`/api/v1/passages/${audio.body.passage.passageId}`)
      .set("Authorization", asInstructor);
    expect(read.body.passage.mediaUrl).toBe("https://storage.test/sign/2/part1.mp3?token=test");

    const neverUploaded = await request(app)
      .post("/api/v1/passages")
      .set("Authorization", asInstructor)
      .send({ lessonId: lesson.lessonId, type: "video", mediaPath: "missing/lecture.mp4" });
    expect(neverUploaded.status).toBe(201);
    expect(neverUploaded.body.passage.mediaUrl).toBeNull();
  });

  it("serves seed media from the frontend instead of signing it", async () => {
    const { instructor, lesson } = await setUpLesson();

    const res = await request(app)
      .post("/api/v1/passages")
      .set("Authorization", authHeader(instructor.userId))
      .send({ lessonId: lesson.lessonId, type: "video", mediaPath: "seed/lessons/tfng.mp4" });
    expect(res.status).toBe(201);
    expect(res.body.passage.mediaUrl).toBe("/media/seed/lessons/tfng.mp4");
  });

  it("returns 403 to another instructor and lets an admin read it", async () => {
    const { instructor, lesson } = await setUpLesson();
    const { user: other } = await createTestUser({ role: "instructor" });
    const { user: admin } = await createTestUser({ role: "admin" });
    const created = await request(app)
      .post("/api/v1/passages")
      .set("Authorization", authHeader(instructor.userId))
      .send({ lessonId: lesson.lessonId, type: "reading_text", content: "Text" });
    const url = `/api/v1/passages/${created.body.passage.passageId}`;

    const byOther = await request(app).get(url).set("Authorization", authHeader(other.userId));
    expect(byOther.status).toBe(403);

    const byAdmin = await request(app).get(url).set("Authorization", authHeader(admin.userId));
    expect(byAdmin.status).toBe(200);
  });

  it("refuses to delete a passage whose questions learners have answered", async () => {
    const { instructor, lesson } = await setUpLesson();
    const { user: learner } = await createTestUser();
    const passage = await db.orm.public.PassagesMedia.create({
      lessonId: lesson.lessonId,
      createdById: instructor.userId,
      type: "reading_text",
      title: null,
      content: "Text",
      mediaPath: null,
    });
    await createAnsweredQuiz({
      lessonId: lesson.lessonId,
      createdById: instructor.userId,
      learnerId: learner.userId,
      passageId: passage.passageId,
    });

    const res = await request(app)
      .delete(`/api/v1/passages/${passage.passageId}`)
      .set("Authorization", authHeader(instructor.userId));

    expect(res.status).toBe(409);
  });

  it("deletes an unused passage", async () => {
    const { instructor, lesson } = await setUpLesson();
    const created = await request(app)
      .post("/api/v1/passages")
      .set("Authorization", authHeader(instructor.userId))
      .send({ lessonId: lesson.lessonId, type: "reading_text", content: "Text" });
    const passageId = created.body.passage.passageId;

    const res = await request(app)
      .delete(`/api/v1/passages/${passageId}`)
      .set("Authorization", authHeader(instructor.userId));

    expect(res.status).toBe(200);
    expect(await db.orm.public.PassagesMedia.first({ passageId })).toBeNull();
  });
});
