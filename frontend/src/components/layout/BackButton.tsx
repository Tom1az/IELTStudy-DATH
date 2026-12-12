"use client";

import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { cx } from "@/lib/format";

/**
 * "← Back" at the top of a page. It goes back in the browser history when there is a page to
 * go back to inside the app, otherwise to `fallback` (a page opened from a bookmark or a new tab).
 */
export function BackButton({ fallback, label = "Back", className }: { fallback: string; label?: string; className?: string }) {
  const router = useRouter();
  const goBack = () => {
    const fromApp = typeof document !== "undefined" && document.referrer.startsWith(window.location.origin);
    if (fromApp && window.history.length > 1) router.back();
    else router.push(fallback);
  };
  return (
    <button type="button" onClick={goBack} className={cx("inline-flex items-center gap-1 rounded-lg py-1 pr-2 text-sm font-semibold text-ink-muted transition-colors hover:text-ink", className)}>
      <ChevronLeft className="h-4 w-4" aria-hidden /> {label}
    </button>
  );
}
