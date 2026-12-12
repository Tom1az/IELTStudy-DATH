"use client";

import { Check, FileText, Headphones, Timer, Video } from "lucide-react";
import { instructorApi } from "@/lib/api";
import type { BackendChoiceOption, BackendPassage, BackendQuestion, BackendQuiz } from "@/lib/api/backend-types";
import { useAsync } from "@/lib/hooks";
import { cx } from "@/lib/format";
import { ErrorState, Spinner } from "@/components/ui";
import { AudioPlayer } from "@/components/media/AudioPlayer";
import { TextWithMedia, mediaIn } from "@/components/media/TextWithMedia";

const TYPE_LABEL: Record<BackendQuestion["questionType"], string> = {
  multiple_choice: "Multiple choice",
  error_identification: "Error identification",
  true_false_not_given: "True / False / Not given",
  gap_fill: "Gap fill",
  matching: "Matching",
};

const PASSAGE_ICON = { reading_text: FileText, listening_audio: Headphones, video: Video };
const PASSAGE_LABEL = { reading_text: "Reading text", listening_audio: "Recording", video: "Video" };

/** A passage as the learner gets it: the text, or the player with its transcript. */
function PassageView({ passage, skip }: { passage: BackendPassage; skip: string[] }) {
  const Icon = PASSAGE_ICON[passage.type];
  return (
    <section className="rounded-xl border border-line bg-white p-4">
      <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-eyebrow text-ink-muted"><Icon className="h-3.5 w-3.5" aria-hidden /> {PASSAGE_LABEL[passage.type]}</p>
      {passage.title && <h4 className="mt-1 font-extrabold">{passage.title}</h4>}
      {passage.type === "listening_audio" && (passage.mediaUrl ? <div className="mt-3"><AudioPlayer src={passage.mediaUrl} title={passage.title} tone="light" /></div> : <p className="mt-2 text-sm text-danger">No playable file: the recording wasn&apos;t uploaded or can&apos;t be opened.</p>)}
      {passage.type === "video" && (passage.mediaUrl ? <video controls preload="metadata" playsInline src={passage.mediaUrl} className="mt-3 aspect-video w-full rounded-lg bg-ink" /> : <p className="mt-2 text-sm text-danger">No playable file: the video wasn&apos;t uploaded or can&apos;t be opened.</p>)}
      {passage.content && (passage.type === "reading_text"
        ? <div className="mt-3 max-h-[420px] overflow-y-auto pr-2"><TextWithMedia text={passage.content} skip={skip} className="text-[15px] leading-relaxed text-ink" /></div>
        : <details className="mt-3 text-sm"><summary className="cursor-pointer font-semibold text-brand">Transcript</summary><p className="mt-2 whitespace-pre-line leading-relaxed text-ink">{passage.content}</p></details>)}
    </section>
  );
}

const asOptions = (o: BackendQuestion["options"]): BackendChoiceOption[] => (Array.isArray(o) ? o : []);

/** The answer the way a reviewer needs to check it. */
function AnswerView({ q }: { q: BackendQuestion }) {
  const key = q.answerKey;
  if (q.questionType === "multiple_choice" || q.questionType === "error_identification") {
    return (
      <ul className="mt-2 space-y-1">
        {asOptions(q.options).map((o) => {
          const correct = o.id === key;
          return (
            <li key={o.id} className={cx("flex items-start gap-2 rounded-lg px-2.5 py-1.5 text-sm", correct ? "bg-success-tint font-semibold text-brand-ink" : "text-ink")}>
              <span className="w-5 shrink-0 font-bold">{o.id}.</span><span className="flex-1">{o.text}</span>{correct && <Check className="h-4 w-4 shrink-0" aria-label="Correct answer" />}
            </li>
          );
        })}
      </ul>
    );
  }
  if (q.questionType === "true_false_not_given") {
    const label = key === "true" ? "True" : key === "false" ? "False" : "Not given";
    return <p className="mt-2 text-sm">Answer: <strong className="text-brand-ink">{label}</strong></p>;
  }
  if (q.questionType === "gap_fill") {
    const accepted = Array.isArray(key) ? key : [String(key)];
    return <p className="mt-2 text-sm">Accepted answers: {accepted.map((a, i) => <span key={a}>{i > 0 && " · "}<strong className="text-brand-ink">{a}</strong></span>)}</p>;
  }
  // Matching: each item and the choice it goes with
  const opts = q.options && !Array.isArray(q.options) ? q.options : { items: [], choices: [] };
  const map = typeof key === "object" && !Array.isArray(key) ? key : {};
  const choiceText = new Map(opts.choices.map((c) => [c.id, c.text]));
  return (
    <table className="mt-2 w-full text-sm">
      <tbody>
        {opts.items.map((item) => (
          <tr key={item.id} className="border-t border-line first:border-0">
            <td className="py-1.5 pr-3">{item.text}</td>
            <td className="py-1.5 font-semibold text-brand-ink">→ {map[item.id]}{choiceText.get(map[item.id]) ? `. ${choiceText.get(map[item.id])}` : ""}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function QuizView({ quiz }: { quiz: BackendQuiz }) {
  const passageTitle = new Map(quiz.passages.map((p) => [p.passageId, p.title ?? PASSAGE_LABEL[p.type]]));
  return (
    <section className="rounded-xl border border-line bg-white">
      <div className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3">
        <h4 className="flex-1 font-extrabold">{quiz.title}</h4>
        <span className="flex items-center gap-1 text-xs text-ink-muted"><Timer className="h-3.5 w-3.5" aria-hidden /> {quiz.timeLimitSeconds ? `${Math.round(quiz.timeLimitSeconds / 60)} min` : "Untimed"}</span>
        <span className="text-xs text-ink-muted">{quiz.questions.length} questions</span>
      </div>
      {quiz.passages.length > 0 && <div className="space-y-3 border-b border-line bg-ivory/50 p-4">{quiz.passages.map((p) => <PassageView key={p.passageId} passage={p} skip={[]} />)}</div>}
      <ol className="divide-y divide-line">
        {quiz.questions.map((q, i) => (
          <li key={q.questionId} className="px-4 py-3.5">
            <div className="flex gap-3">
              <span className="w-6 shrink-0 pt-0.5 text-sm font-bold">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="whitespace-pre-line text-[15px] text-ink">{q.questionText}</p>
                <p className="mt-1.5 flex flex-wrap gap-1.5 text-[11px] text-ink-muted">
                  <span className="rounded bg-line/50 px-1.5 py-0.5 font-semibold">{TYPE_LABEL[q.questionType]}</span>
                  <span className="rounded bg-line/50 px-1.5 py-0.5">Difficulty {q.difficulty}</span>
                  {q.passageId !== null && passageTitle.has(q.passageId) && <span className="rounded bg-line/50 px-1.5 py-0.5">Uses: {passageTitle.get(q.passageId)}</span>}
                  {q.skills.map((s) => <span key={s.skillId} className="rounded bg-success-tint px-1.5 py-0.5 text-brand-ink">{s.name} · {s.weight}</span>)}
                </p>
                <AnswerView q={q} />
                {q.explanation ? <p className="mt-2 rounded-lg bg-ivory px-3 py-2 text-sm text-ink-muted"><strong className="text-ink">Explanation:</strong> {q.explanation}</p> : <p className="mt-2 text-xs italic text-ink-soft">No explanation.</p>}
              </div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/**
 * Everything in one lesson, read-only, for an admin reviewing it: the text, each recording and
 * video (playable), and every quiz question with its answer and explanation.
 */
export function LessonReview({ lessonId }: { lessonId: number }) {
  const { data, error, loading, reload } = useAsync(() => instructorApi.getLesson(String(lessonId)), [lessonId]);
  if (loading && !data) return <div className="flex justify-center py-8"><Spinner className="h-5 w-5" /></div>;
  if (error || !data) return <ErrorState error={error} onRetry={reload} />;
  const { lesson, quizzes } = data;
  const shown = mediaIn(lesson.content ?? "").map((m) => m.key);

  return (
    <div className="space-y-5">
      <section>
        <h4 className="mb-2 text-sm font-bold uppercase tracking-eyebrow text-ink-muted">Lesson text</h4>
        {lesson.content ? <div className="rounded-xl border border-line bg-white p-4"><TextWithMedia text={lesson.content} className="text-[15px] leading-relaxed text-ink" /></div> : <p className="text-sm italic text-ink-soft">No lesson text.</p>}
      </section>
      <section>
        <h4 className="mb-2 text-sm font-bold uppercase tracking-eyebrow text-ink-muted">Passages, recordings and videos ({lesson.passages.length})</h4>
        {lesson.passages.length === 0 ? <p className="text-sm italic text-ink-soft">None.</p> : <div className="space-y-3">{lesson.passages.map((p) => <PassageView key={p.passageId} passage={p} skip={shown} />)}</div>}
      </section>
      <section>
        <h4 className="mb-2 text-sm font-bold uppercase tracking-eyebrow text-ink-muted">Quizzes ({quizzes.length})</h4>
        {quizzes.length === 0 ? <p className="text-sm italic text-ink-soft">No quiz.</p> : <div className="space-y-4">{quizzes.map((q) => <QuizView key={q.quizId} quiz={q} />)}</div>}
      </section>
    </div>
  );
}
