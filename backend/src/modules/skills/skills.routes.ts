import express from "express";
import { authenticate } from "../../shared/middlewares/auth.ts";
import { validateQuery, schemas } from "../../shared/validator.ts";

import skillsController from "./skills.controller.ts";

const router = express.Router();

// Every role may read the taxonomy
router.get("/", authenticate, validateQuery(schemas.skillQuerySchema), skillsController.listSkills);

export default router;
