// /api/v1/skills
import express from "express";
import { optionalAuthenticate } from "../../shared/middlewares/auth.ts";
import { validateQuery } from "../../shared/validator.ts";

import skillsController from "./skills.controller.ts";
import { skillQuerySchema } from "./skills.schemas.ts";

const router = express.Router();

// Every role, and guests browsing the catalog, may read the taxonomy
router.get("/", optionalAuthenticate, validateQuery(skillQuerySchema), skillsController.listSkills);

export default router;
