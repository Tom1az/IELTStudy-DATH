// Request validation for comments, reports and notifications (used by community.routes.ts and the other routes listed there).
// Each schema describes one request body or query string; Joi rejects anything else with 400.
import Joi from "joi";
import { pageQuery } from "../../shared/pagination.ts";

export const commentListQuerySchema = Joi.object().keys({
  ...pageQuery,
});

export const discussionInboxQuerySchema = Joi.object().keys({
  status: Joi.string().valid("unanswered", "all").default("unanswered"),
  courseId: Joi.number().integer().positive(),
  ...pageQuery,
});

export const commentInputSchema = Joi.object().keys({
  body: Joi.string().trim().min(1).max(2000).required(),
  parentId: Joi.number().integer().positive().allow(null),
});

export const commentUpdateSchema = Joi.object().keys({
  body: Joi.string().trim().min(1).max(2000).required(),
});

export const reportInputSchema = Joi.object().keys({
  targetType: Joi.string().valid("comment", "lesson", "question").required(),
  targetId: Joi.number().integer().positive().required(),
  reason: Joi.string().trim().min(3).max(1000).required(),
});

export const reportListQuerySchema = Joi.object().keys({
  status: Joi.string().valid("open", "resolved", "dismissed"),
  targetType: Joi.string().valid("comment", "lesson", "question"),
  ...pageQuery,
});

export const reportUpdateSchema = Joi.object().keys({
  status: Joi.string().valid("resolved", "dismissed").required(),
  note: Joi.string().trim().max(1000).allow(""),
  removeComment: Joi.boolean(),
});

export const notificationsQuerySchema = Joi.object().keys({
  unread: Joi.boolean(),
  ...pageQuery,
});
