// Request validation for the adaptive endpoints (adaptive.routes.ts)
import Joi from "joi";

export const masteryHistoryQuerySchema = Joi.object().keys({
  skillId: Joi.number().integer().positive(),
});
