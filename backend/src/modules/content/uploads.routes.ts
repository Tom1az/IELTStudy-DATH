// /api/v1/uploads: instructors only.
import express from "express";
import { authenticate, authorize } from "../../shared/middlewares/auth.ts";
import { validateBody } from "../../shared/validator.ts";

import uploadsController from "./uploads.controller.ts";
import { uploadRequestSchema } from "./content.schemas.ts";

const router = express.Router();

// Only content authors upload media
router.use(authenticate, authorize("instructor", "admin"));

router.post("/", validateBody(uploadRequestSchema), uploadsController.createUpload);

export default router;
