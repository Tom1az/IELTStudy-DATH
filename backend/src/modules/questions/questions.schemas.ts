// Request validation for the question bank (used by questions.routes.ts and the other routes listed there).
// Each schema describes one request body or query string; Joi rejects anything else with 400.
import Joi from "joi";
import {
  skillWeights,
  questionType,
  questionText,
  explanation,
  difficulty,
  questionOptions,
  answerKey,
} from "../../shared/field-rules.ts";

export const questionInputSchema = Joi.object().keys({
  passageId: Joi.number().integer().positive().allow(null),
  questionType: questionType.required(),
  questionText: questionText.required(),
  options: questionOptions,
  answerKey: answerKey.required(),
  explanation,
  difficulty: difficulty.default(3),
  // The question's Q-matrix row. "Weights add up to 1" is checked in modules/questions/questions.service.ts,
  // so the message can show the sum.
  skills: skillWeights.required(),
});

export const questionUpdateSchema = Joi.object()
  .keys({
    passageId: Joi.number().integer().positive().allow(null),
    questionType,
    questionText,
    options: questionOptions,
    answerKey,
    explanation,
    difficulty,
    skills: skillWeights,
  })
  .min(1);

export const questionQuerySchema = Joi.object().keys({
  skillId: Joi.number().integer().positive(),
  passageId: Joi.number().integer().positive(),
  type: questionType,
});
