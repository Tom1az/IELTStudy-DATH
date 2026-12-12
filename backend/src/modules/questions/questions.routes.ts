// /api/v1/questions/*: instructors and admins.
import express from "express";
import { authenticate, authorize } from "../../shared/middlewares/auth.ts";
import { idSchema, validateBody, validateParams, validateQuery } from "../../shared/validator.ts";

import questionsController from "./questions.controller.ts";
import {
  questionInputSchema,
  questionQuerySchema,
  questionUpdateSchema,
} from "./questions.schemas.ts";

const router = express.Router();

// The question bank is for authors only. Learners see questions inside quizzes, without answers.
router.use(authenticate, authorize("instructor", "admin"));

const questionId = validateParams(idSchema, "questionId");

router
  .route("/")
  .get(validateQuery(questionQuerySchema), questionsController.listQuestions)
  .post(validateBody(questionInputSchema), questionsController.createQuestion);

router
  .route("/:questionId")
  .get(questionId, questionsController.getQuestion)
  .patch(questionId, validateBody(questionUpdateSchema), questionsController.updateQuestion)
  .delete(questionId, questionsController.deleteQuestion);

export default router;
