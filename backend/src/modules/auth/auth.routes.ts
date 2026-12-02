// /api/v1/auth/*: the only public routes. Login and password reset are rate limited.
import express from "express";
import {
  forgotPasswordLimiter,
  loginLimiter,
  resetPasswordLimiter,
} from "../../shared/middlewares/security.ts";
import { validateBody } from "../../shared/validator.ts";

import authController from "./auth.controller.ts";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "./auth.schemas.ts";

const router = express.Router();

// Public: the only routes that don't need a token
router.post("/register", validateBody(registerSchema), authController.register);
router.post("/login", loginLimiter, validateBody(loginSchema), authController.login);
router.post(
  "/forgot-password",
  forgotPasswordLimiter,
  validateBody(forgotPasswordSchema),
  authController.forgotPassword,
);
router.post(
  "/reset-password",
  resetPasswordLimiter,
  validateBody(resetPasswordSchema),
  authController.resetPassword,
);

export default router;
