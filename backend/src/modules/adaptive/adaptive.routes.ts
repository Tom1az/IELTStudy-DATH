// Every adaptive endpoint, in one place. All of them are for learners.
//
// Mounted at /api/v1 in app.ts, so the paths below are full paths. It is mounted BEFORE the /me
// and /courses routers: a request such as GET /me/mastery is answered here first. There is no
// `router.use(authenticate)`: on the /api/v1 prefix that would also demand a token on /auth/login,
// so each route lists its own middleware.
import express from "express";
import { authenticate, authorize } from "../../shared/middlewares/auth.ts";
import { idSchema, validateParams, validateQuery } from "../../shared/validator.ts";
import adaptiveController from "./adaptive.controller.ts";
import { masteryHistoryQuerySchema } from "./adaptive.schemas.ts";

const router = express.Router();
const learnerOnly = [authenticate, authorize("learner")];

router.get("/me/mastery", ...learnerOnly, adaptiveController.getMyMastery);
router.get(
  "/me/mastery/history",
  ...learnerOnly,
  validateQuery(masteryHistoryQuerySchema),
  adaptiveController.getMyMasteryHistory,
);

router.get("/recommendations", ...learnerOnly, adaptiveController.getRecommendations);
router.post(
  "/recommendations/:recommendationId/click",
  ...learnerOnly,
  validateParams(idSchema, "recommendationId"),
  adaptiveController.clickRecommendation,
);

router.get("/progress/me", ...learnerOnly, adaptiveController.getMyProgress);

router.get(
  "/courses/:courseId/gates",
  ...learnerOnly,
  validateParams(idSchema, "courseId"),
  adaptiveController.getCourseGates,
);

export default router;
