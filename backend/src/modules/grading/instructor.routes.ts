// /api/v1/instructor/*: instructors only.
import express from "express";
import { authenticate, authorize } from "../../shared/middlewares/auth.ts";
import { idSchema, validateBody, validateParams, validateQuery } from "../../shared/validator.ts";

import discussionController from "../community/discussion.controller.ts";
import { discussionInboxQuerySchema } from "../community/community.schemas.ts";
import coursesController from "../courses/courses.controller.ts";
import gradingController from "./grading.controller.ts";
import { feedbackInputSchema, submissionsQuerySchema } from "./grading.schemas.ts";

const router = express.Router();

router.use(authenticate, authorize("instructor"));

router.get("/courses", coursesController.listMyCourses);

// Grading: submitted attempts on my quizzes, my feedback, my learners
const attemptId = validateParams(idSchema, "attemptId");
router.get(
  "/submissions",
  validateQuery(submissionsQuerySchema),
  gradingController.listMySubmissions,
);
router.get("/submissions/:attemptId", attemptId, gradingController.getSubmission);
router.put(
  "/submissions/:attemptId/feedback",
  attemptId,
  validateBody(feedbackInputSchema),
  gradingController.putFeedback,
);
router.get("/learners", gradingController.listLearners);

// Comments on my lessons, to answer from the studio
router.get(
  "/discussions",
  validateQuery(discussionInboxQuerySchema),
  discussionController.listMyDiscussions,
);

export default router;
