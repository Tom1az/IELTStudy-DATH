import express from "express";
import { authenticate, authorize } from "../../shared/middlewares/auth.ts";
import { validateBody, validateParams, validateQuery, schemas } from "../../shared/validator.ts";

import attemptsController from "../attempts/attempts.controller.ts";
import meController from "./me.controller.ts";
import notificationsController from "../community/notifications.controller.ts";

const router = express.Router();

// Every role may read and edit their own profile, so only `authenticate` is needed
router.use(authenticate);

router
  .route("/")
  .get(meController.getMe)
  .patch(validateBody(schemas.profileUpdateSchema), meController.updateMe);

// Only learners enroll in courses
router.get("/enrollments", authorize("learner"), meController.listMyEnrollments);

// Only learners take quizzes
router.get(
  "/attempts",
  authorize("learner"),
  validateQuery(schemas.myAttemptsQuerySchema),
  attemptsController.listMyAttempts,
);

// Every role gets notifications
router.get(
  "/notifications",
  validateQuery(schemas.notificationsQuerySchema),
  notificationsController.listMine,
);
// Before the `/:notificationId` route, so "read-all" is never read as an id
router.post("/notifications/read-all", notificationsController.markEveryRead);
router.patch(
  "/notifications/:notificationId/read",
  validateParams(schemas.idSchema, "notificationId"),
  notificationsController.markOneRead,
);

export default router;
