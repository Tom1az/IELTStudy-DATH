import express from "express";
import { authenticate, authorize } from "../../shared/middlewares/auth.ts";
import { validateBody, validateParams, validateQuery, schemas } from "../../shared/validator.ts";

import coursesController from "../courses/courses.controller.ts";
import gradingController from "./grading.controller.ts";

const router = express.Router();

router.use(authenticate, authorize("instructor"));

router.get("/courses", coursesController.listMyCourses);

// Grading: submitted attempts on my quizzes, my feedback, my learners
const attemptId = validateParams(schemas.idSchema, "attemptId");
router.get(
  "/submissions",
  validateQuery(schemas.submissionsQuerySchema),
  gradingController.listMySubmissions,
);
router.get("/submissions/:attemptId", attemptId, gradingController.getSubmission);
router.put(
  "/submissions/:attemptId/feedback",
  attemptId,
  validateBody(schemas.feedbackInputSchema),
  gradingController.putFeedback,
);
router.get("/learners", gradingController.listLearners);

export default router;
