// /api/v1/me/*: my profile, enrolments, attempt history and notifications.
// (/me/mastery is in adaptive.routes.ts.)
import express from "express";
import { authenticate, authorize } from "../../shared/middlewares/auth.ts";
import { idSchema, validateBody, validateParams, validateQuery } from "../../shared/validator.ts";

import attemptsController from "../attempts/attempts.controller.ts";
import meController from "./me.controller.ts";
import notificationsController from "../community/notifications.controller.ts";
import { myAttemptsQuerySchema } from "../attempts/attempts.schemas.ts";
import { notificationsQuerySchema } from "../community/community.schemas.ts";
import { profileUpdateSchema } from "./profile.schemas.ts";

const router = express.Router();

// Every role may read and edit their own profile, so only `authenticate` is needed
router.use(authenticate);

router
  .route("/")
  .get(meController.getMe)
  .patch(validateBody(profileUpdateSchema), meController.updateMe);

// Only learners enroll in courses
router.get("/enrollments", authorize("learner"), meController.listMyEnrollments);

// Only learners take quizzes
router.get(
  "/attempts",
  authorize("learner"),
  validateQuery(myAttemptsQuerySchema),
  attemptsController.listMyAttempts,
);

// Every role gets notifications
router.get(
  "/notifications",
  validateQuery(notificationsQuerySchema),
  notificationsController.listMine,
);
// Before the `/:notificationId` route, so "read-all" is never read as an id
router.post("/notifications/read-all", notificationsController.markEveryRead);
router.patch(
  "/notifications/:notificationId/read",
  validateParams(idSchema, "notificationId"),
  notificationsController.markOneRead,
);

export default router;
