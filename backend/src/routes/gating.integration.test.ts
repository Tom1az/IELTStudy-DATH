import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";

import app from "../app.ts";
import { db } from "../prisma/db.ts";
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
} from "../test/db.ts";

const orm = db.orm.public;

beforeEach(async () => {
  await resetDb();
});

// A course with two core lessons. The second one is locked until the first is completed or its
// skills are mastered (services/gating.ts). The second lesson has a quiz.
const setUp = async () => {
  const { user: instructor } = await createTestUser({ role: "instructor" });
  const course = await createTestCourse({ instructorId: instructor.userId, status: "approved" });
  const skill = await createTestSkill();
  const first = await createTestLesson({
    courseId: course.courseId,
    orderIndex: 0,
    skillIds: [skill.skillId],
  });
  const second = await createTestLesson({
    courseId: course.courseId,
    orderIndex: 1,
    skillIds: [skill.skillId],
  });
  const question = await createTestQuestion({
    createdById: instructor.userId,
    skillIds: [skill.skillId],
  });
  const quiz = await createTestQuiz({
    createdById: instructor.userId,
    lessonId: second.lessonId,
    questionIds: [question.questionId],
  });
  const { user: learner } = await createTestUser();
  await enrollTestUser(learner.userId, course.courseId);
  return { instructor, course, skill, first, second, quiz, learner };
};

const complete = (lessonId: number, userId: number) =>
  request(app)
    .put(`/api/v1/lessons/${lessonId}/progress`)
    .set("Authorization", authHeader(userId))
    .send({ status: "completed" });

describe("locked lessons", () => {
  it("can't be completed, which would unlock the one after them", async () => {
    const { second, learner } = await setUp();

    const res = await complete(second.lessonId, learner.userId);

    expect(res.status).toBe(403);
    expect(res.body.error.message).toContain("to unlock");
  });

  it("can't be opened, and can't have their quiz opened or started", async () => {
    const { second, quiz, learner } = await setUp();
    const asLearner = authHeader(learner.userId);

    const lesson = await request(app)
      .get(`/api/v1/lessons/${second.lessonId}`)
      .set("Authorization", asLearner);
    const opened = await request(app)
      .get(`/api/v1/quizzes/${quiz.quizId}`)
      .set("Authorization", asLearner);
    const started = await request(app)
      .post(`/api/v1/quizzes/${quiz.quizId}/attempts`)
      .set("Authorization", asLearner);

    expect(lesson.status).toBe(403);
    expect(opened.status).toBe(403);
    expect(started.status).toBe(403);
  });

  it("show as locked in the lesson list", async () => {
    const { course, first, second, learner } = await setUp();

    const res = await request(app)
      .get(`/api/v1/courses/${course.courseId}/lessons`)
      .set("Authorization", authHeader(learner.userId));

    const byId = new Map(
      res.body.lessons.map((l: { lessonId: number; locked: boolean }) => [l.lessonId, l.locked]),
    );
    expect(byId.get(first.lessonId)).toBeFalsy();
    expect(byId.get(second.lessonId)).toBe(true);
  });

  it("stay open to the course's instructor", async () => {
    const { instructor, quiz } = await setUp();

    const res = await request(app)
      .get(`/api/v1/quizzes/${quiz.quizId}`)
      .set("Authorization", authHeader(instructor.userId));

    expect(res.status).toBe(200);
  });

  it("unlock when the lesson before them is completed", async () => {
    const { first, second, learner } = await setUp();

    expect((await complete(first.lessonId, learner.userId)).status).toBe(200);

    expect((await complete(second.lessonId, learner.userId)).status).toBe(200);
  });

  it("unlock when the learner has mastered the skills of the lesson before them", async () => {
    const { second, skill, learner } = await setUp();
    await orm.UserSkillMastery.create({
      userId: learner.userId,
      skillId: skill.skillId,
      masteryProb: 0.8,
      observations: 3,
    });

    const res = await request(app)
      .get(`/api/v1/lessons/${second.lessonId}`)
      .set("Authorization", authHeader(learner.userId));

    expect(res.status).toBe(200);
  });
});
