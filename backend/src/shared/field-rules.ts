// Rules for single fields, shared by the request schemas of every module (modules/*/*.schemas.ts).
// The enum values and length limits are the same as the columns in prisma/schema.prisma.
import Joi from "joi";

// Emails are stored lowercase, so "Alice@x.com" and "alice@x.com" are the same account
export const email = Joi.string().trim().lowercase().email();
export const fullName = Joi.string().trim().min(3).max(30);
// IELTS bands go from 0 to 9 in steps of 0.5. null clears the target.
export const targetBand = Joi.number().min(0).max(9).multiple(0.5).allow(null);

// Enum values, the same as schema.prisma
export const userRole = Joi.string().valid("learner", "instructor", "admin");
export const courseLevel = Joi.string().valid("beginner", "intermediate", "advanced");
export const courseStatus = Joi.string().valid(
  "draft",
  "pending_review",
  "approved",
  "rejected",
  "archived",
);
export const lessonKind = Joi.string().valid("core", "remedial");
export const mediaType = Joi.string().valid("reading_text", "listening_audio", "video");
export const skillCategory = Joi.string().valid("listening", "reading", "writing", "speaking");

export const courseTitle = Joi.string().trim().min(3).max(255);
export const courseDescription = Joi.string().trim().max(5000).allow(null, "");
export const feedback = Joi.string().trim().max(5000);

export const lessonTitle = Joi.string().trim().min(3).max(255);
export const lessonContent = Joi.string().max(50000).allow(null, "");
export const orderIndex = Joi.number().integer().min(0);
// Skill tags on a lesson or a question: at least one, and no skill twice
export const skillWeights = Joi.array()
  .items(
    Joi.object().keys({
      skillId: Joi.number().integer().positive().required(),
      weight: Joi.number().greater(0).max(1).required(),
    }),
  )
  .min(1)
  .unique("skillId");

export const questionType = Joi.string().valid(
  "multiple_choice",
  "true_false_not_given",
  "gap_fill",
  "matching",
  "error_identification",
);
export const questionText = Joi.string().trim().min(1).max(2000);
export const explanation = Joi.string().trim().max(2000).allow(null, "");
export const difficulty = Joi.number().integer().min(1).max(5);
// The general shape of options and answerKey. Which shape goes with which question type
// (the JSONB table in docs/ERD.md) is checked in modules/questions/questions.service.ts, because PATCH has to
// check it on the merged question.
export const choiceOption = Joi.object().keys({
  id: Joi.string().trim().min(1).max(20).required(),
  text: Joi.string().trim().min(1).max(1000).required(),
});
export const questionOptions = Joi.alternatives()
  .try(
    Joi.array().items(choiceOption),
    Joi.object().keys({
      items: Joi.array().items(choiceOption).min(1).required(),
      choices: Joi.array().items(choiceOption).min(1).required(),
    }),
  )
  .allow(null);
export const answerText = Joi.string().trim().min(1).max(500);
export const answerKey = Joi.alternatives().try(
  answerText,
  Joi.array().items(answerText).min(1),
  Joi.object().pattern(Joi.string(), answerText),
);

// A learner's answer (the contract's Answer): a string, or for matching an object of
// item id -> choice id. Which one fits the question type is checked in services/grading.ts.
export const learnerAnswer = Joi.alternatives().try(
  answerText,
  Joi.object().pattern(Joi.string(), answerText),
);

export const quizKind = Joi.string().valid("diagnostic", "lesson", "practice");
export const quizTitle = Joi.string().trim().min(3).max(255);
export const quizDescription = Joi.string().trim().max(5000).allow(null, "");
export const timeLimitSeconds = Joi.number().integer().min(1).allow(null);
// The quiz's questions in the order learners will see them, each at most once
export const questionIds = Joi.array().items(Joi.number().integer().positive()).min(1).unique();

export const passageTitle = Joi.string().trim().max(255).allow(null, "");
export const passageContent = Joi.string().max(50000).allow(null);
export const mediaPath = Joi.string().trim().max(1024).allow(null);
// File types instructors may upload: audio, video and images (the contract's UploadRequest)
export const uploadContentType = Joi.string().valid(
  "audio/mpeg",
  "audio/mp4",
  "audio/wav",
  "video/mp4",
  "video/webm",
  "image/png",
  "image/jpeg",
);
