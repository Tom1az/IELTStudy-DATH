import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";

import app from "../../app.ts";
import {
  authHeader,
  createTestCourse,
  createTestLesson,
  createTestQuestion,
  createTestQuiz,
  createTestSkill,
  createTestUser,
  resetDb,
} from "../../test/db.ts";

beforeEach(async () => {
  await resetDb();
});

// A learner who is NOT enrolled anywhere, and a course with one core and one remedial lesson,
// each with a quiz. Docs: docs/archive/phase-3-bkt-decisions.md section 4.
const setUp = async (status: "approved" | "draft" = "approved") => {
  const { user: instructor } = await createTestUser({ role: "instructor" });
  const { user: learner } = await createTestUser();
  const skill = await createTestSkill();
  const course = await createTestCourse({ instructorId: instructor.userId, status });
  const core = await createTestLesson({
    courseId: course.courseId,
    orderIndex: 0,
    skillIds: [skill.skillId],
  });
  const remedial = await createTestLesson({
    courseId: course.courseId,
    kind: "remedial",
    orderIndex: 1,
    skillIds: [skill.skillId],
  });
  const question = await createTestQuestion({
    createdById: instructor.userId,
    skillIds: [skill.skillId],
  });
  const coreQuiz = await createTestQuiz({
    createdById: instructor.userId,
    lessonId: core.lessonId,
    questionIds: [question.questionId],
  });
  const remedialQuiz = await createTestQuiz({
    createdById: instructor.userId,
    lessonId: remedial.lessonId,
    questionIds: [question.questionId],
  });
  return { learner, core, remedial, coreQuiz, remedialQuiz };
};

const as = (userId: number) => ({ Authorization: authHeader(userId) });

describe("remedial lessons of an approved course", () => {
  it("open for a learner who isn't enrolled, while core lessons still answer 403", async () => {
    const { learner, core, remedial } = await setUp();

    const remedialRes = await request(app)
      .get(`/api/v1/lessons/${remedial.lessonId}`)
      .set(as(learner.userId));
    const coreRes = await request(app)
      .get(`/api/v1/lessons/${core.lessonId}`)
      .set(as(learner.userId));

    expect(remedialRes.status).toBe(200);
    expect(coreRes.status).toBe(403);
  });

  it("can be completed without enrolling, a core lesson can't", async () => {
    const { learner, core, remedial } = await setUp();
    const complete = (lessonId: number) =>
      request(app)
        .put(`/api/v1/lessons/${lessonId}/progress`)
        .set(as(learner.userId))
        .send({ status: "completed" });

    expect((await complete(remedial.lessonId)).status).toBe(200);
    expect((await complete(core.lessonId)).status).toBe(403);
  });

  it("have a quiz the learner can open and start, a core quiz stays closed", async () => {
    const { learner, coreQuiz, remedialQuiz } = await setUp();
    const open = (quizId: number) =>
      request(app).get(`/api/v1/quizzes/${quizId}`).set(as(learner.userId));
    const start = (quizId: number) =>
      request(app).post(`/api/v1/quizzes/${quizId}/attempts`).set(as(learner.userId));

    expect((await open(remedialQuiz.quizId)).status).toBe(200);
    expect((await start(remedialQuiz.quizId)).status).toBe(201);
    expect((await open(coreQuiz.quizId)).status).toBe(403);
    expect((await start(coreQuiz.quizId)).status).toBe(403);
  });

  it("stay closed when the course isn't approved (the course isn't visible: 404)", async () => {
    const { learner, remedial } = await setUp("draft");

    const res = await request(app)
      .get(`/api/v1/lessons/${remedial.lessonId}`)
      .set(as(learner.userId));

    expect(res.status).toBe(404);
  });
});
