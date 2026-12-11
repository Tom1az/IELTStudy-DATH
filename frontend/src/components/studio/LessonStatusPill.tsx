import type { BackendLessonStatus } from "@/lib/api/backend-types";
import { StatusPill } from "@/components/ui";

const MAP: Record<BackendLessonStatus, { label: string; tone: "green" | "amber" | "red" | "gray" }> = {
  published: { label: "Live", tone: "green" },
  draft: { label: "New · draft", tone: "gray" },
  pending_review: { label: "New · in review", tone: "amber" },
  rejected: { label: "Changes requested", tone: "red" },
};

/** A lesson's own review state. Lessons that are simply live show nothing unless `showLive`. */
export function LessonStatusPill({ status, showLive }: { status?: BackendLessonStatus; showLive?: boolean }) {
  if (!status || (status === "published" && !showLive)) return null;
  return <StatusPill tone={MAP[status].tone}>{MAP[status].label}</StatusPill>;
}
