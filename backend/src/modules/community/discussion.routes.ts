// /api/v1/comments/:id (edit, remove) and POST /api/v1/reports. Listing and posting comments
// lives under /lessons/:lessonId/comments (lessons.routes.ts).
import express from "express";
import { authenticate } from "../../shared/middlewares/auth.ts";
import { idSchema, validateBody, validateParams } from "../../shared/validator.ts";

import discussionController from "./discussion.controller.ts";
import { commentUpdateSchema, reportInputSchema } from "./community.schemas.ts";

// PATCH / DELETE /comments/{commentId}. Listing and posting live under /lessons/{lessonId}/comments
// (modules/lessons/lessons.routes.ts); who may do what is checked in services/comments.ts.
const commentsRouter = express.Router();
commentsRouter.use(authenticate);
const commentId = validateParams(idSchema, "commentId");
commentsRouter
  .route("/:commentId")
  .patch(commentId, validateBody(commentUpdateSchema), discussionController.patchComment)
  .delete(commentId, discussionController.deleteComment);

// POST /reports: any logged-in user
const reportsRouter = express.Router();
reportsRouter.post(
  "/",
  authenticate,
  validateBody(reportInputSchema),
  discussionController.postReport,
);

export { commentsRouter, reportsRouter };
