// /api/v1/courses/*. Lessons of a course are created here too (POST /courses/:id/lessons).
import express from "express";
import { authenticate, authorize } from "../../shared/middlewares/auth.ts";
import { idSchema, validateBody, validateParams, validateQuery } from "../../shared/validator.ts";

import coursesController from "./courses.controller.ts";
import lessonsController from "../lessons/lessons.controller.ts";
import {
  approveInputSchema,
  catalogQuerySchema,
  courseInputSchema,
  courseUpdateSchema,
  rejectInputSchema,
} from "./courses.schemas.ts";
import { lessonInputSchema } from "../lessons/lessons.schemas.ts";

const router = express.Router();

// Every course route needs a logged-in user. Ownership ("only the course's instructor")
// is checked in the controllers.
router.use(authenticate);

const courseId = validateParams(idSchema, "courseId");

router
  .route("/")
  .get(validateQuery(catalogQuerySchema), coursesController.listCatalog)
  .post(authorize("instructor"), validateBody(courseInputSchema), coursesController.createCourse);

router
  .route("/:courseId")
  .get(courseId, coursesController.getCourse)
  .patch(
    authorize("instructor"),
    courseId,
    validateBody(courseUpdateSchema),
    coursesController.updateCourse,
  )
  .delete(authorize("instructor"), courseId, coursesController.deleteCourse);

// The review flow: draft -> pending_review -> approved | rejected
router.post("/:courseId/submit", authorize("instructor"), courseId, coursesController.submitCourse);
router.post(
  "/:courseId/withdraw",
  authorize("instructor"),
  courseId,
  coursesController.withdrawCourse,
);
router.post(
  "/:courseId/approve",
  authorize("admin"),
  courseId,
  validateBody(approveInputSchema),
  coursesController.approveCourse,
);
router.post(
  "/:courseId/reject",
  authorize("admin"),
  courseId,
  validateBody(rejectInputSchema),
  coursesController.rejectCourse,
);
router.post(
  "/:courseId/archive",
  authorize("instructor", "admin"),
  courseId,
  coursesController.archiveCourse,
);
router.post("/:courseId/enroll", authorize("learner"), courseId, coursesController.enrollInCourse);
router.delete("/:courseId/enroll", authorize("learner"), courseId, coursesController.leaveCourse);

// Lessons are listed and created under their course
router
  .route("/:courseId/lessons")
  .get(courseId, lessonsController.listLessons)
  .post(
    authorize("instructor"),
    courseId,
    validateBody(lessonInputSchema),
    lessonsController.createLesson,
  );

export default router;
