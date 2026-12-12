"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { catalogApi, instructorApi } from "@/lib/api";
import type { BackendQuestion, BackendQuestionType } from "@/lib/api/backend-types";
import { SKILL_CATEGORIES } from "@/lib/types";
import { useAsync, useDebounced } from "@/lib/hooks";
import { SKILL_META, cx } from "@/lib/format";
import { EmptyState, ErrorState, Modal, PageLoader, Select } from "@/components/ui";

export const QUESTION_TYPE_LABEL: Record<BackendQuestionType, string> = {
  multiple_choice: "Multiple choice",
  error_identification: "Error identification",
  true_false_not_given: "T/F/NG",
  gap_fill: "Gap fill",
  matching: "Matching",
};

/**
 * Pick questions from the question bank (my questions; every question for admins) to add to a
 * quiz. Questions the quiz already has are left out.
 */
export function QuestionPicker({ exclude = [], onClose, onPick, pending }: {
  exclude?: number[]; onClose: () => void; onPick: (questions: BackendQuestion[]) => void; pending?: boolean;
}) {
  const [q, setQ] = useState("");
  const [skillId, setSkillId] = useState("");
  const [type, setType] = useState<BackendQuestionType | "">("");
  const [picked, setPicked] = useState<Map<number, BackendQuestion>>(new Map());
  const dq = useDebounced(q).trim().toLowerCase();
  const skills = useAsync(() => catalogApi.skills(), []).data ?? [];
  const { data, error, loading, reload } = useAsync(() => instructorApi.listQuestions({ skillId: skillId || undefined, type: type || undefined }), [skillId, type]);
  const rows = (data ?? []).filter((x) => !exclude.includes(x.questionId) && (!dq || x.questionText.toLowerCase().includes(dq)));

  const toggle = (x: BackendQuestion) => {
    const next = new Map(picked);
    if (next.has(x.questionId)) next.delete(x.questionId);
    else next.set(x.questionId, x);
    setPicked(next);
  };

  return (
    <Modal open onClose={onClose} title="Add from the question bank" wide footer={<>
      <span className="mr-auto self-center text-sm text-ink-muted" aria-live="polite">{picked.size} selected</span>
      <button className="btn-ghost" onClick={onClose}>Cancel</button>
      <button className="btn-primary" disabled={picked.size === 0 || pending} onClick={() => onPick([...picked.values()])}>Add {picked.size || ""} {picked.size === 1 ? "question" : "questions"}</button>
    </>}>
      <div className="mb-3 grid gap-2 sm:grid-cols-[1fr_170px_200px]">
        <label className="relative"><span className="sr-only">Search questions</span><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" /><input className="input pl-9" placeholder="Search question text" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <Select value={type} onChange={(e) => setType(e.target.value as BackendQuestionType | "")} aria-label="Question type">
          <option value="">All types</option>
          {(Object.keys(QUESTION_TYPE_LABEL) as BackendQuestionType[]).map((t) => <option key={t} value={t}>{QUESTION_TYPE_LABEL[t]}</option>)}
        </Select>
        <Select value={skillId} onChange={(e) => setSkillId(e.target.value)} aria-label="Micro-skill">
          <option value="">All micro-skills</option>
          {SKILL_CATEGORIES.map((c) => <optgroup key={c} label={SKILL_META[c].label}>{skills.filter((s) => s.category === c).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</optgroup>)}
        </Select>
      </div>
      {error ? <ErrorState error={error} onRetry={reload} /> : loading && !data ? <PageLoader /> : rows.length === 0 ? <EmptyState title="No questions match">Write questions in the question bank, or change the filters.</EmptyState> : (
        <ul className="divide-y divide-line rounded-xl border border-line">
          {rows.map((x) => {
            const on = picked.has(x.questionId);
            return (
              <li key={x.questionId}>
                <label className={cx("flex cursor-pointer items-start gap-3 px-4 py-3", on && "bg-brand-tint")}>
                  <input type="checkbox" className="mt-1 h-4 w-4 accent-brand" checked={on} onChange={() => toggle(x)} />
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 block text-sm">{x.questionText}</span>
                    <span className="mt-1 flex flex-wrap gap-1.5 text-[11px] text-ink-muted">
                      <span className="rounded bg-line/50 px-1.5 py-0.5 font-semibold">{QUESTION_TYPE_LABEL[x.questionType]}</span>
                      <span className="rounded bg-line/50 px-1.5 py-0.5">Difficulty {x.difficulty}</span>
                      {x.passageId !== null && <span className="rounded bg-line/50 px-1.5 py-0.5">Uses a passage</span>}
                      {x.skills.map((s) => <span key={s.skillId} className="rounded bg-success-tint px-1.5 py-0.5 text-brand-ink">{s.name} · {s.weight}</span>)}
                    </span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      )}
    </Modal>
  );
}
