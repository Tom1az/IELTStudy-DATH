// Request validation for taking a quiz: submit, autosave, history (used by attempts.routes.ts and the other routes listed there).
// Each schema describes one request body or query string; Joi rejects anything else with 400.
import Joi from "joi";
import { learnerAnswer } from "../../shared/field-rules.ts";
import { pageQuery } from "../../shared/pagination.ts";

// In the order the learner answered; skipped questions are left out
export const submitAttemptSchema = Joi.object().keys({
  responses: Joi.array()
    .items(
      Joi.object().keys({
        questionId: Joi.number().integer().positive().required(),
        answer: learnerAnswer.required(),
        responseTimeSeconds: Joi.number().min(0),
      }),
    )
    .max(200)
    .unique("questionId")
    .required(),
});

// Autosave: every answered question each time; remainingSeconds is accepted and ignored
export const draftAnswersSchema = Joi.object().keys({
  responses: Joi.array()
    .items(
      Joi.object().keys({
        questionId: Joi.number().integer().positive().required(),
        answer: learnerAnswer.required(),
      }),
    )
    .max(200)
    .unique("questionId")
    .required(),
  remainingSeconds: Joi.number().allow(null),
  clientSeq: Joi.number().integer().min(0),
});

export const myAttemptsQuerySchema = Joi.object().keys({
  quizId: Joi.number().integer().positive(),
  status: Joi.string().valid("in_progress", "completed"),
  ...pageQuery,
});
