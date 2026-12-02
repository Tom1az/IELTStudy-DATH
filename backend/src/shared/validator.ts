// Express middleware that checks a request against a Joi schema and answers 400 with one
// message per invalid field. The schemas themselves live in each module (*.schemas.ts).
import Joi from "joi";
import type { NextFunction, Request, Response } from "express";

// The contract's 400 shape: `{ error: { message, details } }`, one detail per invalid field.
// `abortEarly: false` makes Joi report every invalid field, not just the first one.
const sendValidationError = (res: Response, error: Joi.ValidationError) => {
  return res.status(400).json({
    error: {
      message: "Validation failed",
      details: error.details.map((detail) => detail.message),
    },
  });
};

const validateBody = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction) => {
    // Express 5 leaves req.body undefined when the request has no body (e.g. an approve without
    // feedback). Validating {} instead still rejects missing required fields.
    const { error, value } = schema.validate(req.body ?? {}, { abortEarly: false });

    if (error) return sendValidationError(res, error);

    req.value ??= {};
    req.value.body = value;
    next();
  };
};

// Query strings like `?status=pending_review`. Express 5 makes `req.query` read-only, so the
// validated copy goes in `req.value.query`.
const validateQuery = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const { error, value } = schema.validate(req.query, { abortEarly: false });

    if (error) return sendValidationError(res, error);

    req.value ??= {};
    req.value.query = value;
    next();
  };
};

const validateParams = (schema: Joi.ObjectSchema, field: string) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const { error, value } = schema.validate({ param: req.params[field] }, { abortEarly: false });

    if (error) return sendValidationError(res, error);

    req.value ??= {};
    req.value.params ??= {};
    req.value.params[field] = value.param;
    next();
  };
};

// A positive integer id in the URL, e.g. /courses/:courseId
export const idSchema = Joi.object().keys({
  param: Joi.number().integer().positive().required(),
});

export { validateBody, validateParams, validateQuery };
