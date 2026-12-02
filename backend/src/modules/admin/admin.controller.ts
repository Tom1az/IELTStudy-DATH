// Admin endpoints: list and change users, the audit log, usage statistics and the recommender
// evaluation. The course review queue reuses courses.controller.ts.
import type { Request, Response } from "express";
import { or } from "@prisma/orm-postgres/orm-client";
import { db } from "../../prisma/db.ts";
import { audit, listAuditEntries } from "./audit.service.ts";
import type { AuditAction } from "./audit.service.ts";
import { getEvaluation } from "../adaptive/evaluation.service.ts";
import { getUsageStats } from "./stats.service.ts";
import { httpError } from "../../shared/http-error.ts";
import { toPublicUser } from "../../shared/public-user.ts";
import type { UserRole } from "../../shared/public-user.ts";
import { likePattern, pageMeta, pageWindow } from "../../shared/pagination.ts";
import type { PageQuery } from "../../shared/pagination.ts";
import { allOf } from "../../shared/where.ts";

const Users = db.orm.public.Users;

// One page of users, newest account first, optionally filtered by role, active status and `q`
// (email or full name)
const listUsers = async (req: Request, res: Response) => {
  const {
    role,
    isActive,
    q,
    ...paging
  }: { role?: UserRole; isActive?: boolean; q?: string } & PageQuery = req.value!.query;

  // Only the filters that were given go into the WHERE clause
  const pattern = likePattern(q);
  const filtered = Users.where((u) =>
    allOf(
      role !== undefined && u.role.eq(role),
      isActive !== undefined && u.isActive.eq(isActive),
      pattern && or(u.email.ilike(pattern), u.fullName.ilike(pattern)),
    ),
  );

  const { limit, offset } = pageWindow(paging);
  const [{ count }, rows] = await Promise.all([
    filtered.aggregate((agg) => ({ count: agg.count() })),
    filtered
      .orderBy((u) => u.userId.desc())
      .limit(limit)
      .offset(offset)
      .all(),
  ]);

  return res.status(200).json({
    users: rows.map(toPublicUser),
    ...pageMeta(count, paging),
    message: "Users",
  });
};

// Changes a user's role and/or deactivates them. `authenticate` reloads the user on every
// request, so the change applies to their very next request, even with an old token.
const updateUserAccess = async (req: Request, res: Response) => {
  const userId: number = req.value!.params!.userId;
  const { role, isActive }: { role?: UserRole; isActive?: boolean } = req.value!.body;

  // Admins can't change their own account here. Only an admin can demote an admin, so this
  // also means the platform can't lose its last admin.
  if (userId === req.user!.userId) {
    throw httpError(409, "You can't change your own role or account status");
  }

  const changes: { role?: UserRole; isActive?: boolean } = {};
  if (role !== undefined) changes.role = role;
  if (isActive !== undefined) changes.isActive = isActive;

  const adminId = req.user!.userId;
  // The change and its audit entries are saved together or not at all
  const user = await db.transaction(async (tx) => {
    const orm = tx.orm.public;
    // Lock the row first, so `before` (and the `from` in the log) is what this change replaces
    await tx.execute(
      db.raw.sql`SELECT 1 FROM users WHERE user_id = ${userId}::int FOR UPDATE`
        .affectedCount()
        .build(),
    );
    const before = await orm.Users.first({ userId });
    if (!before) {
      throw httpError(404, "User not found");
    }
    const updated = await orm.Users.where({ userId }).update(changes);
    if (!updated) {
      throw httpError(404, "User not found");
    }
    if (role !== undefined && role !== before.role) {
      await audit(orm, adminId, {
        action: "user.role_change",
        targetType: "user",
        targetId: userId,
        summary: `Changed the role of ${before.email} from ${before.role} to ${role}`,
        details: { from: before.role, to: role },
      });
    }
    if (isActive !== undefined && isActive !== before.isActive) {
      await audit(orm, adminId, {
        action: isActive ? "user.activate" : "user.deactivate",
        targetType: "user",
        targetId: userId,
        summary: `${isActive ? "Reactivated" : "Deactivated"} the account ${before.email}`,
        details: null,
      });
    }
    return updated;
  });

  return res.status(200).json({
    user: toPublicUser(user),
    message: "User updated",
  });
};

const getStats = async (req: Request, res: Response) => {
  return res.status(200).json({
    stats: await getUsageStats(),
    message: "Usage statistics",
  });
};

// GET /admin/audit: one page of entries, newest first, optionally for one action and/or one admin
const listAudit = async (req: Request, res: Response) => {
  const { action, actorId, ...paging }: { action?: AuditAction; actorId?: number } & PageQuery =
    req.value!.query;
  const { entries, meta } = await listAuditEntries({ action, actorId }, paging);
  return res.status(200).json({
    entries,
    ...meta,
    message: "Audit log",
  });
};

// GET /admin/evaluation: the recommender's simulated comparison and its live click data
const getRecommenderEvaluation = async (req: Request, res: Response) => {
  const { seed, learners }: { seed: number; learners: number } = req.value!.query;
  return res.status(200).json({
    evaluation: await getEvaluation(seed, learners),
    message: "Recommender evaluation",
  });
};

export default {
  getRecommenderEvaluation,
  listAudit,
  listUsers,
  updateUserAccess,
  getStats,
};
