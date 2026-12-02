import express from "express";
import { authenticate, authorize } from "../../shared/middlewares/auth.ts";

import learningController from "./learning.controller.ts";

// GET /progress/me (learners only). Mastery and recommendations are in modules/adaptive/adaptive.routes.ts,
// GET /courses/{id}/gates in routes/courses.ts.
const progressRouter = express.Router();
progressRouter.get("/me", authenticate, authorize("learner"), learningController.getMyProgress);

export { progressRouter };
