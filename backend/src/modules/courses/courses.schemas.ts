// Request validation for courses, the catalog and the review flow (used by courses.routes.ts and the other routes listed there).
// Each schema describes one request body or query string; Joi rejects anything else with 400.
import Joi from "joi";
import {
  courseLevel,
  courseStatus,
  courseTitle,
  courseDescription,
  feedback,
} from "../../shared/field-rules.ts";
import { pageQuery, searchQuery } from "../../shared/pagination.ts";

export const courseInputSchema = Joi.object().keys({
  title: courseTitle.required(),
  description: courseDescription,
  targetLevel: courseLevel.required(),
});

export const courseUpdateSchema = Joi.object()
  .keys({
    title: courseTitle,
    description: courseDescription,
    targetLevel: courseLevel,
  })
  .min(1);

export const approveInputSchema = Joi.object().keys({
  feedback: feedback.allow(""),
});

export const rejectInputSchema = Joi.object().keys({
  feedback: feedback.min(1).required(),
});

export const catalogQuerySchema = Joi.object().keys({
  level: courseLevel,
  ...searchQuery,
  ...pageQuery,
});

export const courseStatusQuerySchema = Joi.object().keys({
  status: courseStatus,
  ...searchQuery,
  ...pageQuery,
});
