// GET /api/v1/diagnostic: the 30-question placement quiz.
import express from "express";
import { authenticate, authorize } from "../../shared/middlewares/auth.ts";

import quizzesController from "./quizzes.controller.ts";

const router = express.Router();

router.get("/", authenticate, authorize("learner"), quizzesController.getDiagnostic);

export default router;
