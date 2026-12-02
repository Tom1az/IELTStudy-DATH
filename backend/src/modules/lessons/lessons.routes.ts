// /api/v1/lessons/*
import express from "express";
import { authenticate, authorize } from "../../shared/middlewares/auth.ts";
import { idSchema, validateBody, validateParams, validateQuery } from "../../shared/validator.ts";

import discussionController from "../community/discussion.controller.ts";
import lessonsController from "./lessons.controller.ts";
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
