// /api/v1/courses/*. Lessons of a course are created here too (POST /courses/:id/lessons).
import express from "express";
import { authenticate, authorize, optionalAuthenticate } from "../../shared/middlewares/auth.ts";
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

const courseId = validateParams(idSchema, "courseId");

// The public catalog: guests may browse approved courses and their lesson outlines. A logged-in
// caller is still identified (enrolment flags, their own drafts). Enrolling, lesson content and
// quizzes need an account.
router.get(
  "/",
  optionalAuthenticate,
  validateQuery(catalogQuerySchema),
  coursesController.listCatalog,
);
router.get("/:courseId", optionalAuthenticate, courseId, coursesController.getCourse);
router.get("/:courseId/lessons", optionalAuthenticate, courseId, lessonsController.listLessons);

// Every other course route needs a logged-in user. Ownership ("only the course's instructor")
// is checked in the controllers.
router.use(authenticate);

router.post(
  "/",
  authorize("instructor"),
  validateBody(courseInputSchema),
  coursesController.createCourse,
);

router
  .route("/:courseId")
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

// Lessons are created under their course (listing them is public, above)
router.post(
  "/:courseId/lessons",
  authorize("instructor"),
  courseId,
  validateBody(lessonInputSchema),
  lessonsController.createLesson,
);

export default router;
