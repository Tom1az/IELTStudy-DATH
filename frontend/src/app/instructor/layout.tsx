"use client";

import { BookOpen, ClipboardCheck, LayoutDashboard, ListChecks, MessageSquare, Users } from "lucide-react";
import { discussionApi } from "@/lib/api";
import { usePathname } from "next/navigation";
import { useAsync } from "@/lib/hooks";
import { RequireRole } from "@/lib/auth-context";
import { AppShell } from "@/components/layout/AppShell";

// Analytics is still a stub with no backend, so it stays out of the menu. Grading and
// learners are in: both say so on the page while their endpoints are missing.
const NAV_ITEMS = [
  { href: "/instructor", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" />, exact: true },
  { href: "/instructor/courses", label: "Courses", icon: <BookOpen className="h-4 w-4" /> },
  { href: "/instructor/questions", label: "Question bank", icon: <ListChecks className="h-4 w-4" /> },
  { href: "/instructor/discussions", label: "Discussions", icon: <MessageSquare className="h-4 w-4" /> },
  { href: "/instructor/grading", label: "Grading", icon: <ClipboardCheck className="h-4 w-4" /> },
  { href: "/instructor/learners", label: "Learners", icon: <Users className="h-4 w-4" /> },
];

export default function InstructorLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireRole roles={["instructor"]}>
      <InstructorShell>{children}</InstructorShell>
    </RequireRole>
  );
}

// The Discussions item shows how many threads still need a reply
function InstructorShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const waiting = useAsync(() => discussionApi.inbox({ status: "unanswered", pageSize: 1 }), [pathname]);
  const nav = NAV_ITEMS.map((n) => (n.href === "/instructor/discussions" ? { ...n, badge: waiting.data?.total } : n));
  return (
    <AppShell section="Instructor studio" nav={nav}>{children}</AppShell>
  );
}
