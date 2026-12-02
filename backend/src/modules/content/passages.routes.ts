// /api/v1/passages/*
import express from "express";
import { authenticate, authorize } from "../../shared/middlewares/auth.ts";
import { idSchema, validateBody, validateParams } from "../../shared/validator.ts";

import passagesController from "./passages.controller.ts";
import { passageInputSchema, passageUpdateSchema } from "./content.schemas.ts";

const router = express.Router();

// Learners never call these: they see passages inside lessons and quizzes
router.use(authenticate, authorize("instructor", "admin"));

const passageId = validateParams(idSchema, "passageId");

router.post("/", validateBody(passageInputSchema), passagesController.createPassage);

router
  .route("/:passageId")
  .get(passageId, passagesController.getPassage)
  .patch(passageId, validateBody(passageUpdateSchema), passagesController.updatePassage)
  .delete(passageId, passagesController.deletePassage);

export default router;
