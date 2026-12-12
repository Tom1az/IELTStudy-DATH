"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { notificationsApi } from "@/lib/api";
import { cx } from "@/lib/format";
import { useToast } from "@/components/ui";

// Other tabs and the notifications page announce changes with this event, so the badge updates
export const NOTIFICATIONS_CHANGED = "ieltstudy:notifications-changed";
const POLL_MS = 30_000;

// The newest notification already seen in this tab, shared by every bell on the page (a layout can
// show two, for desktop and phone) so each new one pops up once. `undefined` until the first check,
// which only takes note of what is there: the pop-up is for what arrives while the learner is here.
let newestSeen: number | null | undefined;

/**
 * The bell with the number of unread notifications. Checks again on every page change, every
 * 30 seconds and when the tab comes back into view, and shows a pop-up when a new one arrives
 * (a reply to the learner's comment, a review of their course...).
 */
export function NotificationBell({ className }: { className?: string }) {
  const pathname = usePathname();
  const toast = useToast();
  const [count, setCount] = useState(0);

  useEffect(() => {
    let alive = true;
    const refresh = () => {
      notificationsApi.unreadSummary().then(({ count: n, latest }) => {
        if (!alive) return;
        setCount(n);
        const id = latest ? Number(latest.id) : null;
        if (newestSeen === undefined) newestSeen = id;
        else if (latest && id !== null && id > (newestSeen ?? 0)) {
          newestSeen = id;
          toast(latest.title, "info");
        }
      }).catch(() => {});
    };
    const onVisible = () => document.visibilityState === "visible" && refresh();
    refresh();
    const timer = window.setInterval(refresh, POLL_MS);
    window.addEventListener(NOTIFICATIONS_CHANGED, refresh);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      alive = false;
      window.clearInterval(timer);
      window.removeEventListener(NOTIFICATIONS_CHANGED, refresh);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [pathname, toast]);

  const label = count > 0 ? `Notifications, ${count} unread` : "Notifications";
  return (
    <Link href="/notifications" aria-label={label} title={label}
      className={cx("relative inline-flex h-10 w-10 items-center justify-center rounded-full text-ink transition-colors duration-150 hover:bg-brand-tint", pathname === "/notifications" && "bg-brand-tint text-brand", className)}>
      <Bell className="h-5 w-5" aria-hidden />
      {count > 0 && (
        <span className="absolute -right-0.5 -top-0.5 min-w-[18px] rounded-full bg-danger px-1 text-center text-[10px] font-bold leading-[18px] text-white" aria-hidden>
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
