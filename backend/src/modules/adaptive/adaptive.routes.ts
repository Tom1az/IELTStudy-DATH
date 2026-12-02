import express from "express";
import Joi from "joi";
import { authenticate, authorize } from "../../shared/middlewares/auth.ts";
import { validateParams, validateQuery, schemas } from "../../shared/validator.ts";

import adaptiveController from "./adaptive.controller.ts";

// Mounted at /api/v1 in app.ts, BEFORE the /me and /courses routers (see the note there).
// Do not add `router.use(authenticate)` here: this router sits on the whole /api/v1 prefix, so
// that would also demand a token on /auth/login. Each route lists its own middleware instead.
const router = express.Router();

const historyQuerySchema = Joi.object().keys({
  skillId: Joi.number().integer().positive(),
});

router.get("/me/mastery", authenticate, authorize("learner"), adaptiveController.getMyMastery);

router.get(
  "/me/mastery/history",
  authenticate,
  authorize("learner"),
  validateQuery(historyQuerySchema),
  adaptiveController.getMyMasteryHistory,
);

router.get(
  "/recommendations",
  authenticate,
  authorize("learner"),
  adaptiveController.getRecommendations,
);

router.post(
  "/recommendations/:recommendationId/click",
  authenticate,
  authorize("learner"),
  validateParams(schemas.idSchema, "recommendationId"),
  adaptiveController.clickRecommendation,
);

export default router;
