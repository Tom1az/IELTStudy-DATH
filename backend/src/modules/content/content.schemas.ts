// Request validation for passages and file uploads (used by content.routes.ts and the other routes listed there).
// Each schema describes one request body or query string; Joi rejects anything else with 400.
import Joi from "joi";
import {
  mediaType,
  orderIndex,
  passageTitle,
  passageContent,
  mediaPath,
  uploadContentType,
} from "../../shared/field-rules.ts";

// The "reading text needs content, audio and video need mediaPath" rule is checked in
// modules/content/passages.controller.ts, because PATCH has to check it on the merged row.
export const passageInputSchema = Joi.object().keys({
  lessonId: Joi.number().integer().positive().allow(null),
  type: mediaType.required(),
  title: passageTitle,
  content: passageContent,
  mediaPath,
  orderIndex: orderIndex.default(0),
});

export const passageUpdateSchema = Joi.object()
  .keys({
    type: mediaType,
    title: passageTitle,
    content: passageContent,
    mediaPath,
    orderIndex,
  })
  .min(1);

export const uploadRequestSchema = Joi.object().keys({
  fileName: Joi.string().trim().min(1).max(255).required(),
  contentType: uploadContentType.required(),
});
