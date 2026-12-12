// Request validation for instructor grading (used by grading.routes.ts and the other routes listed there).
// Each schema describes one request body or query string; Joi rejects anything else with 400.
import Joi from "joi";

export const submissionsQuerySchema = Joi.object().keys({
  courseId: Joi.number().integer().positive(),
  quizId: Joi.number().integer().positive(),
});

export const feedbackInputSchema = Joi.object().keys({
  comment: Joi.string().trim().max(5000).allow("").required(),
  totalScore: Joi.number().integer().min(0).allow(null),
});
