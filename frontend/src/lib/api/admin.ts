import type { AccountStatus, Course, Paginated, Role, SkillCategory, User } from "@/lib/types";
import type { BackendAdminStats, BackendCourse, BackendLesson, BackendSkill, BackendUser } from "./backend-types";
import { backendRequest, optional } from "./client";
import type { PageMeta } from "./client";
import { lessonCategory, toCourse, toSkillCategories, toUser } from "./mappers";

/**
 * Admin: users (role and deactivation), the course review queue, usage statistics and
 * the audit log. Decisions: `docs/plans/phase-4-frontend.md`.
 */

/** A course in the admin list, with its core lessons counted per skill. */
export interface AdminCourse extends Course {
  instructorName: string;
  lessonCount: number;
  skillCounts: Record<SkillCategory, number>;
}

export type AdminStats = BackendAdminStats;

/** `AuditEntry` in `backend/src/docs/openapi.yaml` (`GET /admin/audit`). */
interface BackendAuditEntry {
  auditId: number;
  action: string;
  actor: { userId: number; fullName: string; role: Role } | null;
  targetType: string | null;
  targetId: number | null;
  summary: string | null;
  createdAt: string;
}

/**
 * The only actions the backend records, and so the only values `?action=` accepts: anything
 * else is a 400. Keep in step with `AUDIT_ACTIONS` in `backend/src/services/audit.ts`.
 */
export const AUDIT_ACTIONS = [
  "user.role_change",
  "user.deactivate",
  "user.activate",
  "course.approve",
  "course.reject",
  "course.archive",
  "report.resolve",
  "report.dismiss",
  "comment.remove",
] as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[number];

const isAuditAction = (value: string): value is AuditAction =>
  (AUDIT_ACTIONS as readonly string[]).includes(value);

/** One recorded action. `actor` is null for something the system did on its own. */
export interface AuditEntry {
  id: string;
  action: string;
  actor: { id: string; name: string; role: Role } | null;
  /** What the action was about, e.g. "Course #12". Empty when the action has no target. */
  target: string;
  summary: string;
  at: string;
}

/** The log plus the values to offer in the two filters. */
export interface AuditPage extends Paginated<AuditEntry> {
  actions: string[];
  actors: { id: string; name: string }[];
}

/** `course.approve` reads as "Course approved" in the table. */
export function auditActionLabel(action: string): string {
  const [subject, verb] = action.split(".");
  if (!verb) return action;
  const noun = subject.replace(/_/g, " ");
  const stem = verb.replace(/_/g, " ");
  const past = stem.endsWith("e") ? `${stem}d` : `${stem}ed`;
  return `${noun[0].toUpperCase()}${noun.slice(1)} ${past}`;
}

function toAuditEntry(row: BackendAuditEntry): AuditEntry {
  return {
    id: String(row.auditId),
    action: row.action,
    actor: row.actor ? { id: String(row.actor.userId), name: row.actor.fullName, role: row.actor.role } : null,
    target: row.targetType ? `${row.targetType[0].toUpperCase()}${row.targetType.slice(1)} #${row.targetId ?? "—"}` : "",
    summary: row.summary ?? "",
    at: row.createdAt,
  };
}

/**
 * Who to offer in the audit log's "who did it" filter. Only admins write to the log, and the
 * log itself is now read one page at a time, so the names can't be collected from the rows.
 * They change rarely, so the list is loaded once per page load.
 */
let auditActorsCache: { id: string; name: string }[] | null = null;

async function loadAuditActors(): Promise<{ id: string; name: string }[]> {
  if (auditActorsCache) return auditActorsCache;
  const res = await optional(() =>
    backendRequest<PageMeta & { users: BackendUser[] }>("GET", "/admin/users?role=admin&pageSize=100"),
  );
  auditActorsCache = (res?.users ?? []).map((u) => ({ id: String(u.userId), name: u.fullName }));
  return auditActorsCache;
}

export const adminApi = {
  /** The users table, newest account first. Filters, search and paging all run on the backend. */
  async users(params: { q?: string; role?: Role | "all"; status?: AccountStatus | "all"; page?: number; pageSize?: number } = {}): Promise<Paginated<User>> {
    const query = new URLSearchParams({ page: String(Math.max(1, params.page ?? 1)), pageSize: String(params.pageSize ?? 10) });
    if (params.role && params.role !== "all") query.set("role", params.role);
    if (params.status === "active") query.set("isActive", "true");
    if (params.status === "suspended") query.set("isActive", "false");
    const q = (params.q ?? "").trim();
    if (q) query.set("q", q);
    const res = await backendRequest<PageMeta & { users: BackendUser[] }>("GET", `/admin/users?${query}`);
    // `placementDone` doesn't matter on this page, so it isn't looked up for each learner
    const items = res.users.map((u) => toUser(u, u.role !== "learner"));
    return { items, page: res.page, pageSize: res.pageSize, total: res.total, totalPages: res.totalPages };
  },

  /** Role changes and deactivation share one endpoint. Admins can't change their own account (409). */
  async setRole(userId: string, role: Role): Promise<User> {
    const res = await backendRequest<{ user: BackendUser }>("PATCH", `/admin/users/${userId}`, { role });
    // The audit log's actor list is now out of date: an account may have become an admin
    auditActorsCache = null;
    return toUser(res.user, res.user.role !== "learner");
  },

  /** A suspended user can't log in, and their current token stops working at once. */
  async setStatus(userId: string, status: AccountStatus): Promise<User> {
    const res = await backendRequest<{ user: BackendUser }>("PATCH", `/admin/users/${userId}`, { isActive: status === "active" });
    return toUser(res.user, res.user.role !== "learner");
  },

  /**
   * One page of courses with lesson counts per skill. With `status`, only that status (the
   * review queue is `pending_review`, oldest submission first); otherwise newest course first.
   */
  async courses(params: { q?: string; status?: "pending_review" | "approved" | "draft" | "rejected" | "archived"; page?: number; pageSize?: number } = {}): Promise<Paginated<AdminCourse>> {
    const query = new URLSearchParams({ page: String(Math.max(1, params.page ?? 1)), pageSize: String(params.pageSize ?? 10) });
    if (params.status) query.set("status", params.status);
    const q = (params.q ?? "").trim();
    if (q) query.set("q", q);
    const [res, skills] = await Promise.all([
      backendRequest<PageMeta & { courses: BackendCourse[] }>("GET", `/admin/courses?${query}`),
      backendRequest<{ skills: BackendSkill[] }>("GET", "/skills"),
    ]);
    const categories = toSkillCategories(skills.skills);
    const lessonLists = await Promise.all(res.courses.map((c) => backendRequest<{ lessons: BackendLesson[] }>("GET", `/courses/${c.courseId}/lessons`).then((r) => r.lessons)));

    const items: AdminCourse[] = [];
    for (let i = 0; i < res.courses.length; i++) {
      const counts: Record<SkillCategory, number> = { listening: 0, reading: 0, writing: 0, speaking: 0 };
      for (const lesson of lessonLists[i]) {
        if (lesson.kind === "core") counts[lessonCategory(lesson, categories)] += 1;
      }
      items.push({ ...toCourse(res.courses[i]), instructorName: res.courses[i].instructor.fullName, lessonCount: res.courses[i].lessonCount, skillCounts: counts });
    }
    return { items, page: res.page, pageSize: res.pageSize, total: res.total, totalPages: res.totalPages };
  },

  /** Approve (feedback optional) or reject (feedback required) a course waiting for review. */
  async reviewCourse(courseId: string, decision: "approve" | "reject", feedback: string): Promise<Course> {
    const text = feedback.trim();
    const body = decision === "reject" || text ? { feedback: text } : {};
    const res = await backendRequest<{ course: BackendCourse }>("POST", `/courses/${courseId}/${decision}`, body);
    return toCourse(res.course);
  },

  /** Archiving is permanent: the course leaves the catalog, and learner history is kept. */
  async archiveCourse(courseId: string): Promise<Course> {
    const res = await backendRequest<{ course: BackendCourse }>("POST", `/courses/${courseId}/archive`);
    return toCourse(res.course);
  },

  /** Users, courses, enrolments and attempts, counted by the API. */
  async stats(): Promise<AdminStats> {
    const res = await backendRequest<{ stats: BackendAdminStats }>("GET", "/admin/stats");
    return res.stats;
  },

  /**
   * `GET /admin/audit` — who did what, newest first. The backend filters, sorts and pages:
   * it answers one page of at most 100 entries (20 by default) together with the `PageMeta`
   * the pager needs, so nothing is sliced here.
   *
   * `action` is only sent when it is one of the recorded actions (`AUDIT_ACTIONS`); any other
   * value would be a 400.
   *
   * Null if the backend has no audit route (an old deploy); the page then says so.
   */
  async audit(params: { action?: string; actorId?: string; page?: number; pageSize?: number } = {}): Promise<AuditPage | null> {
    const query = new URLSearchParams({
      page: String(Math.max(1, params.page ?? 1)),
      pageSize: String(Math.min(100, Math.max(1, params.pageSize ?? 20))),
    });
    if (params.action && params.action !== "all" && isAuditAction(params.action)) query.set("action", params.action);
    if (params.actorId && params.actorId !== "all") query.set("actorId", params.actorId);

    const res = await optional(() => backendRequest<PageMeta & { entries: BackendAuditEntry[] }>("GET", `/admin/audit?${query}`));
    if (!res) return null;

    const items = res.entries.map(toAuditEntry);

    // The admins, plus whoever appears on this page (an account that has since been demoted
    // still has entries in the log)
    const actorMap = new Map<string, string>();
    for (const actor of await loadAuditActors()) actorMap.set(actor.id, actor.name);
    for (const row of items) {
      if (row.actor) actorMap.set(row.actor.id, row.actor.name);
    }
    const actors = Array.from(actorMap, ([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));

    return {
      items,
      page: res.page,
      pageSize: res.pageSize,
      total: res.total,
      totalPages: res.totalPages,
      // The dropdown offers exactly the actions the backend accepts
      actions: [...AUDIT_ACTIONS],
      actors,
    };
  },
};
