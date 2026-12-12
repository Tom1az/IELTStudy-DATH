"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Archive, ArrowDown, ArrowUp, Eye, Library, Pencil, Plus, Send, Trash2, Undo2, ChevronLeft } from "lucide-react";
import { ApiError, instructorApi } from "@/lib/api";
import { canSubmit, canSubmitLesson, isEditable, isLessonEditable, isLiveLesson } from "@/lib/api/instructor";
import type { BackendCourse, BackendCourseLevel, BackendLesson, BackendQuestion } from "@/lib/api/backend-types";
import { buildSyllabus, toCourse } from "@/lib/api/mappers";
import { useAsync } from "@/lib/hooks";
import { SKILL_META } from "@/lib/format";
import { Alert, ConfirmDialog, ErrorState, Modal, PageLoader, Select, Spinner, Tabs, TextArea, TextInput, useToast } from "@/components/ui";
import { SkillTile } from "@/components/learning/SkillIcon";
import { CourseStatusPill } from "@/components/studio/CourseStatusPill";
import { LessonStatusPill } from "@/components/studio/LessonStatusPill";
import { SkillPicker } from "@/components/studio/SkillPicker";
import { PassageForm, type PassageDraft } from "@/components/studio/PassageForm";
import { QuestionForm, checkQuestion } from "@/components/studio/QuestionForm";
import { QuestionPicker } from "@/components/studio/QuestionPicker";
import type { QuestionInput } from "@/lib/api/instructor";

type Tab = "lessons" | "details";

/** The next free position among lessons of the same kind. */
function nextOrderIndex(lessons: BackendLesson[], kind: BackendLesson["kind"]) {
  let max = -1;
  for (const l of lessons) {
    if (l.kind === kind && l.orderIndex > max) max = l.orderIndex;
  }
  return max + 1;
}

const PASSAGE_TYPE: Record<PassageDraft["type"], string> = { reading_text: "Reading text", listening_audio: "Recording", video: "Video" };
const QUESTION_TYPE: Record<QuestionInput["questionType"], string> = {
  multiple_choice: "Multiple choice", error_identification: "Error identification", true_false_not_given: "True / False / Not Given", gap_fill: "Gap fill", matching: "Matching",
};

/**
 * A new lesson with, optionally, its passages (text, recordings, videos) and quiz questions,
 * all created together. Passages and questions are kept here until "Create lesson"; a question
 * can point at a passage written in the same form (by a temporary negative id).
 */
function AddLessonModal({ course, lessons, onClose, onDone }: { course: BackendCourse; lessons: BackendLesson[]; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const router = useRouter();
  const [f, setF] = useState({ title: "", kind: "core" as BackendLesson["kind"], content: "", skillIds: [] as string[] });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [pending, setPending] = useState("");
  const [passages, setPassages] = useState<(PassageDraft & { key: number })[]>([]);
  const [questions, setQuestions] = useState<QuestionInput[]>([]);
  // Questions already in the bank, reused in this lesson's quiz after the new ones
  const [bankQuestions, setBankQuestions] = useState<BackendQuestion[]>([]);
  const [picking, setPicking] = useState(false);
  const [passageForm, setPassageForm] = useState<number | "new" | null>(null);
  const [questionForm, setQuestionForm] = useState<number | "new" | null>(null);
  const [nextKey, setNextKey] = useState(-1);

  const savePassage = (d: PassageDraft) => {
    if (passageForm === "new") { setPassages([...passages, { ...d, key: nextKey }]); setNextKey(nextKey - 1); }
    else setPassages(passages.map((p) => (p.key === passageForm ? { ...d, key: p.key } : p)));
    setPassageForm(null);
  };
  const removePassage = (key: number) => {
    setPassages(passages.filter((p) => p.key !== key));
    // Questions that pointed at it no longer have a passage
    setQuestions(questions.map((q) => (q.passageId === key ? { ...q, passageId: null } : q)));
  };
  const saveQuestion = async (q: QuestionInput) => {
    const problem = checkQuestion(q);
    if (problem) throw new Error(problem);
    setQuestions(questionForm === "new" ? [...questions, q] : questions.map((x, i) => (i === questionForm ? q : x)));
    setQuestionForm(null);
  };

  const save = async () => {
    setErrs({});
    setPending("Creating the lesson…");
    let lessonId: number | null = null;
    try {
      const lesson = await instructorApi.createLesson(course.courseId, {
        title: f.title,
        content: f.content.trim() || null,
        kind: f.kind,
        orderIndex: nextOrderIndex(lessons, f.kind),
        // Lesson tags say what the lesson teaches; unlike questions, their weights don't need to add up to 1
        skills: f.skillIds.map((id) => ({ skillId: Number(id), weight: 1 })),
      });
      lessonId = lesson.lessonId;
      // Passages in order, uploading each file first; remember their real ids for the questions
      const ids = new Map<number, number>();
      for (const [i, p] of passages.entries()) {
        setPending(p.file ? `Uploading ${p.file.name} (${i + 1} of ${passages.length})…` : `Saving passage ${i + 1} of ${passages.length}…`);
        const mediaPath = p.file ? await instructorApi.uploadMedia(p.file) : null;
        const saved = await instructorApi.createPassage({ lessonId, type: p.type, title: p.title || null, content: p.content || null, mediaPath });
        ids.set(p.key, saved.passageId);
      }
      if (questions.length > 0 || bankQuestions.length > 0) {
        const questionIds: number[] = [];
        for (const [i, q] of questions.entries()) {
          setPending(`Saving question ${i + 1} of ${questions.length}…`);
          const passageId = q.passageId === null ? null : ids.get(q.passageId) ?? null;
          questionIds.push((await instructorApi.createQuestion({ ...q, passageId })).questionId);
        }
        questionIds.push(...bankQuestions.map((q) => q.questionId));
        await instructorApi.createLessonQuiz(lessonId, `${f.title.trim()} check`, questionIds);
      }
      toast(course.status === "approved" ? "Draft lesson created. Submit it for review when it's ready." : "Lesson created.");
      onDone();
    } catch (e) {
      if (lessonId === null) {
        if (e instanceof ApiError && e.fields) setErrs(e.fields);
        else toast((e as Error).message, "error");
      } else {
        // The lesson exists: finish what is missing in the lesson editor rather than make it twice
        toast(`The lesson was created, but this step failed: ${(e as Error).message} Finish it in the lesson editor.`, "error");
        router.push(`/instructor/lessons/${lessonId}`);
      }
    } finally {
      setPending("");
    }
  };

  const passageOptions = passages.map((p, i) => ({ passageId: p.key, title: p.title || `${PASSAGE_TYPE[p.type]} ${i + 1}` }));
  return (
    <>
      <Modal open onClose={onClose} title="Add a lesson" wide footer={<>
        {pending && <span className="mr-auto self-center text-sm text-ink-muted" aria-live="polite">{pending}</span>}
        <button className="btn-ghost" onClick={onClose} disabled={!!pending}>Cancel</button>
        <button className="btn-primary" onClick={save} disabled={!!pending}>{pending && <Spinner className="h-4 w-4" />}Create lesson</button>
      </>}>
        {course.status === "approved" && <Alert tone="info" className="mb-4">This course is live, so the new lesson starts as a draft. Submit it when it&apos;s ready: learners see it once an admin approves it.</Alert>}
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput label="Title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} error={errs.title} placeholder="e.g. Diagram labelling" />
          <Select label="Kind" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as BackendLesson["kind"] })}>
            <option value="core">Core: part of the course sequence</option>
            <option value="remedial">Remedial: only reached through recommendations</option>
          </Select>
          <div className="sm:col-span-2"><TextArea label="Lesson text (Markdown)" value={f.content} onChange={(e) => setF({ ...f, content: e.target.value })} error={errs.content} /></div>
          <div className="sm:col-span-2"><SkillPicker value={f.skillIds} onChange={(v) => setF({ ...f, skillIds: v })} error={errs.skills} /></div>
        </div>

        <section className="mt-6" aria-labelledby="new-passages-h">
          <div className="flex items-center justify-between gap-2">
            <h3 id="new-passages-h" className="text-base font-extrabold">Passages and media <span className="text-sm font-normal text-ink-muted">(optional)</span></h3>
            <button type="button" className="btn-outline btn-sm" onClick={() => setPassageForm("new")} disabled={!!pending}><Plus className="h-3.5 w-3.5" /> Add passage</button>
          </div>
          {passages.length === 0 ? <p className="mt-2 text-sm text-ink-muted">A reading text, a recording or a video. You can also add them later.</p> : (
            <ul className="mt-2 divide-y divide-line rounded-xl border border-line">
              {passages.map((p, i) => (
                <li key={p.key} className="flex items-center gap-3 px-4 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{passageOptions[i].title}</p>
                    <p className="truncate text-xs text-ink-muted">{PASSAGE_TYPE[p.type]}{p.file ? ` · ${p.file.name}` : ""}</p>
                  </div>
                  <button type="button" className="btn-ghost btn-sm" onClick={() => setPassageForm(p.key)} disabled={!!pending}><Pencil className="h-3.5 w-3.5" /> Edit</button>
                  <button type="button" className="rounded p-1.5 text-ink-muted hover:text-danger" onClick={() => removePassage(p.key)} disabled={!!pending} aria-label={`Remove ${passageOptions[i].title}`}><Trash2 className="h-4 w-4" /></button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="mt-6" aria-labelledby="new-questions-h">
          <div className="flex items-center justify-between gap-2">
            <h3 id="new-questions-h" className="text-base font-extrabold">Quiz questions <span className="text-sm font-normal text-ink-muted">(optional)</span></h3>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn-outline btn-sm" onClick={() => setPicking(true)} disabled={!!pending}><Library className="h-3.5 w-3.5" /> From the bank</button>
              <button type="button" className="btn-outline btn-sm" onClick={() => setQuestionForm("new")} disabled={!!pending}><Plus className="h-3.5 w-3.5" /> Add question</button>
            </div>
          </div>
          {questions.length === 0 && bankQuestions.length === 0 ? <p className="mt-2 text-sm text-ink-muted">Write new questions or reuse ones from your question bank: together they become the lesson&apos;s quiz. You can also add them later.</p> : (
            <ol className="mt-2 divide-y divide-line rounded-xl border border-line">
              {questions.map((q, i) => (
                <li key={i} className="flex items-center gap-3 px-4 py-2.5">
                  <span className="w-5 text-sm font-bold">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm">{q.questionText}</p>
                    <p className="truncate text-xs text-ink-muted">{QUESTION_TYPE[q.questionType]}{q.passageId !== null ? ` · ${passageOptions.find((p) => p.passageId === q.passageId)?.title ?? ""}` : ""}</p>
                  </div>
                  <button type="button" className="btn-ghost btn-sm" onClick={() => setQuestionForm(i)} disabled={!!pending}><Pencil className="h-3.5 w-3.5" /> Edit</button>
                  <button type="button" className="rounded p-1.5 text-ink-muted hover:text-danger" onClick={() => setQuestions(questions.filter((_, j) => j !== i))} disabled={!!pending} aria-label={`Remove question ${i + 1}`}><Trash2 className="h-4 w-4" /></button>
                </li>
              ))}
              {bankQuestions.map((q, i) => (
                <li key={`bank-${q.questionId}`} className="flex items-center gap-3 px-4 py-2.5">
                  <span className="w-5 text-sm font-bold">{questions.length + i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm">{q.questionText}</p>
                    <p className="truncate text-xs text-ink-muted">From the bank · {QUESTION_TYPE[q.questionType]}</p>
                  </div>
                  <button type="button" className="rounded p-1.5 text-ink-muted hover:text-danger" onClick={() => setBankQuestions(bankQuestions.filter((x) => x.questionId !== q.questionId))} disabled={!!pending} aria-label={`Remove question ${questions.length + i + 1}`}><Trash2 className="h-4 w-4" /></button>
                </li>
              ))}
            </ol>
          )}
        </section>
      </Modal>
      {passageForm !== null && (
        <PassageForm draft={passageForm === "new" ? null : passages.find((p) => p.key === passageForm) ?? null} onClose={() => setPassageForm(null)} onDraft={savePassage} />
      )}
      {picking && (
        <QuestionPicker exclude={bankQuestions.map((q) => q.questionId)} onClose={() => setPicking(false)}
          onPick={(picked) => { setBankQuestions([...bankQuestions, ...picked]); setPicking(false); }} />
      )}
      {questionForm !== null && (
        <QuestionForm question={questionForm === "new" ? null : questions[questionForm]} passages={passageOptions} saveLabel="Done" onClose={() => setQuestionForm(null)} onSave={saveQuestion} />
      )}
    </>
  );
}

function DetailsForm({ course, onSaved }: { course: BackendCourse; onSaved: () => void }) {
  const toast = useToast();
  const [f, setF] = useState({ title: course.title, description: course.description ?? "", targetLevel: course.targetLevel });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const editable = isEditable(course);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setPending(true);
    setErrs({});
    try {
      await instructorApi.updateCourse(course.courseId, { title: f.title, description: f.description.trim() || null, targetLevel: f.targetLevel });
      toast("Course details saved.");
      onSaved();
    } catch (x) {
      if (x instanceof ApiError && x.fields) setErrs(x.fields);
      else toast((x as Error).message, "error");
    } finally {
      setPending(false);
    }
  };

  return (
    <form className="card grid gap-5 p-6" onSubmit={save} noValidate>
      <TextInput label="Title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} error={errs.title} disabled={!editable} />
      <Select label="Target level" value={f.targetLevel} onChange={(e) => setF({ ...f, targetLevel: e.target.value as BackendCourseLevel })} disabled={!editable}>
        <option value="beginner">Beginner</option>
        <option value="intermediate">Intermediate</option>
        <option value="advanced">Advanced</option>
      </Select>
      <TextArea label="Description" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} error={errs.description} disabled={!editable} />
      {editable && <div className="flex justify-end"><button className="btn-primary" disabled={pending}>{pending && <Spinner className="h-4 w-4" />}Save details</button></div>}
    </form>
  );
}

function LessonRow({ lesson, label, canMoveUp, canMoveDown, onMove, onDelete, onSubmit, onEditLive, editable, lessonEditable, live, submittable, canDelete, busy }: {
  lesson: BackendLesson; label: string; canMoveUp: boolean; canMoveDown: boolean; onMove: (dir: -1 | 1) => void; onDelete: () => void;
  onSubmit: () => void; onEditLive: () => void; editable: boolean; lessonEditable: boolean; live: boolean; submittable: boolean; canDelete: boolean; busy: boolean;
}) {
  return (
    <li className="flex flex-col gap-2 px-4 py-3 md:flex-row md:items-center">
      <span className="w-6 text-sm font-semibold text-ink-muted">{label}</span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">{lesson.title} <LessonStatusPill status={lesson.status} /></p>
        <p className="text-xs text-ink-muted">{lesson.skills.map((s) => s.name).join(", ")}</p>
      </div>
      <div className="flex flex-wrap items-center gap-1">
        {editable && (
          <>
            <button className="rounded-lg p-2 hover:bg-line/50 disabled:opacity-30" disabled={!canMoveUp || busy} onClick={() => onMove(-1)} aria-label="Move up"><ArrowUp className="h-4 w-4" /></button>
            <button className="rounded-lg p-2 hover:bg-line/50 disabled:opacity-30" disabled={!canMoveDown || busy} onClick={() => onMove(1)} aria-label="Move down"><ArrowDown className="h-4 w-4" /></button>
          </>
        )}
        {live ? (
          <>
            <Link href={`/instructor/lessons/${lesson.lessonId}`} className="btn-ghost btn-sm"><Eye className="h-3.5 w-3.5" /> Open</Link>
            <button type="button" className="btn-outline btn-sm" disabled={busy} onClick={onEditLive}><Pencil className="h-3.5 w-3.5" /> Edit</button>
          </>
        ) : (
          <Link href={`/instructor/lessons/${lesson.lessonId}`} className="btn-outline btn-sm"><Pencil className="h-3.5 w-3.5" /> {lessonEditable ? "Edit" : "Open"}</Link>
        )}
        {submittable && <button type="button" className="btn-primary btn-sm" disabled={busy} onClick={onSubmit}><Send className="h-3.5 w-3.5" /> Submit for review</button>}
        {canDelete && <button className="rounded-lg p-2 text-ink-muted hover:bg-line/50 hover:text-danger" onClick={onDelete} aria-label="Delete lesson"><Trash2 className="h-4 w-4" /></button>}
      </div>
    </li>
  );
}

/** Real backend: course details, the review flow, and the course's core and remedial lessons. */
export function CourseEditor({ courseId }: { courseId: string }) {
  const router = useRouter();
  const toast = useToast();
  const { data, error, loading, reload } = useAsync(() => instructorApi.getCourse(courseId), [courseId]);
  const [tab, setTab] = useState<Tab>("lessons");
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<BackendLesson | null>(null);
  // A live lesson the instructor wants to change: it is unpublished first
  const [unpublishing, setUnpublishing] = useState<BackendLesson | null>(null);
  const [confirm, setConfirm] = useState<"archive" | "delete" | null>(null);
  const [busy, setBusy] = useState("");

  if (loading && !data) return <PageLoader />;
  if (error || !data) return <ErrorState error={error} onRetry={reload} />;
  const { course, lessons, categories } = data;
  const editable = isEditable(course);
  // New lessons in a live course are reviewed by an admin one by one
  const canAddLessons = editable;
  const sections = buildSyllabus(lessons, categories);
  const remedial = lessons.filter((l) => l.kind === "remedial");

  const act = async (key: string, fn: () => Promise<unknown>, msg: string) => {
    setBusy(key);
    try {
      await fn();
      toast(msg);
      await reload(true);
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="mx-auto max-w-6xl">
      <Link href="/instructor/courses" className="inline-flex items-center gap-1 text-sm font-semibold text-ink-muted hover:text-ink"><ChevronLeft className="h-4 w-4" aria-hidden /> Courses</Link>
      <div className="mt-3 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="flex items-center gap-2"><CourseStatusPill status={toCourse(course).status} /><span className="text-sm capitalize text-ink-muted">{course.targetLevel}</span></div>
          <h1 className="mt-2 text-[34px] font-extrabold leading-tight">{course.title}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/courses/${course.courseId}`} className="btn-outline"><Eye className="h-4 w-4" /> View as learner</Link>
          {canSubmit(course) && (
            <button className="btn-primary" disabled={!!busy} onClick={() => act("submit", () => instructorApi.changeStatus(course.courseId, "submit"), "Submitted for review. An admin will check it.")}>
              <Send className="h-4 w-4" /> Submit for review
            </button>
          )}
          {(course.status === "pending_review" || course.status === "approved") && (
            <button className="btn-outline" disabled={!!busy} onClick={() => act("withdraw", () => instructorApi.changeStatus(course.courseId, "withdraw"), course.status === "approved" ? "Course is a draft again and has left the catalog." : "Course is a draft again. You can edit it now.")}>
              <Undo2 className="h-4 w-4" /> {course.status === "approved" ? "Withdraw to draft" : "Withdraw to edit"}
            </button>
          )}
          {course.status !== "archived" && <button className="btn-ghost" disabled={!!busy} onClick={() => setConfirm("archive")}><Archive className="h-4 w-4" /> Archive</button>}
          {course.status === "draft" && <button className="btn-ghost text-danger" disabled={!!busy} onClick={() => setConfirm("delete")}><Trash2 className="h-4 w-4" /> Delete</button>}
        </div>
      </div>

      {course.status === "rejected" && course.reviewFeedback && <Alert tone="error" className="mt-4"><strong>Changes requested:</strong> {course.reviewFeedback}</Alert>}
      {course.status === "approved" && course.reviewFeedback && <Alert tone="success" className="mt-4"><strong>Reviewer note:</strong> {course.reviewFeedback}</Alert>}
      {course.status === "pending_review" && (
        <Alert tone="info" className="mt-4">This course is waiting for review, so its content is locked. Withdraw it to draft to make changes, then submit it again.</Alert>
      )}
      {course.status === "approved" && (
        <Alert tone="info" className="mt-4">
          This course is live. Changes to its details reach learners as soon as you save, and admins are told. Lessons go through review: a new lesson starts as a draft, and editing a live lesson takes it down until an admin approves your changes. Submit each one when it&apos;s ready. Quizzes learners have taken can change too: their past results keep the questions they answered.
        </Alert>
      )}

      <Tabs className="mt-6" value={tab} onChange={setTab} tabs={[{ id: "lessons", label: `Lessons (${lessons.length})` }, { id: "details", label: "Details" }]} />
      <div className="pt-6">
        {tab === "lessons" && (
          <div className="space-y-6">
            {canAddLessons && <div className="flex justify-end"><button className="btn-primary" onClick={() => setAdding(true)}><Plus className="h-4 w-4" /> Add lesson</button></div>}
            {sections.length === 0 && <p className="card p-5 text-sm text-ink-muted">No core lessons yet. A course needs at least one core lesson before it can be submitted.</p>}
            {sections.map((section) => (
              <section key={section.skill} className="overflow-hidden rounded-2xl border border-line bg-white">
                <div className="flex items-center gap-3 border-b border-line px-4 py-3">
                  <SkillTile skill={section.skill} size={32} />
                  <h2 className="flex-1 text-lg font-extrabold">{SKILL_META[section.skill].label} <span className="text-sm font-normal text-ink-muted">· {section.entries.length} lessons</span></h2>
                </div>
                <ul className="divide-y divide-line">
                  {section.entries.map((entry, i) => (
                    <LessonRow key={entry.lesson.lessonId} lesson={entry.lesson} label={String(entry.order)} editable={editable} lessonEditable={isLessonEditable(course, entry.lesson)} canDelete={isLessonEditable(course, entry.lesson)} live={isLiveLesson(course, entry.lesson)} submittable={canSubmitLesson(course, entry.lesson)}
                      onSubmit={() => act(`submit-${entry.lesson.lessonId}`, () => instructorApi.submitLesson(entry.lesson.lessonId), "Sent to an admin for review.")} onEditLive={() => setUnpublishing(entry.lesson)} busy={!!busy}
                      canMoveUp={i > 0} canMoveDown={i < section.entries.length - 1}
                      // Moving swaps the position with the neighbour in the same skill section
                      onMove={(dir) => act("move", () => instructorApi.swapOrder(entry.lesson, section.entries[i + dir].lesson), "Order updated.")}
                      onDelete={() => setDeleting(entry.lesson)} />
                  ))}
                </ul>
              </section>
            ))}
            <section className="overflow-hidden rounded-2xl border border-line bg-white">
              <div className="border-b border-line px-4 py-3">
                <h2 className="text-lg font-extrabold">Remedial lessons <span className="text-sm font-normal text-ink-muted">· recommended to learners whose mastery of the tagged skills is below 0.65</span></h2>
              </div>
              {remedial.length === 0 ? <p className="px-4 py-5 text-sm text-ink-muted">No remedial lessons yet.</p> : (
                <ul className="divide-y divide-line">
                  {remedial.map((l) => <LessonRow key={l.lessonId} lesson={l} label="R" editable={editable} lessonEditable={isLessonEditable(course, l)} canDelete={isLessonEditable(course, l)} live={isLiveLesson(course, l)} submittable={canSubmitLesson(course, l)}
                      onSubmit={() => act(`submit-${l.lessonId}`, () => instructorApi.submitLesson(l.lessonId), "Sent to an admin for review.")} onEditLive={() => setUnpublishing(l)} busy={!!busy} canMoveUp={false} canMoveDown={false} onMove={() => {}} onDelete={() => setDeleting(l)} />)}
                </ul>
              )}
            </section>
          </div>
        )}
        {tab === "details" && <DetailsForm key={course.updatedAt} course={course} onSaved={() => reload(true)} />}
      </div>

      {adding && <AddLessonModal course={course} lessons={lessons} onClose={() => setAdding(false)} onDone={() => { setAdding(false); reload(true); }} />}
      <ConfirmDialog open={!!unpublishing} onClose={() => setUnpublishing(null)} title="Edit this live lesson?" confirmLabel="Unpublish and edit"
        onConfirm={async () => {
          const l = unpublishing!;
          setUnpublishing(null);
          setBusy(`unpublish-${l.lessonId}`);
          try {
            await instructorApi.unpublishLesson(l.lessonId);
            router.push(`/instructor/lessons/${l.lessonId}`);
          } catch (e) {
            toast((e as Error).message, "error");
            setBusy("");
          }
        }}
        body={<>“{unpublishing?.title}” is taken down while you change it: learners can&apos;t open it until you submit it and an admin approves the changes. Their progress is kept.</>} />
      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} danger title="Delete this lesson?" confirmLabel="Delete lesson"
        onConfirm={() => { const l = deleting!; setDeleting(null); act("delete-lesson", () => instructorApi.deleteLesson(l.lessonId), "Lesson deleted."); }}
        body={<>“{deleting?.title}”, its passages and its quizzes will be removed. This is blocked once learners have attempted its quizzes.</>} />
      <ConfirmDialog open={confirm === "archive"} onClose={() => setConfirm(null)} danger title="Archive this course?" confirmLabel="Archive"
        onConfirm={() => { setConfirm(null); act("archive", () => instructorApi.changeStatus(course.courseId, "archive"), "Course archived."); }}
        body={<>The course leaves the catalog for good. Learner history is kept.</>} />
      <ConfirmDialog open={confirm === "delete"} onClose={() => setConfirm(null)} danger title="Delete this course?" confirmLabel="Delete course"
        onConfirm={async () => {
          setConfirm(null);
          try {
            await instructorApi.deleteCourse(course.courseId);
            toast("Course deleted.");
            router.push("/instructor/courses");
          } catch (e) {
            toast((e as Error).message, "error");
          }
        }}
        body={<>Only a draft that no learner has enrolled in can be deleted.</>} />
    </div>
  );
}
