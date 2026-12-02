// Request validation for the logged-in user's profile (used by profile.routes.ts and the other routes listed there).
// Each schema describes one request body or query string; Joi rejects anything else with 400.
import Joi from "joi";
import { fullName, targetBand } from "../../shared/field-rules.ts";

export const profileUpdateSchema = Joi.object()
  .keys({
    fullName,
    targetBand,
  })
  .min(1);
