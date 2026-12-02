// Request validation for user management, the audit log and the recommender evaluation (used by admin.routes.ts and the other routes listed there).
// Each schema describes one request body or query string; Joi rejects anything else with 400.
import Joi from "joi";
import { userRole } from "../../shared/field-rules.ts";
import { pageQuery, searchQuery } from "../../shared/pagination.ts";
import { AUDIT_ACTIONS } from "./audit.service.ts";

export const adminUsersQuerySchema = Joi.object().keys({
  role: userRole,
  // Joi turns the query strings "true" and "false" into booleans
  isActive: Joi.boolean(),
  ...searchQuery,
  ...pageQuery,
});

export const adminUserUpdateSchema = Joi.object()
  .keys({
    role: userRole,
    isActive: Joi.boolean(),
  })
  .min(1);

export const auditQuerySchema = Joi.object().keys({
  action: Joi.string().valid(...AUDIT_ACTIONS),
  actorId: Joi.number().integer().positive(),
  ...pageQuery,
});

export const evaluationQuerySchema = Joi.object().keys({
  seed: Joi.number().integer().min(1).max(1_000_000).default(42),
  learners: Joi.number().integer().min(20).max(500).default(200),
});
