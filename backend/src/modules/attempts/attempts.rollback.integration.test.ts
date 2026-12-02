import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import app from "../../app.ts";
import { db } from "../../prisma/db.ts";
import {
  authHeader,
  createTestCourse,
  createTestLesson,
  createTestQuestion,
  createTestQuiz,
  createTestSkill,
  createTestUser,
  enrollTestUser,
  resetDb,
} from "../../test/db.ts";

// The mastery update fails. Because it runs inside the submit transaction, the submit must leave
// no trace: the attempt stays open, no answers are logged and no mastery row exists.
vi.mock("../adaptive/bkt.service.ts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../adaptive/bkt.service.ts")>()),
  applyAttemptMastery: vi.fn(async () => {
    throw new Error("simulated BKT failure");
  }),
}));

const orm = db.orm.public;

beforeEach(async () => {
  await resetDb();
  // The error handler logs the 500; keep the test output clean
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("submit when the mastery update fails", () => {
  it("rolls back the whole submit, so the learner can try again", async () => {
    const { user: instructor } = await createTestUser({ role: "instructor" });
    const { user: learner } = await createTestUser();
    const skill = await createTestSkill();
    const course = await createTestCourse({ instructorId: instructor.userId, status: "approved" });
    const lesson = await createTestLesson({ courseId: course.courseId, skillIds: [skill.skillId] });
    const question = await createTestQuestion({
      createdById: instructor.userId,
      skillIds: [skill.skillId],
    });
    const quiz = await createTestQuiz({
      createdById: instructor.userId,
      lessonId: lesson.lessonId,
      questionIds: [question.questionId],
    });
    await enrollTestUser(learner.userId, course.courseId);
    const asLearner = authHeader(learner.userId);
    const started = await request(app)
      .post(`/api/v1/quizzes/${quiz.quizId}/attempts`)
      .set("Authorization", asLearner);
    const attemptId = started.body.attempt.attemptId as number;

    const res = await request(app)
      .post(`/api/v1/attempts/${attemptId}/submit`)
      .set("Authorization", asLearner)
      .send({ responses: [{ questionId: question.questionId, answer: "true" }] });

    expect(res.status).toBe(500);
    const attempt = await orm.QuizAttempts.first({ attemptId });
    expect(attempt!.completedAt).toBeNull();
    expect(await orm.QuestionResponses.where({ attemptId }).all()).toHaveLength(0);
    expect(await orm.UserSkillMastery.where({ userId: learner.userId }).all()).toHaveLength(0);
  });
});
