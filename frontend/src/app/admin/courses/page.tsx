"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Archive, CheckCircle2, ClipboardList, Search, XCircle } from "lucide-react";
import { adminApi, ApiError } from "@/lib/api";
import type { AdminCourse } from "@/lib/api";
import { SKILL_CATEGORIES } from "@/lib/types";
import { useAsync, useDebounced } from "@/lib/hooks";
import { SKILL_META, cx, fmtDate, timeAgo } from "@/lib/format";
import { ConfirmDialog, EmptyState, ErrorState, Modal, PageHeader, PageLoader, Pagination, Spinner, TextArea, useToast } from "@/components/ui";
import { CourseStatusPill } from "@/components/studio/CourseStatusPill";

export default function AdminCourses() {
  return <Suspense><AdminCoursesInner /></Suspense>;
}

function AdminCoursesInner() {
  const toast = useToast();
  const router = useRouter();
  const sp = useSearchParams();
  const [q, setQ] = useState(sp.get("q") ?? "");
  const [page, setPage] = useState(Math.max(1, Number(sp.get("page") ?? 1) || 1));
  const dq = useDebounced(q);
  useEffect(() => {
    const params = new URLSearchParams();
    if (dq) params.set("q", dq);
    if (page > 1) params.set("page", String(page));
    router.replace(`/admin/courses${params.toString() ? `?${params}` : ""}`, { scroll: false });
  }, [dq, page, router]);

  // The review queue (all of it) and one page of every course, both from the backend
  const queue = useAsync(() => adminApi.courses({ status: "pending_review", pageSize: 100 }), []);
  // New or changed lessons in courses that are already live
  const lessonQueue = useAsync(() => adminApi.pendingLessons(), []);
  const { data: all, error, loading, reload: reloadAll } = useAsync(() => adminApi.courses({ q: dq, page, pageSize: 10 }), [dq, page]);
  const reload = (silent?: boolean) => { queue.reload(silent); lessonQueue.reload(silent); reloadAll(silent); };
  const [review, setReview] = useState<{ course: AdminCourse; decision: "approve" | "reject" } | null>(null);
  const [feedback, setFeedback] = useState("");
  const [err, setErr] = useState<string>();
  const [pending, setPending] = useState(false);
  const [archiving, setArchiving] = useState<AdminCourse | null>(null);

  if ((loading && !all) || (queue.loading && !queue.data)) return <PageLoader />;
  if (error || queue.error || !all || !queue.data) return <ErrorState error={error ?? queue.error} onRetry={() => reload()} />;
  const waiting = queue.data.items;

  const submit = async () => {
    if (!review) return;
    setPending(true);
    setErr(undefined);
    try {
      await adminApi.reviewCourse(review.course.id, review.decision, feedback);
      toast(review.decision === "approve" ? `${review.course.title} is now in the catalog.` : "Sent back to the instructor with your feedback.");
      setReview(null);
      setFeedback("");
      reload(true);
    } catch (e) {
      if (e instanceof ApiError && e.fields) setErr(e.fields.feedback);
      else toast((e as Error).message, "error");
    } finally {
      setPending(false);
    }
  };

  const archive = async (c: AdminCourse) => {
    setArchiving(null);
    try {
      await adminApi.archiveCourse(c.id);
      toast("Course archived.");
      reload(true);
    } catch (e) {
      toast((e as Error).message, "error");
    }
  };

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader eyebrow="Admin" title="Courses & review">Instructors submit new courses, and new or changed lessons for courses that are already live. Open a review to read each lesson, play its recordings and videos, and check every quiz answer before you decide.</PageHeader>

      <h2 className="mb-3 text-xl font-extrabold">Waiting for review ({waiting.length})</h2>
      {waiting.length === 0 ? <div className="card"><EmptyState title="Review queue is empty" /></div> : (
        <div className="space-y-3">
          {waiting.map((c) => (
            <article key={c.id} className="card flex flex-col gap-4 p-5 md:flex-row md:items-center">
              <div className="flex-1">
                <p className="text-xs text-ink-muted">Level {c.level} · by {c.instructorName} · submitted {timeAgo(c.submittedAt)}</p>
                <h3 className="mt-1 text-xl font-extrabold">{c.title}</h3>
                <p className="mt-1 text-sm text-ink-muted">{c.description}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">{SKILL_CATEGORIES.filter((s) => c.skillCounts[s]).map((s) => <span key={s} className={cx("pill", SKILL_META[s].chip)}>{SKILL_META[s].label} · {c.skillCounts[s]}</span>)}</div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href={`/admin/courses/${c.id}`} className="btn-outline btn-sm"><ClipboardList className="h-3.5 w-3.5" /> Review lessons</Link>
                <button className="btn-ghost btn-sm text-danger" onClick={() => { setReview({ course: c, decision: "reject" }); setFeedback(""); }}><XCircle className="h-3.5 w-3.5" /> Request changes</button>
                <button className="btn-primary btn-sm" onClick={() => { setReview({ course: c, decision: "approve" }); setFeedback(""); }}><CheckCircle2 className="h-3.5 w-3.5" /> Approve</button>
              </div>
            </article>
          ))}
        </div>
      )}

      <h2 className="mb-3 mt-10 text-xl font-extrabold">Lessons in live courses ({lessonQueue.data?.length ?? 0})</h2>
      {!lessonQueue.data || lessonQueue.data.length === 0 ? <div className="card"><EmptyState title="No lessons waiting" /></div> : (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
          {lessonQueue.data.map((l) => (
            <li key={l.id} className="flex flex-col gap-3 px-5 py-4 md:flex-row md:items-center">
              <div className="min-w-0 flex-1">
                <p className="text-xs text-ink-muted">{l.courseTitle} · by {l.instructorName ?? "unknown"}{l.submittedAt ? ` · submitted ${timeAgo(l.submittedAt)}` : ""}</p>
                <p className="mt-0.5 font-semibold">{l.title} <span className="text-xs font-normal text-ink-muted">({l.kind})</span></p>
              </div>
              <Link href={`/admin/courses/${l.courseId}?lesson=${l.id}`} className="btn-primary btn-sm"><ClipboardList className="h-3.5 w-3.5" /> Review lesson</Link>
            </li>
          ))}
        </ul>
      )}

      <div className="mb-3 mt-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-xl font-extrabold">All courses ({all.total})</h2>
        <label className="relative w-full sm:w-72"><span className="sr-only">Search courses</span><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" /><input className="input pl-9" placeholder="Search title, description or lesson" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} /></label>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="table-base min-w-[760px]">
          <thead><tr><th>Course</th><th>Instructor</th><th>Status</th><th>Lessons</th><th>Updated</th><th /></tr></thead>
          <tbody>
            {all.items.length === 0 && <tr><td colSpan={6}><EmptyState title="No courses match" /></td></tr>}
            {all.items.map((c) => (
              <tr key={c.id}>
                <td><Link href={`/admin/courses/${c.id}`} className="font-semibold hover:text-brand hover:underline">{c.title}</Link><p className="text-xs text-ink-muted">Level {c.level} · {c.levelName}</p></td>
                <td>{c.instructorName}</td>
                <td><CourseStatusPill status={c.status} /></td>
                <td>{c.lessonCount}</td>
                <td className="text-ink-muted">{fmtDate(c.updatedAt)}</td>
                {/* "hidden" is an archived course, which is permanent */}
                <td>{c.status !== "hidden" && <button className="btn-ghost btn-sm" onClick={() => setArchiving(c)}><Archive className="h-3.5 w-3.5" /> Archive</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4"><Pagination page={all.page} totalPages={all.totalPages} onChange={setPage} /></div>

      <Modal open={!!review} onClose={() => setReview(null)} title={review?.decision === "approve" ? `Approve ${review?.course.title}?` : `Request changes to ${review?.course.title}`}
        footer={<><button className="btn-ghost" onClick={() => setReview(null)}>Cancel</button><button className={review?.decision === "approve" ? "btn-primary" : "btn-danger"} onClick={submit} disabled={pending}>{pending && <Spinner className="h-4 w-4" />}{review?.decision === "approve" ? "Approve" : "Send feedback"}</button></>}>
        <p className="mb-4 text-sm text-ink-muted">{review?.decision === "approve" ? "The course appears in the catalog immediately. Feedback is optional." : "The instructor sees this message on the course and can resubmit after editing."}</p>
        <TextArea label={review?.decision === "approve" ? "Comment (optional)" : "What needs to change"} value={feedback} onChange={(e) => setFeedback(e.target.value)} error={err} />
      </Modal>
      <ConfirmDialog open={!!archiving} onClose={() => setArchiving(null)} danger title={`Archive ${archiving?.title}?`} confirmLabel="Archive"
        onConfirm={() => archive(archiving!)} body={<>The course leaves the catalog for good. Learner history is kept.</>} />
    </div>
  );
}
