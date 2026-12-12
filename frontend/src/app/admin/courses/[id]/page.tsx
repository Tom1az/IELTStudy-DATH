"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { CheckCircle2, ChevronDown, Eye, XCircle } from "lucide-react";
import { adminApi, instructorApi } from "@/lib/api";
import type { BackendLesson } from "@/lib/api/backend-types";
import { toCourse } from "@/lib/api/mappers";
import { useAsync } from "@/lib/hooks";
import { cx, timeAgo } from "@/lib/format";
import { Alert, ErrorState, PageLoader, StatusPill, useToast } from "@/components/ui";
import { BackButton } from "@/components/layout/BackButton";
import { CourseStatusPill } from "@/components/studio/CourseStatusPill";
import { LessonStatusPill } from "@/components/studio/LessonStatusPill";
import { LessonReview } from "@/components/review/LessonReview";
import { ReviewDialog } from "@/components/review/ReviewDialog";

type Decision = { kind: "course" | "lesson"; id: number; title: string; decision: "approve" | "reject" };

/** One lesson, collapsed to its outline; opening it loads everything inside for review. */
function LessonCard({ lesson, label, open, onToggle, canReview, onDecide }: {
  lesson: BackendLesson; label: string; open: boolean; onToggle: () => void; canReview: boolean; onDecide: (d: "approve" | "reject") => void;
}) {
  return (
    <li id={`lesson-${lesson.lessonId}`} className={cx("overflow-hidden rounded-2xl border bg-white", lesson.status === "pending_review" ? "border-skill-r-ink/40" : "border-line")}>
      <div className="flex flex-col gap-3 px-4 py-3 md:flex-row md:items-center">
        <button type="button" onClick={onToggle} aria-expanded={open} className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <span className="w-7 text-sm font-bold text-ink-muted">{label}</span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-2 font-semibold">{lesson.title}<LessonStatusPill status={lesson.status} /></span>
            <span className="block text-xs text-ink-muted">{lesson.kind === "core" ? "Core" : "Remedial"} · {lesson.skills.map((s) => s.name).join(", ") || "no skill tags"}{lesson.submittedAt ? ` · submitted ${timeAgo(lesson.submittedAt)}` : ""}</span>
          </span>
          <ChevronDown className={cx("h-4 w-4 shrink-0 text-ink-muted transition-transform", open && "rotate-180")} aria-hidden />
        </button>
        {canReview && (
          <div className="flex gap-2">
            <button className="btn-ghost btn-sm text-danger" onClick={() => onDecide("reject")}><XCircle className="h-3.5 w-3.5" /> Request changes</button>
            <button className="btn-primary btn-sm" onClick={() => onDecide("approve")}><CheckCircle2 className="h-3.5 w-3.5" /> Approve lesson</button>
          </div>
        )}
      </div>
      {open && <div className="border-t border-line bg-ivory/50 p-4 md:p-5"><LessonReview lessonId={lesson.lessonId} /></div>}
    </li>
  );
}

function CourseReview() {
  const { id } = useParams<{ id: string }>();
  const focus = Number(useSearchParams().get("lesson")) || null;
  const toast = useToast();
  const { data, error, loading, reload } = useAsync(() => instructorApi.getCourse(id), [id]);
  const [openIds, setOpenIds] = useState<Set<number>>(() => new Set(focus ? [focus] : []));
  const [decision, setDecision] = useState<Decision | null>(null);

  // Opened from the review queue for one lesson: bring it into view
  useEffect(() => {
    if (focus && data) document.getElementById(`lesson-${focus}`)?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [focus, data]);

  if (loading && !data) return <PageLoader />;
  if (error || !data) return <ErrorState error={error} onRetry={reload} />;
  const { course, lessons } = data;
  const core = lessons.filter((l) => l.kind === "core");
  const remedial = lessons.filter((l) => l.kind === "remedial");
  const waitingLessons = lessons.filter((l) => l.status === "pending_review");
  const live = course.status === "approved";

  const toggle = (lessonId: number) => setOpenIds((s) => { const n = new Set(s); if (n.has(lessonId)) n.delete(lessonId); else n.add(lessonId); return n; });
  const allOpen = lessons.length > 0 && lessons.every((l) => openIds.has(l.lessonId));

  const decide = async (feedback: string) => {
    const d = decision!;
    if (d.kind === "course") await adminApi.reviewCourse(String(d.id), d.decision, feedback);
    else await adminApi.reviewLesson(String(d.id), d.decision, feedback);
    toast(d.decision === "approve" ? `${d.title} is live.` : "Sent back to the instructor with your feedback.");
    setDecision(null);
    reload(true);
  };

  const card = (l: BackendLesson, label: string) => (
    <LessonCard key={l.lessonId} lesson={l} label={label} open={openIds.has(l.lessonId)} onToggle={() => toggle(l.lessonId)}
      canReview={live && l.status === "pending_review"} onDecide={(d) => setDecision({ kind: "lesson", id: l.lessonId, title: `the lesson "${l.title}"`, decision: d })} />
  );

  return (
    <div className="mx-auto max-w-5xl">
      <BackButton fallback="/admin/courses" label="Courses & review" className="mb-4" />
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2"><CourseStatusPill status={toCourse(course).status} /><StatusPill tone="gray">{course.targetLevel}</StatusPill><span className="text-sm text-ink-muted">by {course.instructor.fullName}</span></div>
          <h1 className="mt-2 text-[32px] font-extrabold leading-tight">{course.title}</h1>
          {course.description && <p className="mt-2 max-w-3xl text-ink-muted">{course.description}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/courses/${course.courseId}`} className="btn-outline btn-sm"><Eye className="h-3.5 w-3.5" /> Learner page</Link>
          {course.status === "pending_review" && (
            <>
              <button className="btn-ghost btn-sm text-danger" onClick={() => setDecision({ kind: "course", id: course.courseId, title: course.title, decision: "reject" })}><XCircle className="h-3.5 w-3.5" /> Request changes</button>
              <button className="btn-primary btn-sm" onClick={() => setDecision({ kind: "course", id: course.courseId, title: course.title, decision: "approve" })}><CheckCircle2 className="h-3.5 w-3.5" /> Approve course</button>
            </>
          )}
        </div>
      </div>

      {course.status === "pending_review" && <Alert tone="info" className="mt-5">Open each lesson to read its text, play its recordings and videos, and check every quiz answer before you approve the course. Approving publishes all {lessons.length} lessons.</Alert>}
      {live && waitingLessons.length > 0 && <Alert tone="info" className="mt-5">This course is live. {waitingLessons.length === 1 ? "One lesson is" : `${waitingLessons.length} lessons are`} waiting for review (new, or a live lesson the instructor changed); learners see it only after you approve it.</Alert>}

      <div className="mb-3 mt-8 flex items-center justify-between">
        <h2 className="text-xl font-extrabold">Lessons ({lessons.length})</h2>
        {lessons.length > 0 && <button className="btn-ghost btn-sm" onClick={() => setOpenIds(allOpen ? new Set() : new Set(lessons.map((l) => l.lessonId)))}>{allOpen ? "Collapse all" : "Expand all"}</button>}
      </div>
      {lessons.length === 0 ? <p className="card p-5 text-sm text-ink-muted">This course has no lessons.</p> : (
        <div className="space-y-6">
          {core.length > 0 && <ul className="space-y-3">{core.map((l, i) => card(l, String(i + 1)))}</ul>}
          {remedial.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-bold uppercase tracking-eyebrow text-ink-muted">Remedial lessons</h3>
              <ul className="space-y-3">{remedial.map((l) => card(l, "R"))}</ul>
            </div>
          )}
        </div>
      )}

      {decision && <ReviewDialog target={decision.title} decision={decision.decision} onClose={() => setDecision(null)} onSubmit={decide} />}
    </div>
  );
}

export default function AdminCourseReviewPage() {
  return <Suspense><CourseReview /></Suspense>;
}
