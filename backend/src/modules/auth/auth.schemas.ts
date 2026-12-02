// Request validation for registration, login and password reset (used by auth.routes.ts and the other routes listed there).
// Each schema describes one request body or query string; Joi rejects anything else with 400.
import Joi from "joi";
import { email, fullName } from "../../shared/field-rules.ts";

export const registerSchema = Joi.object().keys({
  email: email.max(255).required(),
  fullName: fullName.required(),
  // bcrypt ignores everything after the first 72 bytes, so longer passwords are rejected.
  // "utf8" makes Joi count bytes instead of characters (an accented letter is 2 bytes).
  password: Joi.string().min(8).max(72, "utf8").required(),
});

export const loginSchema = Joi.object().keys({
  email: email.required(),
  password: Joi.string().required(),
});

export const forgotPasswordSchema = Joi.object().keys({
  email: email.required(),
});

export const resetPasswordSchema = Joi.object().keys({
  token: Joi.string().trim().min(1).max(200).required(),
  password: Joi.string().min(8).max(72, "utf8").required(),
});
