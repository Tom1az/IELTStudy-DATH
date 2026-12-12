// /api/v1/lessons/*
import express from "express";
import { authenticate, authorize } from "../../shared/middlewares/auth.ts";
import { idSchema, validateBody, validateParams, validateQuery } from "../../shared/validator.ts";

import discussionController from "../community/discussion.controller.ts";
import lessonsController from "./lessons.controller.ts";
import lessonReviewController from "./lesson-review.controller.ts";
import { approveInputSchema, rejectInputSchema } from "../courses/courses.schemas.ts";
import { commentInputSchema, commentListQuerySchema } from "../community/community.schemas.ts";
import { lessonUpdateSchema, progressInputSchema } from "./lessons.schemas.ts";

const router = express.Router();

router.use(authenticate);

const lessonId = validateParams(idSchema, "lessonId");

router
  .route("/:lessonId")
  .get(lessonId, lessonsController.getLesson)
  .patch(
    authorize("instructor"),
    lessonId,
    validateBody(lessonUpdateSchema),
    lessonsController.updateLesson,
  )
  .delete(authorize("instructor"), lessonId, lessonsController.deleteLesson);

// Review of a lesson in an approved course: the owner submits it (unpublishing a live one first
// to change it), an admin decides
router.post(
  "/:lessonId/submit",
  authorize("instructor"),
  lessonId,
  lessonReviewController.submitLesson,
);
router.post(
  "/:lessonId/withdraw",
  authorize("instructor"),
  lessonId,
  lessonReviewController.withdrawLesson,
);
router.post(
  "/:lessonId/unpublish",
  authorize("instructor"),
  lessonId,
  lessonReviewController.unpublishLesson,
);
router.post(
  "/:lessonId/approve",
  authorize("admin"),
  lessonId,
  validateBody(approveInputSchema),
  lessonReviewController.approveLesson,
);
router.post(
  "/:lessonId/reject",
  authorize("admin"),
  lessonId,
  validateBody(rejectInputSchema),
  lessonReviewController.rejectLesson,
);

router.put(
  "/:lessonId/progress",
  authorize("learner"),
  lessonId,
  validateBody(progressInputSchema),
  lessonsController.setLessonProgress,
);

// The lesson's discussion: whoever may open the lesson (modules/community/comments.service.ts)
router
  .route("/:lessonId/comments")
  .get(
    validateParams(idSchema, "lessonId"),
    validateQuery(commentListQuerySchema),
    discussionController.listLessonComments,
  )
  .post(
    validateParams(idSchema, "lessonId"),
    validateBody(commentInputSchema),
    discussionController.postLessonComment,
  );

export default router;
