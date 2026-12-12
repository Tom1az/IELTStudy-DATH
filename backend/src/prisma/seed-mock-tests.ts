// Adds the real IELTS tests as approved courses: the four Cambridge mock tests
// (seed-mock-tests-data.ts), the full practice tests from the shared collection
// (seed-actual-tests-data.ts) and the Writing question banks (seed-writing-bank-data.ts).
//
// `npm run seed` calls seedMockTests() on a fresh database. To add them to a database that
// already has data (yours, or staging), run `npm run seed:mock-tests`: it skips a mock test whose
// course title already exists, so running it twice adds nothing.
import { db } from "./db.ts";
import { varchar } from "../shared/db-types.ts";
import { createLesson, createQuizQuestions, loadSkillIds } from "./seed-helpers.ts";
import type { Orm, SkillIdOf } from "./seed-helpers.ts";
import { mockTests } from "./seed-mock-tests-data.ts";
import { actualTests } from "./seed-actual-tests-data.ts";
import { writingTask1Bank, writingTask2Bank } from "./seed-writing-bank-data.ts";

export const realTests = [...mockTests, ...actualTests, writingTask1Bank, writingTask2Bank];

type Staff = { instructorId: number; adminId: number };

// Returns the titles of the courses it created
export const seedMockTests = async (orm: Orm, skillIdOf: SkillIdOf, staff: Staff) => {
  const created: string[] = [];
  const now = Temporal.Now.instant();

  for (const test of realTests) {
    const title = varchar<255>(test.title);
    if (await orm.Courses.first({ title })) continue;

    // Approved, like the other seeded courses, so learners see it straight away
    const course = await orm.Courses.create({
      instructorId: staff.instructorId,
      title,
      description: test.description,
      targetLevel: test.level,
      status: "approved",
      reviewedById: staff.adminId,
      submittedAt: now,
      reviewedAt: now,
    });

    for (const [orderIndex, lesson] of test.lessons.entries()) {
      const lessonId = await createLesson(
        orm,
        skillIdOf,
        course.courseId,
        lesson,
        "core",
        orderIndex,
      );
      if (!lesson.quiz) continue;

      const quiz = await orm.Quizzes.create({
        kind: "lesson",
        lessonId,
        createdById: staff.instructorId,
        title: varchar<255>(lesson.quiz.title),
        timeLimitSeconds: lesson.quiz.timeLimitSeconds ?? null,
      });
      await createQuizQuestions(
        orm,
        skillIdOf,
        quiz.quizId,
        lesson.quiz.groups,
        staff.instructorId,
        lessonId,
      );
    }
    created.push(test.title);
  }
  return created;
};

// Run on its own: add the mock tests to an existing, seeded database
if (import.meta.main) {
  try {
    const created = await db.transaction(async (tx) => {
      const orm = tx.orm.public;
      const admin = await orm.Users.first({ email: varchar<255>("admin@ieltstudy.dev") });
      const instructor = await orm.Users.first({
        email: varchar<255>("instructor@ieltstudy.dev"),
      });
      if (!admin || !instructor) throw new Error("Run `npm run seed` first.");

      return seedMockTests(orm, await loadSkillIds(orm), {
        instructorId: instructor.userId,
        adminId: admin.userId,
      });
    });
    console.log(
      created.length > 0
        ? `Added ${created.length} courses: ${created.join(", ")}.`
        : "These courses are already in the database; nothing added.",
    );
  } finally {
    await db.close();
  }
}
