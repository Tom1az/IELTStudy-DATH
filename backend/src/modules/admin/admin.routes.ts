// /api/v1/admin/*: admins only (router.use below).
import express from "express";
import { authenticate, authorize } from "../../shared/middlewares/auth.ts";
import { idSchema, validateBody, validateParams, validateQuery } from "../../shared/validator.ts";

import adminController from "./admin.controller.ts";
import coursesController from "../courses/courses.controller.ts";
import discussionController from "../community/discussion.controller.ts";
import lessonReviewController from "../lessons/lesson-review.controller.ts";
import { pageQuery } from "../../shared/pagination.ts";
import Joi from "joi";
import {
  adminUserUpdateSchema,
  adminUsersQuerySchema,
  auditQuerySchema,
  evaluationQuerySchema,
} from "./admin.schemas.ts";
import { reportListQuerySchema, reportUpdateSchema } from "../community/community.schemas.ts";
import { courseStatusQuerySchema } from "../courses/courses.schemas.ts";

const router = express.Router();

router.use(authenticate, authorize("admin"));

router.get("/users", validateQuery(adminUsersQuerySchema), adminController.listUsers);

router.patch(
  "/users/:userId",
  validateParams(idSchema, "userId"),
  validateBody(adminUserUpdateSchema),
  adminController.updateUserAccess,
);

// The review queue is `?status=pending_review`
router.get("/courses", validateQuery(courseStatusQuerySchema), coursesController.listAllCourses);

// Lessons added to approved courses, waiting for review
router.get(
  "/lessons",
  validateQuery(Joi.object().keys({ ...pageQuery })),
  lessonReviewController.listPendingLessons,
);

router.get("/stats", adminController.getStats);

router.get("/audit", validateQuery(auditQuerySchema), adminController.listAudit);

router.get(
  "/evaluation",
  validateQuery(evaluationQuerySchema),
  adminController.getRecommenderEvaluation,
);

// The moderation queue
router.get("/reports", validateQuery(reportListQuerySchema), discussionController.getReports);
router.patch(
  "/reports/:reportId",
  validateParams(idSchema, "reportId"),
  validateBody(reportUpdateSchema),
  discussionController.patchReport,
);

export default router;
