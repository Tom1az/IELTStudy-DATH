// Request validation for quizzes (used by quizzes.routes.ts and the other routes listed there).
// Each schema describes one request body or query string; Joi rejects anything else with 400.
import Joi from "joi";
import {
  quizKind,
  quizTitle,
  quizDescription,
  timeLimitSeconds,
  questionIds,
} from "../../shared/field-rules.ts";

// Which kinds need a lessonId (lesson and practice) is checked in modules/quizzes/quizzes.controller.ts
export const quizInputSchema = Joi.object().keys({
  kind: quizKind.required(),
  lessonId: Joi.number().integer().positive().allow(null),
  title: quizTitle.required(),
  description: quizDescription,
  timeLimitSeconds,
  questionIds: questionIds.required(),
});

export const quizUpdateSchema = Joi.object()
  .keys({
    title: quizTitle,
    description: quizDescription,
    timeLimitSeconds,
    questionIds,
  })
  .min(1);
