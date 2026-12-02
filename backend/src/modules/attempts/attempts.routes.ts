// /api/v1/attempts/*. Starting an attempt is POST /quizzes/:quizId/attempts (quizzes.routes.ts).
import express from "express";
import { authenticate, authorize } from "../../shared/middlewares/auth.ts";
import { idSchema, validateBody, validateParams } from "../../shared/validator.ts";

import attemptsController from "./attempts.controller.ts";
import gradingController from "../grading/grading.controller.ts";
import { draftAnswersSchema, submitAttemptSchema } from "./attempts.schemas.ts";

const router = express.Router();

// Learners read and submit their own attempts; admins may read anyone's.
// Starting an attempt is POST /quizzes/{quizId}/attempts (modules/quizzes/quizzes.routes.ts).
router.use(authenticate);

const attemptId = validateParams(idSchema, "attemptId");

router.get("/:attemptId", authorize("learner", "admin"), attemptId, attemptsController.getAttempt);

router.post(
  "/:attemptId/submit",
  authorize("learner"),
  attemptId,
  validateBody(submitAttemptSchema),
  attemptsController.submitMyAttempt,
);

// Autosave while the attempt is open
router
  .route("/:attemptId/answers")
  .get(authorize("learner"), attemptId, attemptsController.getMyDraftAnswers)
  .put(
    authorize("learner"),
    attemptId,
    validateBody(draftAnswersSchema),
    attemptsController.putDraftAnswers,
  );

router.get(
  "/:attemptId/feedback",
  authorize("learner", "admin"),
  attemptId,
  gradingController.getMyAttemptFeedback,
);

export default router;
