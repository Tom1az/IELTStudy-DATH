// Request validation for the skill taxonomy (used by skills.routes.ts and the other routes listed there).
// Each schema describes one request body or query string; Joi rejects anything else with 400.
import Joi from "joi";
import { skillCategory } from "../../shared/field-rules.ts";

export const skillQuerySchema = Joi.object().keys({
  category: skillCategory,
});
