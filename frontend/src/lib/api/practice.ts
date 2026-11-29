import type { Paginated, PracticeSet, QuizAttempt, Recommendation, SkillCategory } from "@/lib/types";
import type {
  BackendAnswer, BackendAttempt, BackendAttemptResult, BackendAttemptSummary, BackendEnrollment, BackendLesson, BackendLessonDetail, BackendQuizForLearner, BackendSkill,
} from "./backend-types";
import { ApiError, backendRequest, fetchAllPages, optional } from "./client";
import type { PageMeta } from "./client";
import { meApi } from "./learning";
import { buildSyllabus, lessonCategory, toCourse, toRecommendation, toSkillCategories, type SkillCategories } from "./mappers";
import { answerOrder, toBackendAnswer, toSections, toUiAnswer } from "./quiz-mappers";

/**
 * Quizzes: the practice list, taking a quiz, the post-quiz review, history and the
 * diagnostic (placement quiz). Decisions: `docs/plans/phase-4-frontend.md`.
 */

/* ───────── DTOs ───────── */

/** The quiz as the player and the review show it in their header. */
export interface QuizInfo {
  id: string;
  title: string;
  skill: SkillCategory;
  minutes: number; // 0 = no time limit
}

export interface AttemptSession {
  quiz: QuizInfo;
  /** The passages and their questions (answers removed). */
  sections: PracticeSet[];
  attempt: QuizAttempt;
  /** The lesson the quiz belongs to, for the "exit" link. Null for the diagnostic. */
  courseId: string | null;
  lessonId: string | null;
  lessonTitle?: string;
  /** Where the answers restored into this session came from. */
  restoredFrom: "server" | "device" | null;
}

export interface SkillChange {
  skillId: string;
  name: string;
  category: SkillCategory;
  before: number;
  after: number;
}

export interface AttemptResult {
  attempt: QuizAttempt;
  quiz: QuizInfo;
  /** The passages and questions, with answers and explanations. */
  sections: PracticeSet[];
  /** How each measured skill's mastery moved. Empty until BKT runs (Phase 3). */
  changes: SkillChange[];
  /** Estimated bands. Null until BKT mastery exists (Phase 3). */
  bands: Record<SkillCategory, number> | null;
  overall: number | null;
  recommendations: Recommendation[];
}

export interface PracticeListItem {
  quiz: { id: string; title: string; skill: SkillCategory; minutes: number; questions: number };
  course: { id: string; levelName: string; level: number };
  lessonId: string;
  lessonTitle: string;
  attempts: number;
  best: number | null;
  last: { score: number; max: number; at: string; attemptId: string } | null;
  inProgress: boolean;
}

export interface HistoryRow {
  attemptId: string;
  quiz: { id: string; title: string; skill: SkillCategory | null };
  courseLevelName: string;
  /** The score to show: the instructor's adjusted score when there is one. */
  score: number;
  /** The automatic score, kept so the table can show what was adjusted. */
  autoScore: number;
  /** True when an instructor changed this attempt's score by hand. */
  adjusted: boolean;
  max: number;
  completedAt: string;
  kind: "practice" | "placement";
}

export interface Placement {
  sections: PracticeSet[];
  totalQuestions: number;
  minutes: number;
  alreadyDone: boolean;
  quizId: string;
  /** My finished diagnostic attempt, to link to its review. */
  completedAttemptId?: string;
}

/** The result of one autosave: where the answers ended up, and when. */
export interface SaveOutcome {
  where: "server" | "device";
  at: string;
  /**
   * The backend was already holding a newer save (another tab or device), so it ignored this
   * one. Nothing from such a response may be written over what this tab has.
   */
  stale?: boolean;
}

/* ───────── Shared loaders ───────── */

async function loadCategories(): Promise<SkillCategories> {
  const res = await backendRequest<{ skills: BackendSkill[] }>("GET", "/skills");
  return toSkillCategories(res.skills);
}

async function loadQuiz(quizId: number | string): Promise<BackendQuizForLearner> {
  const res = await backendRequest<{ quiz: BackendQuizForLearner }>("GET", `/quizzes/${quizId}`);
  return res.quiz;
}

async function loadLesson(lessonId: number | string): Promise<BackendLessonDetail> {
  const res = await backendRequest<{ lesson: BackendLessonDetail }>("GET", `/lessons/${lessonId}`);
  return res.lesson;
}

const minutesOf = (seconds: number | null) => (seconds ? Math.round(seconds / 60) : 0);

/**
 * The score a learner is shown. `totalScore` is what the automatic marking gave;
 * `finalScore` is the instructor's override when there is one, and the same number otherwise.
 * Every screen shows `finalScore`.
 */
const shownScore = (a: BackendAttempt) => a.finalScore ?? a.totalScore ?? 0;

/** True when an instructor changed the score by hand. */
const isAdjusted = (a: BackendAttempt) =>
  a.totalScore !== null && a.finalScore !== null && a.finalScore !== a.totalScore;

/* ───────── Answers in progress ───────── */

/**
 * Answers are autosaved to the backend while the quiz is open, so a learner can finish on
 * another device or after a crash:
 *
 *   PUT /attempts/{attemptId}/answers  { responses, remainingSeconds, clientSeq } -> { savedAt, stale }
 *   GET /attempts/{attemptId}/answers  -> { responses, remainingSeconds, savedAt }
 *
 * This browser keeps its own copy as well. It is what the player falls back to when the
 * network (or the endpoint) isn't there, and it is only read when the server has nothing
 * newer, so the two copies can't disagree.
 */
const draftKey = (attemptId: string) => `ieltstudy.attempt.${attemptId}`;

interface Draft {
  answers: Record<string, string>;
  remainingSeconds?: number;
  /** The last `clientSeq` this browser sent for the attempt (see the autosave queue below). */
  clientSeq?: number;
}

/** Converting answers needs the quiz, so the one the player opened is kept for the autosave. */
const openQuizzes = new Map<string, BackendQuizForLearner>();

function loadDraft(attemptId: string): Draft | null {
  try {
    const raw = window.localStorage.getItem(draftKey(attemptId));
    return raw ? (JSON.parse(raw) as Draft) : null;
  } catch {
    return null;
  }
}

function saveDraft(attemptId: string, draft: Draft) {
  try {
    // A save that carries no number keeps the one already stored
    const clientSeq = draft.clientSeq ?? loadDraft(attemptId)?.clientSeq;
    window.localStorage.setItem(draftKey(attemptId), JSON.stringify(clientSeq === undefined ? draft : { ...draft, clientSeq }));
  } catch {
    /* storage full or unavailable: the answers are still in the page */
  }
}

function clearDraft(attemptId: string) {
  try {
    window.localStorage.removeItem(draftKey(attemptId));
  } catch {
    /* storage unavailable */
  }
}

/** Reads back what the backend has for this attempt. Null while the endpoint isn't there. */
async function loadServerDraft(attemptId: string, quiz: BackendQuizForLearner): Promise<Draft | null> {
  const res = await optional(() =>
    backendRequest<{ responses: { questionId: number; answer: BackendAnswer | null }[]; remainingSeconds: number | null }>("GET", `/attempts/${attemptId}/answers`),
  );
  if (!res || res.responses.length === 0) return null;

  const answers: Record<string, string> = {};
  for (const saved of res.responses) {
    const question = quiz.questions.find((q) => q.questionId === saved.questionId);
    if (question) answers[String(saved.questionId)] = toUiAnswer(question, saved.answer);
  }
  return { answers, remainingSeconds: res.remainingSeconds ?? undefined };
}

/* ───────── The autosave queue ───────── */

/**
 * One autosave request per attempt at a time. While a PUT is on its way, a newer set of
 * answers only replaces the one waiting to be sent, so the backend never has two saves of the
 * same attempt in flight and the one it applies last is always the newest.
 *
 * `clientSeq` is how the backend orders the saves it does receive: it ignores (`stale: true`)
 * any save numbered below the last one it applied. The number has to keep rising across page
 * loads as well, because the backend stores the last `clientSeq` with the attempt's saved
 * answers (`backend/src/services/attempts.ts`): a counter that started again at 1 when a
 * learner resumed an attempt would be ignored for the rest of that attempt. `Date.now()`
 * rises on its own, `lastSeq + 1` covers two saves inside the same millisecond, and the last
 * number used is kept with this browser's copy of the answers, so a page that opens the
 * attempt again carries on from it.
 */
interface SaveQueue {
  /** The last `clientSeq` this tab sent. */
  lastSeq: number;
  /** Whether a PUT is on its way. */
  running: boolean;
  /** The newest answers waiting to be sent. Only ever one: older ones are dropped. */
  next: { answers: Record<string, string>; seconds: number } | null;
  /** The callers whose save was folded into `next`; they get the outcome of the send. */
  waiting: { resolve: (outcome: SaveOutcome) => void; reject: (err: unknown) => void }[];
}

const saveQueues = new Map<string, SaveQueue>();

/** The answers the backend accepts: the answered questions of this quiz, in its own shape. */
function toSavedResponses(quiz: BackendQuizForLearner, answers: Record<string, string>) {
  const responses: { questionId: number; answer: BackendAnswer }[] = [];
  for (const [questionId, value] of Object.entries(answers)) {
    const question = quiz.questions.find((q) => String(q.questionId) === questionId);
    if (!question) continue;
    const answer = toBackendAnswer(question, value);
    // An empty answer is not sent: the backend reads a missing one as "not answered yet"
    if (answer === null) continue;
    responses.push({ questionId: question.questionId, answer });
  }
  return responses;
}

/** One PUT. The answers also sit in this browser already, so a failure is never fatal. */
async function putAnswers(
  attemptId: string,
  quiz: BackendQuizForLearner,
  job: { answers: Record<string, string>; seconds: number },
  queue: SaveQueue,
): Promise<SaveOutcome> {
  queue.lastSeq = Math.max(Date.now(), queue.lastSeq + 1);
  // Kept with the answers, so a page that opens this attempt again carries on numbering from here
  saveDraft(attemptId, { answers: job.answers, remainingSeconds: job.seconds, clientSeq: queue.lastSeq });
  const res = await optional(() =>
    backendRequest<{ savedAt: string; stale?: boolean }>("PUT", `/attempts/${attemptId}/answers`, {
      responses: toSavedResponses(quiz, job.answers),
      remainingSeconds: job.seconds,
      clientSeq: queue.lastSeq,
    }),
  );
  if (!res) return { where: "device", at: new Date().toISOString() };
  // A newer save is already on the server: this one changed nothing, so its `savedAt` says
  // nothing about the answers in this tab and must not be shown as "saved".
  if (res.stale) return { where: "device", at: new Date().toISOString(), stale: true };
  return { where: "server", at: res.savedAt };
}

/** Sends whatever is waiting, then whatever arrived while that was in flight. */
async function drainSaveQueue(attemptId: string, quiz: BackendQuizForLearner, queue: SaveQueue): Promise<SaveOutcome> {
  queue.running = true;
  try {
    let outcome: SaveOutcome = { where: "device", at: new Date().toISOString() };
    while (queue.next) {
      const job = queue.next;
      queue.next = null;
      try {
        outcome = await putAnswers(attemptId, quiz, job, queue);
      } catch (err) {
        // The player tries again on the next change or on its own timer
        for (const waiter of queue.waiting.splice(0)) waiter.reject(err);
        throw err;
      }
      // Whoever asked for a save while this one was running gets its outcome, unless newer
      // answers are already waiting: then they wait for those instead.
      if (!queue.next) for (const waiter of queue.waiting.splice(0)) waiter.resolve(outcome);
    }
    return outcome;
  } finally {
    queue.running = false;
  }
}

function toAttempt(a: BackendAttempt, kind: QuizAttempt["kind"], draft: Draft | null): QuizAttempt {
  return {
    id: String(a.attemptId),
    quizId: String(a.quizId),
    kind,
    status: a.status === "completed" ? "submitted" : "in_progress",
    answers: draft?.answers ?? {},
    remainingSeconds: draft?.remainingSeconds,
    totalScore: shownScore(a),
    autoScore: a.totalScore ?? 0,
    scoreAdjusted: isAdjusted(a),
    maxScore: a.maxScore,
    startedAt: a.startedAt,
    completedAt: a.completedAt ?? undefined,
    responses: [],
  };
}

/* ───────── Post-quiz review ───────── */

/** The quiz's main skill: the category that carries the most weight across its questions. */
function mainCategory(result: BackendAttemptResult, categories: SkillCategories): SkillCategory {
  const weight: Record<SkillCategory, number> = { listening: 0, reading: 0, writing: 0, speaking: 0 };
  for (const r of result.responses) {
    for (const tag of r.skills) {
      const category = categories.get(tag.skillId);
      if (category) weight[category] += tag.weight;
    }
  }
  let best: SkillCategory = "reading";
  for (const c of Object.keys(weight) as SkillCategory[]) {
    if (weight[c] > weight[best]) best = c;
  }
  return best;
}

function buildResult(result: BackendAttemptResult, quiz: BackendQuizForLearner, categories: SkillCategories): AttemptResult {
  const skill = mainCategory(result, categories);
  const sections = toSections(quiz, skill);
  const byId = new Map(result.responses.map((r) => [String(r.questionId), r]));

  // Fill in the answers and explanations, which only come with the graded result
  for (const section of sections) {
    for (const q of section.questions) {
      const r = byId.get(q.id);
      const backendQ = quiz.questions.find((x) => String(x.questionId) === q.id);
      if (!r || !backendQ) continue;
      q.answerKey = toUiAnswer(backendQ, r.correctAnswer);
      q.explanation = r.explanation ?? "";
    }
  }

  const attempt = toAttempt(result.attempt, quiz.kind === "diagnostic" ? "placement" : "practice", null);
  for (const r of result.responses) {
    const backendQ = quiz.questions.find((x) => x.questionId === r.questionId);
    const value = backendQ ? toUiAnswer(backendQ, r.userAnswer) : "";
    attempt.answers[String(r.questionId)] = value;
    attempt.responses.push({ questionId: String(r.questionId), userAnswer: value, isCorrect: r.isCorrect, attemptOrder: r.attemptOrder ?? 0, responseTimeSeconds: r.responseTimeSeconds ?? 0 });
  }

  const changes: SkillChange[] = result.masteryChanges.map((c) => ({
    skillId: String(c.skillId),
    name: c.name,
    category: categories.get(c.skillId) ?? skill,
    // `before` is null the first time a skill is measured; showing no change is the honest picture
    before: c.before ?? c.after,
    after: c.after,
  }));

  return {
    attempt,
    quiz: { id: String(quiz.quizId), title: quiz.title, skill, minutes: minutesOf(quiz.timeLimitSeconds) },
    sections,
    changes,
    bands: null,
    overall: null,
    recommendations: result.recommendations.map((r) => toRecommendation(r, categories)),
  };
}

/**
 * Fills in the estimated bands from my current mastery. They stay null until I have been
 * measured in all four skills.
 */
async function withBands(result: AttemptResult): Promise<AttemptResult> {
  const mastery = await meApi.mastery().catch(() => null);
  return { ...result, bands: mastery?.bands ?? null, overall: mastery?.overall ?? null };
}

/* ───────── API ───────── */

export const practiceApi = {
  /**
   * Every quiz in the lessons of my enrolled courses, with my best and last score.
   * Quizzes are only listed on the lesson itself (`GET /lessons/:id`), so this loads each
   * open core lesson. Locked lessons are skipped: their content is not served until they
   * unlock. Remedial lessons are skipped too, as learners reach them through recommendations.
   */
  async list(params: { skill?: SkillCategory | "all"; courseId?: string } = {}): Promise<PracticeListItem[]> {
    const [enrollmentsRes, attemptsRes, categories] = await Promise.all([
      backendRequest<{ enrollments: BackendEnrollment[] }>("GET", "/me/enrollments"),
      fetchAllPages<BackendAttemptSummary>("/me/attempts", "attempts").then((attempts) => ({ attempts })),
      loadCategories(),
    ]);

    const enrollments = enrollmentsRes.enrollments.filter((e) => !params.courseId || String(e.course.courseId) === params.courseId);
    const lessonLists = await Promise.all(
      enrollments.map((e) => backendRequest<{ lessons: BackendLesson[] }>("GET", `/courses/${e.course.courseId}/lessons`).then((r) => r.lessons)),
    );

    // The lessons to open, in syllabus order, with the course and skill section they belong to
    const toOpen: { course: PracticeListItem["course"]; lesson: BackendLesson; skill: SkillCategory }[] = [];
    for (let i = 0; i < enrollments.length; i++) {
      const course = toCourse(enrollments[i].course);
      for (const section of buildSyllabus(lessonLists[i], categories)) {
        if (params.skill && params.skill !== "all" && section.skill !== params.skill) continue;
        for (const entry of section.entries) {
          if (!entry.lesson.locked) toOpen.push({ course: { id: course.id, levelName: course.levelName, level: course.level }, lesson: entry.lesson, skill: section.skill });
        }
      }
    }
    const details = await Promise.all(toOpen.map((x) => loadLesson(x.lesson.lessonId)));

    const items: PracticeListItem[] = [];
    for (let i = 0; i < toOpen.length; i++) {
      const { course, skill } = toOpen[i];
      for (const quiz of details[i].quizzes) {
        // `/me/attempts` is newest first, so the first completed attempt is the last one
        const mine = attemptsRes.attempts.filter((a) => a.quizId === quiz.quizId);
        const done = mine.filter((a) => a.status === "completed");
        let best: number | null = null;
        for (const a of done) {
          if (best === null || shownScore(a) > best) best = shownScore(a);
        }
        const last = done[0];
        items.push({
          quiz: { id: String(quiz.quizId), title: quiz.title, skill, minutes: minutesOf(quiz.timeLimitSeconds), questions: quiz.questionCount },
          course,
          lessonId: String(details[i].lessonId),
          lessonTitle: details[i].title,
          attempts: done.length,
          best,
          last: last ? { score: shownScore(last), max: last.maxScore, at: last.completedAt ?? last.startedAt, attemptId: String(last.attemptId) } : null,
          inProgress: mine.some((a) => a.status === "in_progress"),
        });
      }
    }
    // Highest level first
    items.sort((a, b) => b.course.level - a.course.level);
    return items;
  },

  /**
   * Starts the quiz, or resumes my unfinished attempt. The answers come back from the
   * backend's autosave; if it has none (or doesn't answer), the copy this browser kept is
   * used instead. The lesson is loaded too, for the skill label and the "exit" link.
   */
  async start(quizId: string): Promise<AttemptSession> {
    const [res, categories] = await Promise.all([
      backendRequest<{ attempt: BackendAttempt; quiz: BackendQuizForLearner }>("POST", `/quizzes/${quizId}/attempts`),
      loadCategories(),
    ]);
    const quiz = res.quiz;
    const attemptId = String(res.attempt.attemptId);
    openQuizzes.set(attemptId, quiz);
    // Opening the player again starts with a clean queue, unless a save is still on its way
    if (!saveQueues.get(attemptId)?.running) saveQueues.delete(attemptId);

    let lesson: BackendLessonDetail | null = null;
    let skill: SkillCategory | undefined;
    if (quiz.lessonId !== null) {
      lesson = await loadLesson(quiz.lessonId);
      skill = lessonCategory(lesson, categories);
    }

    const fromServer = await loadServerDraft(attemptId, quiz);
    const draft = fromServer ?? loadDraft(attemptId);

    const sections = toSections(quiz, skill);
    return {
      quiz: { id: String(quiz.quizId), title: quiz.title, skill: sections[0].skill, minutes: minutesOf(quiz.timeLimitSeconds) },
      sections,
      attempt: toAttempt(res.attempt, quiz.kind === "diagnostic" ? "placement" : "practice", draft),
      courseId: lesson ? String(lesson.courseId) : null,
      lessonId: lesson ? String(lesson.lessonId) : null,
      lessonTitle: lesson?.title,
      restoredFrom: fromServer ? "server" : draft ? "device" : null,
    };
  },

  /**
   * Autosave. The answers go to this browser first and then to the backend, so nothing is
   * lost if the tab closes between two saves. Only one request per attempt is in flight at a
   * time: answers that change while it is running replace the ones waiting to be sent, and
   * the caller is told the outcome of that later send (see `drainSaveQueue`).
   */
  async save(attemptId: string, answers: Record<string, string>, remainingSeconds: number): Promise<SaveOutcome> {
    const seconds = Math.round(remainingSeconds);
    saveDraft(attemptId, { answers, remainingSeconds: seconds });

    const quiz = openQuizzes.get(attemptId);
    if (!quiz) return { where: "device", at: new Date().toISOString() };

    let queue = saveQueues.get(attemptId);
    if (!queue) {
      // Carries on from the last number this browser used on this attempt, so a save sent
      // right after a reload is never read as an old one
      queue = { lastSeq: loadDraft(attemptId)?.clientSeq ?? 0, running: false, next: null, waiting: [] };
      saveQueues.set(attemptId, queue);
    }
    // Only the newest answers are ever sent; an older set that never left is simply dropped
    queue.next = { answers, seconds };
    if (queue.running) {
      const pending = queue;
      return new Promise<SaveOutcome>((resolve, reject) => pending.waiting.push({ resolve, reject }));
    }
    return drainSaveQueue(attemptId, quiz, queue);
  },

  /**
   * Sends my answers. The backend wants them in the order I answered, which the player
   * records as `touchOrder` (the first time each question was touched).
   * Questions left empty are not sent: the backend counts them as wrong.
   */
  async submit(attemptId: string, answers: Record<string, string>, timings: Record<string, number> = {}, touchOrder: string[] = []): Promise<AttemptResult> {
    const before = await backendRequest<{ result: BackendAttemptResult }>("GET", `/attempts/${attemptId}`);
    const quiz = await loadQuiz(before.result.attempt.quizId);

    const responses: { questionId: number; answer: unknown; responseTimeSeconds?: number }[] = [];
    for (const id of answerOrder(touchOrder, answers)) {
      const question = quiz.questions.find((q) => String(q.questionId) === id);
      if (!question) continue;
      const answer = toBackendAnswer(question, answers[id] ?? "");
      if (answer === null) continue;
      const seconds = timings[id];
      responses.push({ questionId: question.questionId, answer, responseTimeSeconds: seconds === undefined ? undefined : Math.round(seconds * 10) / 10 });
    }

    const res = await backendRequest<{ result: BackendAttemptResult }>("POST", `/attempts/${attemptId}/submit`, { responses });
    clearDraft(attemptId);
    openQuizzes.delete(attemptId);
    saveQueues.delete(attemptId);
    return withBands(buildResult(res.result, quiz, await loadCategories()));
  },

  /** The post-quiz review: the graded attempt, merged with the quiz for its options and passages. */
  async result(attemptId: string): Promise<AttemptResult> {
    const res = await backendRequest<{ result: BackendAttemptResult }>("GET", `/attempts/${attemptId}`);
    if (res.result.attempt.status !== "completed") throw new ApiError(409, "HTTP_409", "This attempt hasn't been submitted yet.");
    const [quiz, categories] = await Promise.all([loadQuiz(res.result.attempt.quizId), loadCategories()]);
    return withBands(buildResult(res.result, quiz, categories));
  },

  /**
   * My finished attempts, newest first. With `page`, one page from the backend; without it,
   * every finished attempt (for the accuracy trend chart).
   */
  async history(params: { page?: number; pageSize?: number } = {}): Promise<Paginated<HistoryRow>> {
    const paged = params.page !== undefined;
    const page = Math.max(1, params.page ?? 1);
    const pageSize = params.pageSize ?? 12;
    const attemptsCall = paged
      ? backendRequest<PageMeta & { attempts: BackendAttemptSummary[] }>("GET", `/me/attempts?status=completed&page=${page}&pageSize=${pageSize}`)
      : fetchAllPages<BackendAttemptSummary>("/me/attempts?status=completed", "attempts").then(
          (attempts): PageMeta & { attempts: BackendAttemptSummary[] } => ({ attempts, page: 1, pageSize: attempts.length || 1, total: attempts.length, totalPages: 1 }),
        );
    const [attemptsRes, practice] = await Promise.all([attemptsCall, practiceApi.list({})]);
    // The practice list knows each quiz's skill and course; the attempt summary doesn't
    const quizInfo = new Map(practice.map((p) => [p.quiz.id, p]));

    const rows: HistoryRow[] = [];
    for (const a of attemptsRes.attempts) {
      const info = quizInfo.get(String(a.quizId));
      const isDiagnostic = a.quiz.kind === "diagnostic";
      rows.push({
        attemptId: String(a.attemptId),
        quiz: { id: String(a.quizId), title: a.quiz.title, skill: info?.quiz.skill ?? null },
        courseLevelName: isDiagnostic ? "Placement" : info?.course.levelName ?? "",
        score: shownScore(a),
        autoScore: a.totalScore ?? 0,
        adjusted: isAdjusted(a),
        max: a.maxScore,
        completedAt: a.completedAt ?? a.startedAt,
        kind: isDiagnostic ? "placement" : "practice",
      });
    }
    return { items: rows, page: attemptsRes.page, pageSize: attemptsRes.pageSize, total: attemptsRes.total, totalPages: attemptsRes.totalPages };
  },

  /* ───────── Diagnostic (placement quiz) ───────── */

  async placement(): Promise<Placement> {
    const res = await backendRequest<{ quiz: BackendQuizForLearner; completedAttemptId: number | null }>("GET", "/diagnostic");
    return {
      sections: toSections(res.quiz),
      totalQuestions: res.quiz.questions.length,
      minutes: minutesOf(res.quiz.timeLimitSeconds),
      alreadyDone: res.completedAttemptId !== null,
      quizId: String(res.quiz.quizId),
      completedAttemptId: res.completedAttemptId === null ? undefined : String(res.completedAttemptId),
    };
  },

  /** Starts (or resumes) my diagnostic attempt, when I press "Start the quiz". */
  async startPlacement(quizId: string): Promise<string> {
    const res = await backendRequest<{ attempt: BackendAttempt }>("POST", `/quizzes/${quizId}/attempts`);
    return String(res.attempt.attemptId);
  },
};
