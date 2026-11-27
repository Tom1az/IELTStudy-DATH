// Roadmap Phase 3 / proposal §3: GET /api/v1/recommendations must answer in under 300 ms (p95).
//
// Run it on its own:  npx vitest run src/routes/recommendations.latency.integration.test.ts
// It prints the measured numbers. The budget is LATENCY_BUDGET_MS (default 300).
//
// Read the numbers with care: TEST_DATABASE_URL is often a local Postgres, where a query costs
// ~1 ms. On Supabase every query adds a network round trip (30-100 ms from Render), so for the
// number that goes in the report, point TEST_DATABASE_URL at a Supabase test database too.
import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";

import app from "../app.ts";
import { db } from "../prisma/db.ts";
import {
  authHeader,
  createTestCourse,
  createTestLesson,
  createTestSkill,
  createTestUser,
  enrollTestUser,
  resetDb,
} from "../test/db.ts";

const orm = db.orm.public;
const BUDGET_MS = Number(process.env.LATENCY_BUDGET_MS ?? 300);
const SKILLS = 20;
const CORE_LESSONS_PER_COURSE = 20;
const REMEDIAL_LESSONS_PER_COURSE = 20;
const COURSES = 3;
const RUNS = 40;

const percentile = (values: number[], p: number) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)]!;
};

const timeIt = async (call: () => Promise<{ status: number }>) => {
  const start = performance.now();
  const res = await call();
  const ms = performance.now() - start;
  expect(res.status).toBe(200);
  return ms;
};

let learnerId = 0;

// A catalogue the size of the seed (3 courses, ~40 lessons each, 20 skills), a learner enrolled in
// one course and weak in about half of the skills
beforeAll(async () => {
  await resetDb();
  const { user: instructor } = await createTestUser({ role: "instructor" });
  const { user: learner } = await createTestUser();
  learnerId = learner.userId;

  const skillIds: number[] = [];
  for (let i = 0; i < SKILLS; i++) skillIds.push((await createTestSkill()).skillId);

  for (let c = 0; c < COURSES; c++) {
    const course = await createTestCourse({ instructorId: instructor.userId, status: "approved" });
    if (c === 0) await enrollTestUser(learnerId, course.courseId);
    for (let i = 0; i < CORE_LESSONS_PER_COURSE; i++) {
      await createTestLesson({
        courseId: course.courseId,
        orderIndex: i,
        skillIds: [skillIds[i % SKILLS]!, skillIds[(i + 1) % SKILLS]!],
      });
    }
    for (let i = 0; i < REMEDIAL_LESSONS_PER_COURSE; i++) {
      await createTestLesson({
        courseId: course.courseId,
        kind: "remedial",
        orderIndex: CORE_LESSONS_PER_COURSE + i,
        skillIds: [skillIds[(i * 3) % SKILLS]!],
      });
    }
  }
  for (const [index, skillId] of skillIds.entries()) {
    await orm.UserSkillMastery.create({
      userId: learnerId,
      skillId,
      masteryProb: index % 2 === 0 ? 0.2 + (index % 5) * 0.08 : 0.8,
      observations: 4,
    });
  }
}, 120_000);

describe("GET /recommendations latency", () => {
  const get = () =>
    request(app).get("/api/v1/recommendations").set("Authorization", authHeader(learnerId));

  it(`serves a saved batch with p95 under ${BUDGET_MS} ms`, async () => {
    await get(); // generates and saves the batch, also warms the connection
    const times: number[] = [];
    for (let i = 0; i < RUNS; i++) times.push(await timeIt(get));

    const p95 = percentile(times, 95);
    console.info(
      `[latency] saved batch: p50=${percentile(times, 50).toFixed(1)} ms, p95=${p95.toFixed(1)} ms, max=${Math.max(...times).toFixed(1)} ms (${RUNS} runs)`,
    );
    expect(p95).toBeLessThan(BUDGET_MS);
  });

  it(`re-ranks from scratch (the slow path) with p95 under ${BUDGET_MS} ms`, async () => {
    const times: number[] = [];
    for (let i = 0; i < RUNS; i++) {
      // No saved batch, so the request runs the whole ranking
      await orm.Recommendations.where({ userId: learnerId }).deleteAll();
      times.push(await timeIt(get));
    }

    const p95 = percentile(times, 95);
    console.info(
      `[latency] full re-rank: p50=${percentile(times, 50).toFixed(1)} ms, p95=${p95.toFixed(1)} ms, max=${Math.max(...times).toFixed(1)} ms (${RUNS} runs)`,
    );
    expect(p95).toBeLessThan(BUDGET_MS);
  });
});
