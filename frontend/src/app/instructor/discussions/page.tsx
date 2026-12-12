"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ExternalLink, MessageSquare } from "lucide-react";
import { discussionApi } from "@/lib/api";
import type { DiscussionThread } from "@/lib/api";
import { useAsync } from "@/lib/hooks";
import { EmptyState, ErrorState, PageHeader, PageLoader, Pagination, StatusPill, Tabs } from "@/components/ui";
import { CommentItem, Composer } from "@/components/community/LessonDiscussion";

type Filter = "unanswered" | "all";

/** One thread: the learner's comment, the replies so far, and a reply box. */
function Thread({ thread, onChanged }: { thread: DiscussionThread; onChanged: () => void }) {
  const [replying, setReplying] = useState(!thread.answered);
  const { comment, lesson, course } = thread;
  return (
    <article id={`thread-${comment.id}`} className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-line bg-ivory/60 px-5 py-2.5 text-xs">
        <span className="font-semibold text-ink">{course.title}</span>
        <span className="text-ink-soft">›</span>
        <span className="text-ink-muted">{lesson.title}</span>
        <span className="ml-auto flex items-center gap-3">
          {thread.answered ? <StatusPill tone="green">Answered</StatusPill> : <StatusPill tone="amber">Needs a reply</StatusPill>}
          <Link href={`/learn/${course.id}/${lesson.id}#comment-${comment.id}`} className="inline-flex items-center gap-1 font-semibold text-brand hover:underline"><ExternalLink className="h-3.5 w-3.5" aria-hidden /> Open lesson</Link>
        </span>
      </div>
      <div className="px-5">
        <CommentItem comment={comment} onReply={() => setReplying((r) => !r)} onChanged={onChanged} />
        {(comment.replies.length > 0 || replying) && (
          <div className="mb-3 ml-11 border-l-2 border-line pl-4">
            {comment.replies.map((r) => <CommentItem key={r.id} comment={r} isReply onChanged={onChanged} />)}
            {replying && (
              <div className="py-2">
                <Composer placeholder={`Reply to ${comment.author?.name ?? "this comment"}`} submitLabel="Reply as instructor" onCancel={() => setReplying(false)}
                  onSubmit={async (body) => { await discussionApi.post(lesson.id, body, comment.id); setReplying(false); onChanged(); }} />
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

/** The studio's discussion inbox: learners' comments on my lessons, answered here with the instructor tag. */
export default function InstructorDiscussions() {
  const [filter, setFilter] = useState<Filter>("unanswered");
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useAsync(() => discussionApi.inbox({ status: filter, page }), [filter, page]);
  const waiting = useAsync(() => discussionApi.inbox({ status: "unanswered", pageSize: 1 }), []);

  // A notification links to #comment-<id>: scroll to that thread once it is on the page
  useEffect(() => {
    const id = typeof window !== "undefined" ? window.location.hash.match(/^#comment-(\d+)$/)?.[1] : undefined;
    if (id && data) document.getElementById(`thread-${id}`)?.scrollIntoView({ block: "center" });
  }, [data]);

  const refresh = () => { reload(true); waiting.reload(true); };

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader eyebrow="Instructor studio" title="Discussions">Learners&apos; questions on your lessons. Your replies show the <strong>instructor</strong> tag, and the learner gets a notification.</PageHeader>
      <Tabs className="mb-5" value={filter} onChange={(f) => { setFilter(f); setPage(1); }}
        tabs={[{ id: "unanswered", label: <>Needs a reply{waiting.data ? ` (${waiting.data.total})` : ""}</> }, { id: "all", label: "All threads" }]} />
      {loading && !data ? <PageLoader /> : error || !data ? <ErrorState error={error} onRetry={reload} /> : data.items.length === 0 ? (
        <div className="card"><EmptyState icon={<MessageSquare className="h-6 w-6" />} title={filter === "unanswered" ? "You're all caught up" : "No comments yet"}>{filter === "unanswered" ? "Every question on your lessons has a reply." : "Learners' comments on your lessons will show up here."}</EmptyState></div>
      ) : (
        <div className="space-y-4">
          {data.items.map((t) => <Thread key={`${t.comment.id}-${t.comment.replies.length}`} thread={t} onChanged={refresh} />)}
          <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
        </div>
      )}
    </div>
  );
}
