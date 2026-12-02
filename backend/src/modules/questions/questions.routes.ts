import express from "express";
import { authenticate, authorize } from "../../shared/middlewares/auth.ts";
import { validateBody, validateParams, validateQuery, schemas } from "../../shared/validator.ts";

import questionsController from "./questions.controller.ts";

const router = express.Router();

// The question bank is for authors only. Learners see questions inside quizzes, without answers.
router.use(authenticate, authorize("instructor", "admin"));

const questionId = validateParams(schemas.idSchema, "questionId");

router
  .route("/")
  .get(validateQuery(schemas.questionQuerySchema), questionsController.listQuestions)
  .post(validateBody(schemas.questionInputSchema), questionsController.createQuestion);

router
  .route("/:questionId")
  .get(questionId, questionsController.getQuestion)
  .patch(questionId, validateBody(schemas.questionUpdateSchema), questionsController.updateQuestion)
  .delete(questionId, questionsController.deleteQuestion);

export default router;
