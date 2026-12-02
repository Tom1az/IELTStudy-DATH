import express from "express";
import { authenticate, authorize } from "../../shared/middlewares/auth.ts";
import { validateBody, schemas } from "../../shared/validator.ts";

import uploadsController from "./uploads.controller.ts";

const router = express.Router();

// Only content authors upload media
router.use(authenticate, authorize("instructor", "admin"));

router.post("/", validateBody(schemas.uploadRequestSchema), uploadsController.createUpload);

export default router;
