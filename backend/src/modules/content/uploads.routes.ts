// /api/v1/uploads: instructors only.
import express from "express";
import { authenticate, authorize } from "../../shared/middlewares/auth.ts";
import { validateBody } from "../../shared/validator.ts";

import uploadsController from "./uploads.controller.ts";
import { localStorageAllowed, localUploadDir } from "./local-storage.ts";
import { uploadRequestSchema } from "./content.schemas.ts";

const router = express.Router();

// Local development without Supabase (local-storage.ts): the browser PUTs the file to the signed
// URL POST /uploads gave it (the token in the URL is the permission), and media is read back from
// /files. Neither exists in production.
if (localStorageAllowed()) {
  router.put("/local", uploadsController.receiveLocalUpload);
  router.use(
    "/files",
    express.static(localUploadDir(), { fallthrough: false, index: false, dotfiles: "deny" }),
  );
}

// Only content authors upload media
router.use(authenticate, authorize("instructor", "admin"));

router.post("/", validateBody(uploadRequestSchema), uploadsController.createUpload);

export default router;
