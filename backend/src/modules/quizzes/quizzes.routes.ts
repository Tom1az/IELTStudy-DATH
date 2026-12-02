// /api/v1/quizzes/*
import express from "express";
import { authenticate, authorize } from "../../shared/middlewares/auth.ts";
import { idSchema, validateBody, validateParams } from "../../shared/validator.ts";

import attemptsController from "../attempts/attempts.controller.ts";
import quizzesController from "./quizzes.controller.ts";
import { quizInputSchema, quizUpdateSchema } from "./quizzes.schemas.ts";

const router = express.Router();

// Everyone may read a quiz (the controller picks the author or learner view).
// Only instructors and admins write them; ownership is checked in the controller.
router.use(authenticate);

const quizId = validateParams(idSchema, "quizId");

router.post(
  "/",
  authorize("instructor", "admin"),
  validateBody(quizInputSchema),
  quizzesController.createQuiz,
);

router
  .route("/:quizId")
  .get(quizId, quizzesController.getQuiz)
  .patch(
    authorize("instructor", "admin"),
    quizId,
    validateBody(quizUpdateSchema),
    quizzesController.updateQuiz,
  )
  .delete(authorize("instructor", "admin"), quizId, quizzesController.deleteQuiz);

// Only learners take quizzes
router.post("/:quizId/attempts", authorize("learner"), quizId, attemptsController.startAttempt);

export default router;
