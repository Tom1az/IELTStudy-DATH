// /api/v1/skills
import express from "express";
import { authenticate } from "../../shared/middlewares/auth.ts";
import { validateQuery } from "../../shared/validator.ts";

import skillsController from "./skills.controller.ts";
import { skillQuerySchema } from "./skills.schemas.ts";

const router = express.Router();

// Every role may read the taxonomy
router.get("/", authenticate, validateQuery(skillQuerySchema), skillsController.listSkills);

export default router;
