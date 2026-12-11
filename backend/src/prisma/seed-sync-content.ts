// Brings a database that was seeded earlier up to date with the current seed content, without
// touching accounts or learning history:
//   1. rewrites the seeded quiz questions (text, options, answer key, explanation) in place, and
//      re-letters saved answers so each still points at the option the learner chose;
//   2. adds the lesson recordings and videos from seed-media.ts that the database doesn't have,
//      and updates the transcripts of those it has;
//   3. updates the mock tests' descriptions, lesson texts and question sheets (their recordings
//      and pictures moved from Google Drive into the repository) and their questions.
// `npm run seed` already does all this on a fresh database. Running this twice changes nothing.
//
//   npm run seed:sync-content
import { db } from "./db.ts";
import { varchar } from "../shared/db-types.ts";
import type { Json } from "../modules/questions/questions.service.ts";
import { courses, diagnostic, type QuestionGroup, type SeedQuestion } from "./seed-data.ts";
import { createLessonPassage, type Orm } from "./seed-helpers.ts";
import { lessonMediaFor } from "./seed-media.ts";
import { mockTests } from "./seed-mock-tests-data.ts";

type Option = { id: string; text: string };
type Report = {
  questions: number;
  answers: number;
  passages: number;
  texts: number;
  skipped: string[];
};

const isOptionList = (value: unknown): value is Option[] =>
  Array.isArray(value) &&
  value.every((o) => typeof o === "object" && o !== null && "id" in o && "text" in o);

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// old option id -> new option id, for options whose text is unchanged but whose letter moved
const reletter = (before: unknown, after: unknown) => {
  const map = new Map<string, string>();
  if (!isOptionList(before) || !isOptionList(after)) return map;
  for (const old of before) {
    const moved = after.find((o) => o.text === old.text);
    if (moved && moved.id !== old.id) map.set(old.id, moved.id);
  }
  return map;
};

const syncQuiz = async (
  orm: Orm,
  quizId: number,
  groups: QuestionGroup[],
  label: string,
  report: Report,
) => {
  const seedQuestions: SeedQuestion[] = groups.flatMap((g) => g.questions);
  const links = await orm.QuizQuestions.where({ quizId })
    .orderBy((qq) => qq.orderIndex.asc())
    .all();
  if (links.length !== seedQuestions.length) {
    report.skipped.push(
      `${label}: has ${links.length} questions, the seed has ${seedQuestions.length}`,
    );
    return;
  }

  for (const [i, link] of links.entries()) {
    const seed = seedQuestions[i]!;
    const row = await orm.Questions.first({ questionId: link.questionId });
    if (!row) continue;
    if (row.questionType !== seed.type) {
      report.skipped.push(`${label} question ${i + 1}: the type changed, so it was left alone`);
      continue;
    }

    const next = {
      questionText: seed.text,
      options: (seed.options ?? null) as Json | null,
      answerKey: seed.answer as Json,
      explanation: seed.explanation ?? null,
    };
    if (
      row.questionText === next.questionText &&
      same(row.options, next.options) &&
      same(row.answerKey, next.answerKey) &&
      row.explanation === next.explanation
    ) {
      continue;
    }

    // A rewritten question (new wording) keeps old answers as they were: their letters meant other options
    const letters =
      row.questionText === seed.text
        ? reletter(row.options, next.options)
        : new Map<string, string>();
    await orm.Questions.where({ questionId: row.questionId }).update(next);
    report.questions++;
    if (letters.size === 0) continue;

    for (const response of await orm.QuestionResponses.where({
      questionId: row.questionId,
    }).all()) {
      const moved =
        typeof response.userAnswer === "string" ? letters.get(response.userAnswer) : undefined;
      if (!moved) continue;
      await orm.QuestionResponses.where({ responseId: response.responseId }).update({
        userAnswer: moved,
      });
      report.answers++;
    }

    // Autosaved answers of attempts still in progress: { "<questionId>": { answer, savedAt } }
    const open = await orm.QuizAttempts.where({ quizId, completedAt: null }).all();
    for (const attempt of open) {
      const drafts = attempt.draftAnswers as Record<string, { answer?: unknown }> | null;
      const draft = drafts?.[String(row.questionId)];
      const moved = typeof draft?.answer === "string" ? letters.get(draft.answer) : undefined;
      if (!drafts || !draft || !moved) continue;
      const updated = { ...drafts, [String(row.questionId)]: { ...draft, answer: moved } };
      await orm.QuizAttempts.where({ attemptId: attempt.attemptId }).update({
        draftAnswers: updated as Json,
      });
      report.answers++;
    }
  }
};

export const syncSeedContent = async (orm: Orm): Promise<Report> => {
  const report: Report = { questions: 0, answers: 0, passages: 0, texts: 0, skipped: [] };
  const instructor = await orm.Users.first({ email: varchar<255>("instructor@ieltstudy.dev") });
  if (!instructor) throw new Error("Run `npm run seed` first.");

  const diagnosticQuiz = await orm.Quizzes.first({
    kind: "diagnostic",
    title: varchar<255>(diagnostic.title),
  });
  if (diagnosticQuiz)
    await syncQuiz(orm, diagnosticQuiz.quizId, diagnostic.groups, "Placement test", report);
  else report.skipped.push("Placement test: not found");

  for (const course of courses) {
    const courseRow = await orm.Courses.first({ title: varchar<255>(course.title) });
    if (!courseRow) {
      report.skipped.push(`${course.title}: not found`);
      continue;
    }
    const lessons = await orm.Lessons.where({ courseId: courseRow.courseId }).all();
    const lessonIds = lessons.map((l) => l.lessonId);

    const quiz = lessonIds.length
      ? await orm.Quizzes.where((q) => q.lessonId.in(lessonIds))
          .where({ title: varchar<255>(course.quiz.title) })
          .first()
      : null;
    if (quiz) await syncQuiz(orm, quiz.quizId, course.quiz.groups, course.quiz.title, report);
    else report.skipped.push(`${course.quiz.title}: not found`);

    for (const lesson of lessons) {
      const media = lessonMediaFor(lesson.title);
      const existing = await orm.PassagesMedia.where({ lessonId: lesson.lessonId }).all();
      // A recording that was rebuilt with a changed script: its transcript follows
      for (const item of media) {
        const row = existing.find((p) => p.title === item.title);
        if (row && row.content !== item.content) {
          await orm.PassagesMedia.where({ passageId: row.passageId }).update({
            content: item.content,
          });
          report.texts++;
        }
      }
      const missing = media.filter((m) => !existing.some((p) => p.title === m.title));
      if (missing.length === 0) continue;

      // The lesson's own media comes first on the page, as on a fresh seed: move the other
      // passages (e.g. the quiz's recording) after it
      const own = new Set(media.map((m) => m.title));
      for (const passage of existing) {
        if (own.has(passage.title ?? "") || passage.orderIndex >= media.length) continue;
        await orm.PassagesMedia.where({ passageId: passage.passageId }).update({
          orderIndex: passage.orderIndex + media.length,
        });
      }
      for (const [index, item] of media.entries()) {
        if (!missing.includes(item)) continue;
        await createLessonPassage(orm, lesson.lessonId, instructor.userId, item, index);
        report.passages++;
      }
    }
  }

  await syncMockTests(orm, report);
  return report;
};

// The mock tests: course description, lesson texts, question sheets (passages) and questions
const syncMockTests = async (orm: Orm, report: Report) => {
  for (const test of mockTests) {
    const course = await orm.Courses.first({ title: varchar<255>(test.title) });
    if (!course) continue; // not added to this database; `npm run seed:mock-tests` adds it
    if (course.description !== test.description) {
      await orm.Courses.where({ courseId: course.courseId }).update({
        description: test.description,
      });
      report.texts++;
    }

    for (const lesson of test.lessons) {
      const row = await orm.Lessons.first({
        courseId: course.courseId,
        title: varchar<255>(lesson.title),
      });
      if (!row) {
        report.skipped.push(`${test.title} / ${lesson.title}: not found`);
        continue;
      }
      if (row.content !== lesson.content) {
        await orm.Lessons.where({ lessonId: row.lessonId }).update({ content: lesson.content });
        report.texts++;
      }
      if (!lesson.quiz) continue;

      const passages = await orm.PassagesMedia.where({ lessonId: row.lessonId }).all();
      for (const group of lesson.quiz.groups) {
        const seed = group.passage;
        const passage = seed && passages.find((p) => p.title === seed.title);
        if (seed && passage && passage.content !== seed.content) {
          await orm.PassagesMedia.where({ passageId: passage.passageId }).update({
            content: seed.content,
          });
          report.texts++;
        }
      }

      const quiz = await orm.Quizzes.first({
        lessonId: row.lessonId,
        title: varchar<255>(lesson.quiz.title),
      });
      if (quiz) await syncQuiz(orm, quiz.quizId, lesson.quiz.groups, lesson.quiz.title, report);
    }
  }
};

if (import.meta.main) {
  try {
    const report = await db.transaction((tx) => syncSeedContent(tx.orm.public));
    console.log(
      `Updated ${report.questions} questions and ${report.texts} texts, re-lettered ${report.answers} saved answers, added ${report.passages} recordings and videos.`,
    );
    for (const line of report.skipped) console.warn(`Skipped: ${line}`);
  } finally {
    await db.close();
  }
}
