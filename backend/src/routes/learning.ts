import express from "express";
import { authenticate, authorize } from "../middlewares/auth.ts";

import learningController from "../controllers/learning.ts";

// GET /progress/me (learners only). Mastery and recommendations are in routes/adaptive.ts,
// GET /courses/{id}/gates in routes/courses.ts.
const progressRouter = express.Router();
progressRouter.get("/me", authenticate, authorize("learner"), learningController.getMyProgress);

export { progressRouter };
