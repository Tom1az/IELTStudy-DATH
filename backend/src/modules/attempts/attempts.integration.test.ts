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

// Starting an attempt returns the quiz, whose passages have a signed mediaUrl. Never call
// Supabase from tests.
vi.mock("../content/storage.service.ts", () => import("../../test/fake-storage.ts"));

beforeEach(async () => {
  await resetDb();
});

// An approved course with a lesson quiz of three questions, and a learner enrolled in it.
// Answers: true/false/not given "true", multiple choice "B", matching { B: "ii", C: "i" }.
const setUp = async (status: "draft" | "approved" = "approved") => {
  const { user: instructor } = await createTestUser({ role: "instructor" });
  const course = await createTestCourse({ instructorId: instructor.userId, status });
  const lesson = await createTestLesson({ courseId: course.courseId });
  const skill = await createTestSkill();

  const tfng = await createTestQuestion({
    createdById: instructor.userId,
    skillIds: [skill.skillId],
  });
  const choice = await createTestQuestion({
    createdById: instructor.userId,
    skillIds: [skill.skillId],
    questionType: "multiple_choice",
    options: [
      { id: "A", text: "studied" },
      { id: "B", text: "had studied" },
    ],
    answerKey: "B",
  });
  const matching = await createTestQuestion({
    createdById: instructor.userId,
    skillIds: [skill.skillId],
    questionType: "matching",
    options: {
      items: [
        { id: "B", text: "Paragraph B" },
        { id: "C", text: "Paragraph C" },
      ],
      choices: [
        { id: "i", text: "A compromise" },
        { id: "ii", text: "The case in favour" },
      ],
    },
    answerKey: { B: "ii", C: "i" },
  });

  const quiz = await createTestQuiz({
    createdById: instructor.userId,
    lessonId: lesson.lessonId,
    questionIds: [tfng.questionId, choice.questionId, matching.questionId],
  });
  const { user: learner } = await createTestUser();
  await enrollTestUser(learner.userId, course.courseId);

  return { instructor, course, quiz, learner, skill, tfng, choice, matching };
};

const start = (quizId: number, userId: number) =>
  request(app).post(`/api/v1/quizzes/${quizId}/attempts`).set("Authorization", authHeader(userId));

const submit = (attemptId: number, userId: number, responses: object[]) =>
  request(app)
    .post(`/api/v1/attempts/${attemptId}/submit`)
    .set("Authorization", authHeader(userId))
    .send({ responses });

// Starts an attempt and returns its id
const startAttempt = async (quizId: number, userId: number) => {
  const res = await start(quizId, userId);
  expect([200, 201]).toContain(res.status);
  return res.body.attempt.attemptId as number;
};

describe("POST /api/v1/quizzes/:quizId/attempts", () => {
  it("starts an attempt with the questions but no answers, then resumes it", async () => {
    const { quiz, learner } = await setUp();

    const first = await start(quiz.quizId, learner.userId);
    expect(first.status).toBe(201);
    expect(first.body.attempt).toMatchObject({
      quizId: quiz.quizId,
      status: "in_progress",
      completedAt: null,
      totalScore: null,
      maxScore: 3,
    });
    expect(first.body.quiz.questions).toHaveLength(3);
    for (const question of first.body.quiz.questions) {
      expect(question).not.toHaveProperty("answerKey");
      expect(question).not.toHaveProperty("explanation");
      expect(question).not.toHaveProperty("skills");
    }

    const second = await start(quiz.quizId, learner.userId);
    expect(second.status).toBe(200);
    expect(second.body.attempt.attemptId).toBe(first.body.attempt.attemptId);
  });

  it("starts a new attempt after the last one was submitted", async () => {
    const { quiz, learner } = await setUp();
    const attemptId = await startAttempt(quiz.quizId, learner.userId);
    await submit(attemptId, learner.userId, []);

    const res = await start(quiz.quizId, learner.userId);

    expect(res.status).toBe(201);
    expect(res.body.attempt.attemptId).not.toBe(attemptId);
  });

  it("gives two starts at the same moment the same attempt", async () => {
    const { quiz, learner } = await setUp();

    const results = await Promise.all([
      start(quiz.quizId, learner.userId),
      start(quiz.quizId, learner.userId),
    ]);

    expect(results.map((res) => res.status).sort()).toEqual([200, 201]);
    expect(results[0]!.body.attempt.attemptId).toBe(results[1]!.body.attempt.attemptId);
    const rows = await db.orm.public.QuizAttempts.where({ quizId: quiz.quizId }).all();
    expect(rows).toHaveLength(1);
  });

  it("refuses learners who aren't enrolled (403) and instructors (403)", async () => {
    const { quiz, instructor } = await setUp();
    const { user: stranger } = await createTestUser();

    expect((await start(quiz.quizId, stranger.userId)).status).toBe(403);
    expect((await start(quiz.quizId, instructor.userId)).status).toBe(403);
  });

  it("hides quizzes of courses that aren't approved (404)", async () => {
    const { quiz, learner } = await setUp("draft");

    expect((await start(quiz.quizId, learner.userId)).status).toBe(404);
    expect((await start(9999, learner.userId)).status).toBe(404);
  });

  it("refuses a second diagnostic once the first is completed (409)", async () => {
    const { user: admin } = await createTestUser({ role: "admin" });
    const question = await createTestQuestion({ createdById: admin.userId });
    const diagnostic = await createTestQuiz({
      createdById: admin.userId,
      kind: "diagnostic",
      questionIds: [question.questionId],
    });
    const { user: learner } = await createTestUser();

    // Any learner may take the diagnostic: it belongs to no course
    const attemptId = await startAttempt(diagnostic.quizId, learner.userId);
    expect((await submit(attemptId, learner.userId, [])).status).toBe(200);

    expect((await start(diagnostic.quizId, learner.userId)).status).toBe(409);
  });

  it("refuses a quiz with no questions (409)", async () => {
    const { quiz, learner } = await setUp();
    await db.orm.public.QuizQuestions.where({ quizId: quiz.quizId }).deleteAll();

    expect((await start(quiz.quizId, learner.userId)).status).toBe(409);
  });
});

describe("POST /api/v1/attempts/:attemptId/submit", () => {
  it("grades every answer on the server and logs the responses", async () => {
    const { quiz, learner, tfng, choice, matching } = await setUp();
    const attemptId = await startAttempt(quiz.quizId, learner.userId);

    const res = await submit(attemptId, learner.userId, [
      { questionId: matching.questionId, answer: { B: "ii", C: "i" }, responseTimeSeconds: 30 },
      { questionId: tfng.questionId, answer: "true", responseTimeSeconds: 4.5 },
      { questionId: choice.questionId, answer: "B" },
    ]);

    expect(res.status).toBe(200);
    const result = res.body.result;
    expect(result.attempt).toMatchObject({ status: "completed", totalScore: 3, maxScore: 3 });
    expect(result.scorePercent).toBe(100);
    // BKT ran in the same transaction: the question's skill was measured. No lesson is tagged
    // with it, so there is nothing to recommend.
    expect(result.masteryChanges).toHaveLength(1);
    expect(result.masteryChanges[0].before).toBeNull();
    expect(result.recommendations).toEqual([]);

    // Responses come in quiz order; attemptOrder is the order they were sent in
    expect(result.responses.map((r: { questionId: number }) => r.questionId)).toEqual([
      tfng.questionId,
      choice.questionId,
      matching.questionId,
    ]);
    expect(result.responses[0]).toMatchObject({
      userAnswer: "true",
      isCorrect: true,
      correctAnswer: "true",
      explanation: "The notice says 9 am.",
      attemptOrder: 2,
      responseTimeSeconds: 4.5,
    });
    expect(result.responses[0].skills).toHaveLength(1);
    expect(result.responses[1]).toMatchObject({ attemptOrder: 3, responseTimeSeconds: null });
    expect(result.responses[2]).toMatchObject({ attemptOrder: 1 });

    const rows = await db.orm.public.QuestionResponses.where({ attemptId }).all();
    expect(rows).toHaveLength(3);
  });

  it("counts wrong and skipped answers as wrong", async () => {
    const { quiz, learner, tfng, choice, matching } = await setUp();
    const attemptId = await startAttempt(quiz.quizId, learner.userId);

    const res = await submit(attemptId, learner.userId, [
      { questionId: choice.questionId, answer: "A" },
      // one item wrong: matching is all or nothing
      { questionId: matching.questionId, answer: { B: "ii", C: "ii" } },
    ]);

    expect(res.status).toBe(200);
    const result = res.body.result;
    expect(result.attempt.totalScore).toBe(0);
    expect(result.scorePercent).toBe(0);
    // The skipped question is listed, but has no response row
    expect(result.responses[0]).toMatchObject({
      questionId: tfng.questionId,
      userAnswer: null,
      isCorrect: false,
      attemptOrder: null,
      responseTimeSeconds: null,
      correctAnswer: "true",
    });
    const rows = await db.orm.public.QuestionResponses.where({ attemptId }).all();
    expect(rows).toHaveLength(2);
  });

  it("rounds the score to one decimal", async () => {
    const { quiz, learner, tfng } = await setUp();
    const attemptId = await startAttempt(quiz.quizId, learner.userId);

    const res = await submit(attemptId, learner.userId, [
      { questionId: tfng.questionId, answer: "true" },
    ]);

    expect(res.body.result.scorePercent).toBe(33.3);
  });

  it("rejects questions outside the quiz, duplicates and wrong answer shapes (400)", async () => {
    const { quiz, learner, instructor, tfng, choice } = await setUp();
    const other = await createTestQuestion({ createdById: instructor.userId });
    const attemptId = await startAttempt(quiz.quizId, learner.userId);

    const outside = await submit(attemptId, learner.userId, [
      { questionId: other.questionId, answer: "true" },
    ]);
    expect(outside.status).toBe(400);

    const twice = await submit(attemptId, learner.userId, [
      { questionId: tfng.questionId, answer: "true" },
      { questionId: tfng.questionId, answer: "false" },
    ]);
    expect(twice.status).toBe(400);

    const wrongShape = await submit(attemptId, learner.userId, [
      { questionId: choice.questionId, answer: { A: "B" } },
    ]);
    expect(wrongShape.status).toBe(400);

    const isCorrectSent = await submit(attemptId, learner.userId, [
      { questionId: tfng.questionId, answer: "false", isCorrect: true },
    ]);
    expect(isCorrectSent.status).toBe(400);

    // None of these closed the attempt
    const row = await db.orm.public.QuizAttempts.first({ attemptId });
    expect(row?.completedAt).toBeNull();
  });

  it("only lets the learner who started it submit (403, 404)", async () => {
    const { quiz, learner, course } = await setUp();
    const { user: other } = await createTestUser();
    await enrollTestUser(other.userId, course.courseId);
    const attemptId = await startAttempt(quiz.quizId, learner.userId);

    expect((await submit(attemptId, other.userId, [])).status).toBe(403);
    expect((await submit(9999, learner.userId, [])).status).toBe(404);
  });

  it("refuses a second submit (409)", async () => {
    const { quiz, learner } = await setUp();
    const attemptId = await startAttempt(quiz.quizId, learner.userId);

    expect((await submit(attemptId, learner.userId, [])).status).toBe(200);
    expect((await submit(attemptId, learner.userId, [])).status).toBe(409);
  });

  it("writes the responses once when two submits race", async () => {
    const { quiz, learner, tfng } = await setUp();
    const attemptId = await startAttempt(quiz.quizId, learner.userId);
    const responses = [{ questionId: tfng.questionId, answer: "true" }];

    const results = await Promise.all([
      submit(attemptId, learner.userId, responses),
      submit(attemptId, learner.userId, responses),
    ]);

    expect(results.map((res) => res.status).sort()).toEqual([200, 409]);
    const rows = await db.orm.public.QuestionResponses.where({ attemptId }).all();
    expect(rows).toHaveLength(1);
  });

  it("saves an edit to an answered diagnostic question as a new version, and keeps the learner's result", async () => {
    const { user: admin } = await createTestUser({ role: "admin" });
    const question = await createTestQuestion({ createdById: admin.userId });
    const diagnostic = await createTestQuiz({
      createdById: admin.userId,
      kind: "diagnostic",
      questionIds: [question.questionId],
    });
    const { user: learner } = await createTestUser();
    const attemptId = await startAttempt(diagnostic.quizId, learner.userId);
    await submit(attemptId, learner.userId, [{ questionId: question.questionId, answer: "true" }]);

    const res = await request(app)
      .patch(`/api/v1/questions/${question.questionId}`)
      .set("Authorization", authHeader(admin.userId))
      .send({ questionText: "Edited after it was answered" });

    expect(res.status).toBe(200);
    const copyId = res.body.question.questionId as number;
    expect(copyId).not.toBe(question.questionId);
    const links = await db.orm.public.QuizQuestions.where({ quizId: diagnostic.quizId }).all();
    expect(links.map((l) => l.questionId)).toEqual([copyId]);

    // The learner's result still shows the question as they answered it
    const result = await request(app)
      .get(`/api/v1/attempts/${attemptId}`)
      .set("Authorization", authHeader(learner.userId));
    expect(result.body.result.responses).toMatchObject([
      {
        questionId: question.questionId,
        questionText: "The library opens at nine.",
        isCorrect: true,
      },
    ]);
  });
});

describe("GET /api/v1/attempts/:attemptId", () => {
  it("reveals nothing before the attempt is submitted", async () => {
    const { quiz, learner } = await setUp();
    const attemptId = await startAttempt(quiz.quizId, learner.userId);

    const res = await request(app)
      .get(`/api/v1/attempts/${attemptId}`)
      .set("Authorization", authHeader(learner.userId));

    expect(res.status).toBe(200);
    expect(res.body.result).toMatchObject({
      attempt: { attemptId, status: "in_progress" },
      quiz: { quizId: quiz.quizId, questionCount: 3 },
      scorePercent: null,
      responses: [],
    });
  });

  it("returns the same graded result as the submit, to the learner and to admins", async () => {
    const { quiz, learner, tfng } = await setUp();
    const attemptId = await startAttempt(quiz.quizId, learner.userId);
    const submitted = await submit(attemptId, learner.userId, [
      { questionId: tfng.questionId, answer: "true" },
    ]);
    const { user: admin } = await createTestUser({ role: "admin" });

    const mine = await request(app)
      .get(`/api/v1/attempts/${attemptId}`)
      .set("Authorization", authHeader(learner.userId));
    const asAdmin = await request(app)
      .get(`/api/v1/attempts/${attemptId}`)
      .set("Authorization", authHeader(admin.userId));

    expect(mine.status).toBe(200);
    expect(mine.body.result).toEqual(submitted.body.result);
    expect(asAdmin.status).toBe(200);
    expect(asAdmin.body.result).toEqual(submitted.body.result);
  });

  it("refuses other learners and instructors (403)", async () => {
    const { quiz, learner, instructor } = await setUp();
    const { user: other } = await createTestUser();
    const attemptId = await startAttempt(quiz.quizId, learner.userId);

    for (const user of [other, instructor]) {
      const res = await request(app)
        .get(`/api/v1/attempts/${attemptId}`)
        .set("Authorization", authHeader(user.userId));
      expect(res.status).toBe(403);
    }
  });
});

describe("GET /api/v1/me/attempts", () => {
  it("lists only my attempts, newest first, optionally for one quiz", async () => {
    const { quiz, learner, instructor } = await setUp();
    const question = await createTestQuestion({ createdById: instructor.userId });
    const diagnostic = await createTestQuiz({
      createdById: instructor.userId,
      kind: "diagnostic",
      questionIds: [question.questionId],
    });
    const first = await startAttempt(quiz.quizId, learner.userId);
    await submit(first, learner.userId, []);
    const second = await startAttempt(diagnostic.quizId, learner.userId);
    // Someone else's attempt never shows up
    const { user: other } = await createTestUser();
    await startAttempt(diagnostic.quizId, other.userId);

    const all = await request(app)
      .get("/api/v1/me/attempts")
      .set("Authorization", authHeader(learner.userId));
    expect(all.status).toBe(200);
    expect(all.body.attempts.map((a: { attemptId: number }) => a.attemptId)).toEqual([
      second,
      first,
    ]);
    expect(all.body.attempts[1]).toMatchObject({
      status: "completed",
      totalScore: 0,
      quiz: { quizId: quiz.quizId, kind: "lesson", questionCount: 3 },
    });

    const filtered = await request(app)
      .get(`/api/v1/me/attempts?quizId=${quiz.quizId}`)
      .set("Authorization", authHeader(learner.userId));
    expect(filtered.body.attempts.map((a: { attemptId: number }) => a.attemptId)).toEqual([first]);

    const none = await request(app)
      .get("/api/v1/me/attempts?quizId=9999")
      .set("Authorization", authHeader(learner.userId));
    expect(none.status).toBe(200);
    expect(none.body.attempts).toEqual([]);
    expect(none.body).toMatchObject({ page: 1, total: 0, totalPages: 1 });

    const paged = await request(app)
      .get("/api/v1/me/attempts?page=2&pageSize=1")
      .set("Authorization", authHeader(learner.userId));
    expect(paged.body.attempts.map((a: { attemptId: number }) => a.attemptId)).toEqual([first]);
    expect(paged.body).toMatchObject({ page: 2, pageSize: 1, total: 2, totalPages: 2 });

    const done = await request(app)
      .get("/api/v1/me/attempts?status=completed")
      .set("Authorization", authHeader(learner.userId));
    expect(done.body.attempts.map((a: { attemptId: number }) => a.attemptId)).toEqual([first]);
    const open = await request(app)
      .get("/api/v1/me/attempts?status=in_progress")
      .set("Authorization", authHeader(learner.userId));
    expect(open.body.attempts.map((a: { attemptId: number }) => a.attemptId)).toEqual([second]);
  });

  it("is for learners only (403)", async () => {
    const { user: instructor } = await createTestUser({ role: "instructor" });

    const res = await request(app)
      .get("/api/v1/me/attempts")
      .set("Authorization", authHeader(instructor.userId));

    expect(res.status).toBe(403);
  });
});

// Time limit rule (modules/attempts/attempts.service.ts, closeAttemptIfTimeIsUp): a late submit is rejected,
// and a late or unsubmitted attempt is closed with score 0.
describe("quiz time limit", () => {
  // Gives the quiz a time limit and moves the attempt's start back in time. started_at can't be
  // set through the ORM (the database fills it in), so it is moved back in SQL.
  const setLimit = async (quizId: number, seconds: number) => {
    await db.orm.public.Quizzes.where({ quizId }).update({ timeLimitSeconds: seconds });
  };
  const startedAgo = async (attemptId: number, seconds: number) => {
    await db.runtime().execute(
      db.raw.sql`
        UPDATE quiz_attempts
        SET started_at = started_at - make_interval(secs => ${seconds})
        WHERE attempt_id = ${attemptId}
      `
        .affectedCount()
        .build(),
    );
  };
  const getResult = (attemptId: number, userId: number) =>
    request(app).get(`/api/v1/attempts/${attemptId}`).set("Authorization", authHeader(userId));

  it("rejects a submit after the deadline and the grace period, and closes the attempt", async () => {
    const { quiz, learner, tfng } = await setUp();
    await setLimit(quiz.quizId, 60);
    const attemptId = await startAttempt(quiz.quizId, learner.userId);
    await startedAgo(attemptId, 600);

    const res = await submit(attemptId, learner.userId, [
      { questionId: tfng.questionId, answer: "true" },
    ]);

    expect(res.status).toBe(409);
    const closed = await getResult(attemptId, learner.userId);
    expect(closed.body.result.attempt.totalScore).toBe(0);
    const rows = await db.orm.public.QuestionResponses.where({ attemptId }).all();
    expect(rows).toHaveLength(0);
  });

  it("still grades a submit inside the grace period", async () => {
    const { quiz, learner, tfng } = await setUp();
    await setLimit(quiz.quizId, 60);
    const attemptId = await startAttempt(quiz.quizId, learner.userId);
    await startedAgo(attemptId, 70);

    const res = await submit(attemptId, learner.userId, [
      { questionId: tfng.questionId, answer: "true" },
    ]);

    expect(res.status).toBe(200);
    expect(res.body.result.attempt.totalScore).toBe(1);
  });

  it("closes an unsubmitted attempt that ran out of time when it is opened again", async () => {
    const { quiz, learner } = await setUp();
    await setLimit(quiz.quizId, 60);
    const oldId = await startAttempt(quiz.quizId, learner.userId);
    await startedAgo(oldId, 600);

    const again = await start(quiz.quizId, learner.userId);

    // A fresh attempt, not the expired one
    expect(again.status).toBe(201);
    expect(again.body.attempt.attemptId).not.toBe(oldId);
    const old = await getResult(oldId, learner.userId);
    expect(old.body.result.attempt.completedAt).not.toBeNull();
    expect(old.body.result.attempt.totalScore).toBe(0);
    const rows = await db.orm.public.QuestionResponses.where({ attemptId: oldId }).all();
    expect(rows).toHaveLength(0);
    // The closed attempt can't be submitted afterwards
    const lateSubmit = await submit(oldId, learner.userId, []);
    expect(lateSubmit.status).toBe(409);
  });

  it("closes an expired attempt when it is read", async () => {
    const { quiz, learner } = await setUp();
    await setLimit(quiz.quizId, 60);
    const attemptId = await startAttempt(quiz.quizId, learner.userId);
    await startedAgo(attemptId, 600);

    const res = await getResult(attemptId, learner.userId);

    expect(res.status).toBe(200);
    expect(res.body.result.attempt.completedAt).not.toBeNull();
    expect(res.body.result.attempt.totalScore).toBe(0);
  });

  it("leaves an attempt alone while there is time, and during the grace period", async () => {
    const { quiz, learner } = await setUp();
    await setLimit(quiz.quizId, 60);
    const attemptId = await startAttempt(quiz.quizId, learner.userId);

    // 10 seconds in, and 70 seconds in (10 seconds over, inside the 30-second grace)
    for (const secondsAgo of [10, 60]) {
      await startedAgo(attemptId, secondsAgo);
      const res = await start(quiz.quizId, learner.userId);
      expect(res.status).toBe(200);
      expect(res.body.attempt.attemptId).toBe(attemptId);
      expect(res.body.attempt.completedAt).toBeNull();
    }
  });

  it("never closes a quiz without a time limit", async () => {
    const { quiz, learner } = await setUp();
    const attemptId = await startAttempt(quiz.quizId, learner.userId);
    await startedAgo(attemptId, 86400);

    const res = await start(quiz.quizId, learner.userId);

    expect(res.status).toBe(200);
    expect(res.body.attempt.attemptId).toBe(attemptId);
  });

  it("grades only the answers autosaved before the deadline when it closes an attempt", async () => {
    const { quiz, learner, tfng, choice } = await setUp();
    await setLimit(quiz.quizId, 60);
    const attemptId = await startAttempt(quiz.quizId, learner.userId);
    await startedAgo(attemptId, 600);
    const row = (await db.orm.public.QuizAttempts.first({ attemptId }))!;
    const at = (seconds: number) =>
      Temporal.Instant.fromEpochMilliseconds(
        row.startedAt.epochMilliseconds + seconds * 1000,
      ).toString();
    // tfng was answered (correctly) 20 s in; the choice question 200 s in, long after the deadline
    await db.orm.public.QuizAttempts.where({ attemptId }).update({
      draftAnswers: {
        [tfng.questionId]: { answer: "true", savedAt: at(20) },
        [choice.questionId]: { answer: "B", savedAt: at(200) },
      },
    });

    const res = await getResult(attemptId, learner.userId);

    expect(res.body.result.attempt.status).toBe("completed");
    expect(res.body.result.attempt.totalScore).toBe(1);
    const rows = await db.orm.public.QuestionResponses.where({ attemptId }).all();
    expect(rows.map((r) => r.questionId)).toEqual([tfng.questionId]);
    // The answers are evidence, so BKT ran in the same transaction
    expect(res.body.result.masteryChanges).toHaveLength(1);
    // And the learner is told the time ran out
    const notes = await db.orm.public.Notifications.where({ userId: learner.userId }).all();
    expect(notes.map((n) => n.type)).toEqual(["attempt.time_up"]);
    expect(notes[0]!.body).toBe("Your saved answers were graded: 1 of 3 correct.");
  });

  it("never auto-closes the diagnostic, so it can still be completed", async () => {
    const { instructor, tfng, learner } = await setUp();
    const diagnostic = await createTestQuiz({
      createdById: instructor.userId,
      kind: "diagnostic",
      questionIds: [tfng.questionId],
    });
    await setLimit(diagnostic.quizId, 60);
    const attemptId = await startAttempt(diagnostic.quizId, learner.userId);
    await startedAgo(attemptId, 600);

    const res = await start(diagnostic.quizId, learner.userId);

    expect(res.status).toBe(200);
    expect(res.body.attempt.attemptId).toBe(attemptId);
    expect(res.body.attempt.completedAt).toBeNull();
  });
});

describe("autosave (PUT / GET /api/v1/attempts/:attemptId/answers)", () => {
  const save = (attemptId: number, userId: number, responses: object[]) =>
    request(app)
      .put(`/api/v1/attempts/${attemptId}/answers`)
      .set("Authorization", authHeader(userId))
      .send({ responses, remainingSeconds: 123 });
  const load = (attemptId: number, userId: number) =>
    request(app)
      .get(`/api/v1/attempts/${attemptId}/answers`)
      .set("Authorization", authHeader(userId));

  it("saves the answers, keeps an unchanged answer's savedAt, and reads them back", async () => {
    const { quiz, learner, tfng, choice } = await setUp();
    const attemptId = await startAttempt(quiz.quizId, learner.userId);

    const first = await save(attemptId, learner.userId, [
      { questionId: tfng.questionId, answer: "true" },
    ]);
    expect(first.status).toBe(200);
    expect(first.body.savedAt).toBeTruthy();
    const before = await load(attemptId, learner.userId);
    const firstSavedAt = before.body.responses[0].savedAt;

    await new Promise((resolve) => setTimeout(resolve, 10));
    await save(attemptId, learner.userId, [
      { questionId: tfng.questionId, answer: "true" },
      { questionId: choice.questionId, answer: "A" },
    ]);
    const after = await load(attemptId, learner.userId);
    expect(after.status).toBe(200);
    expect(after.body.responses).toEqual([
      { questionId: tfng.questionId, answer: "true", savedAt: firstSavedAt },
      { questionId: choice.questionId, answer: "A", savedAt: expect.any(String) },
    ]);
    expect(after.body.responses[1].savedAt > firstSavedAt).toBe(true);
    // No time limit, so no time left to report; the client's remainingSeconds is ignored
    expect(after.body.remainingSeconds).toBeNull();
    expect(after.body.savedAt).not.toBeNull();
  });

  it("reports the server's time left on a timed quiz", async () => {
    const { quiz, learner } = await setUp();
    await db.orm.public.Quizzes.where({ quizId: quiz.quizId }).update({ timeLimitSeconds: 600 });
    const attemptId = await startAttempt(quiz.quizId, learner.userId);
    const res = await load(attemptId, learner.userId);
    expect(res.body.remainingSeconds).toBeGreaterThan(590);
    expect(res.body.remainingSeconds).toBeLessThanOrEqual(600);
    expect(res.body.responses).toEqual([]);
    expect(res.body.savedAt).toBeNull();
  });

  it("rejects a question outside the quiz (400), another learner (403), and a submitted attempt (409)", async () => {
    const { quiz, learner, tfng } = await setUp();
    const { user: other } = await createTestUser();
    const attemptId = await startAttempt(quiz.quizId, learner.userId);

    expect(
      (await save(attemptId, learner.userId, [{ questionId: 9999, answer: "x" }])).status,
    ).toBe(400);
    expect((await save(attemptId, other.userId, [])).status).toBe(403);

    await submit(attemptId, learner.userId, [{ questionId: tfng.questionId, answer: "true" }]);
    const late = await save(attemptId, learner.userId, [
      { questionId: tfng.questionId, answer: "false" },
    ]);
    expect(late.status).toBe(409);
  });

  const saveSeq = (attemptId: number, userId: number, responses: object[], clientSeq: number) =>
    request(app)
      .put(`/api/v1/attempts/${attemptId}/answers`)
      .set("Authorization", authHeader(userId))
      .send({ responses, clientSeq });

  it("ignores a save that arrives after a newer one (clientSeq)", async () => {
    const { quiz, learner, tfng, choice } = await setUp();
    const attemptId = await startAttempt(quiz.quizId, learner.userId);

    const newer = await saveSeq(
      attemptId,
      learner.userId,
      [
        { questionId: tfng.questionId, answer: "false" },
        { questionId: choice.questionId, answer: "B" },
      ],
      2,
    );
    expect(newer.status).toBe(200);
    expect(newer.body.stale).toBe(false);

    const older = await saveSeq(
      attemptId,
      learner.userId,
      [{ questionId: tfng.questionId, answer: "true" }],
      1,
    );
    expect(older.status).toBe(200);
    expect(older.body.stale).toBe(true);
    expect(older.body.savedAt).toBe(newer.body.savedAt);

    const after = await load(attemptId, learner.userId);
    expect(
      after.body.responses.map((r: { questionId: number; answer: unknown }) => [
        r.questionId,
        r.answer,
      ]),
    ).toEqual([
      [tfng.questionId, "false"],
      [choice.questionId, "B"],
    ]);
    expect(after.body.savedAt).toBe(newer.body.savedAt);

    // The same or a higher clientSeq is applied; so is a save without one (older clients)
    expect((await saveSeq(attemptId, learner.userId, [], 2)).body.stale).toBe(false);
    expect((await save(attemptId, learner.userId, [])).body.stale).toBe(false);
    expect((await saveSeq(attemptId, learner.userId, [], 1)).body.stale).toBe(true);
    expect((await saveSeq(attemptId, learner.userId, [], -1)).status).toBe(400);
  });

  it("applies parallel saves one at a time and keeps the newest", async () => {
    const { quiz, learner, tfng, choice, matching } = await setUp();
    const attemptId = await startAttempt(quiz.quizId, learner.userId);
    const answers = [
      { questionId: tfng.questionId, answer: "true" },
      { questionId: choice.questionId, answer: "A" },
      { questionId: matching.questionId, answer: { B: "ii", C: "i" } },
    ];

    // Save n holds the first n answers; they all race
    const results = await Promise.all(
      [1, 2, 3].map((n) => saveSeq(attemptId, learner.userId, answers.slice(0, n), n)),
    );
    for (const res of results) expect(res.status).toBe(200);

    // Whatever order they ran in, the newest save (3) is the one kept
    const after = await load(attemptId, learner.userId);
    expect(after.body.responses.map((r: { questionId: number }) => r.questionId)).toEqual(
      answers.map((a) => a.questionId).sort((a, b) => a - b),
    );
    const kept = results.find((res) => !res.body.stale && res.body.savedAt === after.body.savedAt);
    expect(kept).toBeDefined();
    // Every save that was ignored came in after save 3 had been applied
    expect(results[2]!.body.stale).toBe(false);
  });
});
