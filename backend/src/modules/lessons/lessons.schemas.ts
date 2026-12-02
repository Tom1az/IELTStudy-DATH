// Request validation for lessons and lesson progress (used by lessons.routes.ts and the other routes listed there).
// Each schema describes one request body or query string; Joi rejects anything else with 400.
import Joi from "joi";
import {
  lessonKind,
  lessonTitle,
  lessonContent,
  orderIndex,
  skillWeights,
} from "../../shared/field-rules.ts";

export const lessonInputSchema = Joi.object().keys({
  title: lessonTitle.required(),
  content: lessonContent,
  kind: lessonKind.required(),
  orderIndex: orderIndex.required(),
  skills: skillWeights.required(),
});

export const lessonUpdateSchema = Joi.object()
  .keys({
    title: lessonTitle,
    content: lessonContent,
    kind: lessonKind,
    orderIndex,
    skills: skillWeights,
  })
  .min(1);

export const progressInputSchema = Joi.object().keys({
  status: Joi.string().valid("in_progress", "completed").required(),
});
