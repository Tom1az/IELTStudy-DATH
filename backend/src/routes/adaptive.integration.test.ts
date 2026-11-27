import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";

import app from "../app.ts";
import { db } from "../prisma/db.ts";
import {
  authHeader,
  createAnsweredQuiz,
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

// An approved course with one lesson that has a one-question quiz tagged with `skillId`
const setUpQuiz = async () => {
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
  return { instructor, learner, skill, course, lesson, question, quiz };
};

const startAttempt = async (quizId: number, userId: number) => {
  const res = await request(app)
    .post(`/api/v1/quizzes/${quizId}/attempts`)
    .set("Authorization", authHeader(userId));
  expect(res.status).toBe(201);
  return res.body.attempt.attemptId as number;
};

const submit = (attemptId: number, userId: number, questionId: number, answer = "true") =>
  request(app)
    .post(`/api/v1/attempts/${attemptId}/submit`)
    .set("Authorization", authHeader(userId))
    .send({ responses: [{ questionId, answer }] });

describe("submitting an attempt updates mastery in the same request", () => {
  it("saves the new mastery and returns the skill change", async () => {
    const { learner, skill, question, quiz } = await setUpQuiz();
    const attemptId = await startAttempt(quiz.quizId, learner.userId);

    const res = await submit(attemptId, learner.userId, question.questionId);

    expect(res.status).toBe(200);
    expect(res.body.result.masteryChanges).toHaveLength(1);
    expect(res.body.result.masteryChanges[0]).toMatchObject({
      skillId: skill.skillId,
      before: null,
    });
    expect(res.body.result.masteryChanges[0].after).toBeGreaterThan(0.3);

    const rows = await orm.UserSkillMastery.where({ userId: learner.userId }).all();
    expect(rows).toHaveLength(1);
    expect(rows[0]!.observations).toBe(1);
    const stored = await orm.QuizAttempts.first({ attemptId });
    expect(Array.isArray(stored!.masteryChanges)).toBe(true);
  });

  it("applies the attempt once when two submits arrive at the same time", async () => {
    const { learner, question, quiz } = await setUpQuiz();
    const attemptId = await startAttempt(quiz.quizId, learner.userId);

    const [a, b] = await Promise.all([
      submit(attemptId, learner.userId, question.questionId),
      submit(attemptId, learner.userId, question.questionId),
    ]);

    expect([a.status, b.status].sort()).toEqual([200, 409]);
    const rows = await orm.UserSkillMastery.where({ userId: learner.userId }).all();
    expect(rows).toHaveLength(1);
    expect(rows[0]!.observations).toBe(1);
  });

  it("reading the result again changes nothing", async () => {
    const { learner, question, quiz } = await setUpQuiz();
    const attemptId = await startAttempt(quiz.quizId, learner.userId);
    const submitted = await submit(attemptId, learner.userId, question.questionId);

    const read = () =>
      request(app)
        .get(`/api/v1/attempts/${attemptId}`)
        .set("Authorization", authHeader(learner.userId));
    const first = await read();
    const second = await read();

    expect(first.body.result.masteryChanges).toEqual(submitted.body.result.masteryChanges);
    expect(second.body.result.masteryChanges).toEqual(first.body.result.masteryChanges);
    const rows = await orm.UserSkillMastery.where({ userId: learner.userId }).all();
    expect(rows[0]!.observations).toBe(1);
  });

  it("sets the starting profile from the diagnostic, including skills it did not test", async () => {
    const { user: instructor } = await createTestUser({ role: "instructor" });
    const { user: learner } = await createTestUser();
    const tested = await createTestSkill({ category: "reading" });
    const untested = await createTestSkill({ category: "reading" });
    const question = await createTestQuestion({
      createdById: instructor.userId,
      skillIds: [tested.skillId],
    });
    const diagnostic = await createTestQuiz({
      createdById: instructor.userId,
      kind: "diagnostic",
      questionIds: [question.questionId],
    });
    const attemptId = await startAttempt(diagnostic.quizId, learner.userId);

    const res = await submit(attemptId, learner.userId, question.questionId);

    expect(res.status).toBe(200);
    const mastery = await request(app)
      .get("/api/v1/me/mastery")
      .set("Authorization", authHeader(learner.userId));
    const ids = mastery.body.mastery.map((m: { skillId: number }) => m.skillId).sort();
    expect(ids).toEqual([tested.skillId, untested.skillId].sort());
  });

  it("processes an attempt that was submitted before the port, once, when it is read", async () => {
    const { instructor, learner, skill, lesson } = await setUpQuiz();
    const { question, attempt } = await createAnsweredQuiz({
      lessonId: lesson.lessonId,
      createdById: instructor.userId,
      learnerId: learner.userId,
    });
    await orm.QuestionSkills.create({
      questionId: question.questionId,
      skillId: skill.skillId,
      weight: 1,
    });
    const read = () =>
      request(app)
        .get(`/api/v1/attempts/${attempt.attemptId}`)
        .set("Authorization", authHeader(learner.userId));

    const first = await read();
    const second = await read();

    expect(first.body.result.masteryChanges).toHaveLength(1);
    expect(second.body.result.masteryChanges).toHaveLength(1);
    const rows = await orm.UserSkillMastery.where({ userId: learner.userId }).all();
    expect(rows[0]!.observations).toBe(1);
  });
});

describe("GET /me/mastery and /me/mastery/history", () => {
  it("answers 403 to staff and 401 without a token", async () => {
    const { user: instructor } = await createTestUser({ role: "instructor" });
    expect(
      (await request(app).get("/api/v1/me/mastery").set("Authorization", authHeader(instructor.userId)))
        .status,
    ).toBe(403);
    expect((await request(app).get("/api/v1/me/mastery")).status).toBe(401);
  });

  it("returns one point per skill per attempt, oldest first", async () => {
    const { learner, skill, question, quiz } = await setUpQuiz();
    const first = await startAttempt(quiz.quizId, learner.userId);
    await submit(first, learner.userId, question.questionId);
    const second = await startAttempt(quiz.quizId, learner.userId);
    await submit(second, learner.userId, question.questionId, "false");

    const res = await request(app)
      .get(`/api/v1/me/mastery/history?skillId=${skill.skillId}`)
      .set("Authorization", authHeader(learner.userId));

    expect(res.status).toBe(200);
    expect(res.body.history.map((p: { attemptId: number }) => p.attemptId)).toEqual([first, second]);
    // The second attempt starts where the first one ended
    expect(res.body.history[1].before).toBeCloseTo(res.body.history[0].after, 4);
  });

  it("rejects a skillId that is not a positive integer", async () => {
    const { user: learner } = await createTestUser();
    const res = await request(app)
      .get("/api/v1/me/mastery/history?skillId=abc")
      .set("Authorization", authHeader(learner.userId));
    expect(res.status).toBe(400);
  });
});

describe("GET /recommendations", () => {
  const setMastery = (userId: number, skillId: number, masteryProb: number) =>
    orm.UserSkillMastery.create({ userId, skillId, masteryProb, observations: 1 });

  it("never recommends a locked lesson, and says when the learner isn't enrolled", async () => {
    const { user: instructor } = await createTestUser({ role: "instructor" });
    const { user: learner } = await createTestUser();
    const prerequisite = await createTestSkill();
    const weak = await createTestSkill();
    const course = await createTestCourse({ instructorId: instructor.userId, status: "approved" });
    await createTestLesson({ courseId: course.courseId, orderIndex: 0, skillIds: [prerequisite.skillId] });
    const locked = await createTestLesson({ courseId: course.courseId, orderIndex: 1, skillIds: [weak.skillId] });
    const open = await createTestLesson({
      courseId: course.courseId,
      kind: "remedial",
      orderIndex: 2,
      skillIds: [weak.skillId],
    });
    await setMastery(learner.userId, weak.skillId, 0.1);

    const res = await request(app)
      .get("/api/v1/recommendations")
      .set("Authorization", authHeader(learner.userId));

    const ids = res.body.recommendations.map((r: { lesson: { lessonId: number } }) => r.lesson.lessonId);
    expect(ids).toEqual([open.lessonId]);
    expect(ids).not.toContain(locked.lessonId);
    expect(res.body.recommendations[0].lesson.isEnrolled).toBe(false);
    expect(res.body.recommendations[0].rationale).toContain("0.65");
  });

  it("drops a recommendation once its skill is mastered", async () => {
    const { user: instructor } = await createTestUser({ role: "instructor" });
    const { user: learner } = await createTestUser();
    const skill = await createTestSkill();
    const course = await createTestCourse({ instructorId: instructor.userId, status: "approved" });
    await createTestLesson({ courseId: course.courseId, kind: "remedial", skillIds: [skill.skillId] });
    await setMastery(learner.userId, skill.skillId, 0.1);
    const get = () =>
      request(app).get("/api/v1/recommendations").set("Authorization", authHeader(learner.userId));

    expect((await get()).body.recommendations).toHaveLength(1);
    await orm.UserSkillMastery.where({ userId: learner.userId, skillId: skill.skillId }).update({
      masteryProb: 0.9,
    });

    expect((await get()).body.recommendations).toEqual([]);
  });

  it("records a click once, only for the learner it was shown to", async () => {
    const { user: instructor } = await createTestUser({ role: "instructor" });
    const { user: learner } = await createTestUser();
    const { user: other } = await createTestUser();
    const skill = await createTestSkill();
    const course = await createTestCourse({ instructorId: instructor.userId, status: "approved" });
    await createTestLesson({ courseId: course.courseId, kind: "remedial", skillIds: [skill.skillId] });
    await setMastery(learner.userId, skill.skillId, 0.1);
    const list = await request(app)
      .get("/api/v1/recommendations")
      .set("Authorization", authHeader(learner.userId));
    const id = list.body.recommendations[0].recommendationId;
    const click = (userId: number, recId = id) =>
      request(app)
        .post(`/api/v1/recommendations/${recId}/click`)
        .set("Authorization", authHeader(userId));

    expect((await click(other.userId)).status).toBe(403);
    expect((await click(learner.userId, id + 999)).status).toBe(404);
    expect((await click(learner.userId)).status).toBe(200);
    const clickedAt = (await orm.Recommendations.first({ recommendationId: id }))!.clickedAt;
    expect(clickedAt).not.toBeNull();
    // A second click keeps the first time
    expect((await click(learner.userId)).status).toBe(200);
    expect((await orm.Recommendations.first({ recommendationId: id }))!.clickedAt).toEqual(clickedAt);
  });
});
