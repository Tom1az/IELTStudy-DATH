// The Express application: middleware, then every module's routes, then the error handlers.
// server.ts starts it; the tests import it directly (supertest), without opening a port.
//
// How a request flows:  route (modules/*/*.routes.ts)
//                       → authenticate / authorize (shared/middlewares/auth.ts)
//                       → validate the input with Joi (modules/*/*.schemas.ts)
//                       → controller (*.controller.ts: reads the request, sends the response)
//                       → service (*.service.ts: the business rules and database queries)
// A service throws httpError(status, message) to answer with an error; the handler at the
// bottom of this file turns it into { error: { message } }.
import fs from "node:fs";
import express, { type NextFunction, type Request, type Response } from "express";
import logger from "morgan";
import swaggerUi from "swagger-ui-express";
import YAML from "yaml";

import packageJson from "../package.json" with { type: "json" };
import { db } from "./prisma/db.ts";
import { httpError } from "./shared/http-error.ts";
import type { HttpError } from "./shared/http-error.ts";
import { corsMiddleware, helmetMiddleware } from "./shared/middlewares/security.ts";

import adaptiveRoutes from "./modules/adaptive/adaptive.routes.ts";
import adminRoutes from "./modules/admin/admin.routes.ts";
import attemptsRoutes from "./modules/attempts/attempts.routes.ts";
import authRoutes from "./modules/auth/auth.routes.ts";
import { commentsRouter, reportsRouter } from "./modules/community/discussion.routes.ts";
import passagesRoutes from "./modules/content/passages.routes.ts";
import uploadsRoutes from "./modules/content/uploads.routes.ts";
import coursesRoutes from "./modules/courses/courses.routes.ts";
import instructorRoutes from "./modules/grading/instructor.routes.ts";
import lessonsRoutes from "./modules/lessons/lessons.routes.ts";
import meRoutes from "./modules/profile/me.routes.ts";
import questionsRoutes from "./modules/questions/questions.routes.ts";
import diagnosticRoutes from "./modules/quizzes/diagnostic.routes.ts";
import quizzesRoutes from "./modules/quizzes/quizzes.routes.ts";
import skillsRoutes from "./modules/skills/skills.routes.ts";

const app = express();

// ----- 1. Middleware for every request -----

// How many proxies sit in front of the app, so req.ip (which the rate limits key on) is the
// client's address: 1 behind Render, 2 behind Render + the frontend's /api/v1 proxy (Vercel).
app.set("trust proxy", Number(process.env.TRUST_PROXY ?? 1));

if (process.env.NODE_ENV !== "test") app.use(logger("dev")); // one log line per request
app.use(helmetMiddleware()); // security headers
app.use(corsMiddleware()); // which other websites may call the API
app.use(express.json({ limit: "200kb" })); // parses JSON bodies into req.body

// ----- 2. API documentation (Swagger UI at /api-docs) -----

const openapiDoc = YAML.parse(
  fs.readFileSync(new URL("./docs/openapi.yaml", import.meta.url), "utf8"),
);
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(openapiDoc));

// ----- 3. The API, module by module -----

app.use("/api/v1/auth", authRoutes); // register, login, password reset (public)
// Mastery, recommendations, progress and lesson gates. Mounted at /api/v1 with full paths, and
// ABOVE /me and /courses so that /me/mastery and /courses/:id/gates are answered here first.
app.use("/api/v1", adaptiveRoutes);
app.use("/api/v1/me", meRoutes); // my profile, enrolments, attempts, notifications
app.use("/api/v1/skills", skillsRoutes);
app.use("/api/v1/courses", coursesRoutes); // catalog, authoring, review flow, enrolment
app.use("/api/v1/lessons", lessonsRoutes); // lessons, progress, lesson comments
app.use("/api/v1/passages", passagesRoutes);
app.use("/api/v1/uploads", uploadsRoutes);
app.use("/api/v1/questions", questionsRoutes);
app.use("/api/v1/quizzes", quizzesRoutes);
app.use("/api/v1/diagnostic", diagnosticRoutes);
app.use("/api/v1/attempts", attemptsRoutes); // take a quiz, autosave, submit, review
app.use("/api/v1/instructor", instructorRoutes); // my courses, grading, my learners
app.use("/api/v1/comments", commentsRouter);
app.use("/api/v1/reports", reportsRouter);
app.use("/api/v1/admin", adminRoutes); // users, course review queue, stats, audit, reports

// ----- 4. Status endpoints (no token) -----

app.get("/", (req, res) => {
  return res.status(200).json({ message: "Server is OK!" });
});

// For the host's health check: is the database reachable, and how long has the process been up.
// 503 when the database doesn't answer.
app.get("/health", async (req, res) => {
  let database: "ok" | "down" = "ok";
  try {
    await db.runtime().execute(db.raw.sql`SELECT 1`.affectedCount().build());
  } catch (err) {
    database = "down";
    console.error("Health check: database unreachable:", err instanceof Error ? err.message : err);
  }
  return res.status(database === "ok" ? 200 : 503).json({
    status: database === "ok" ? "ok" : "degraded",
    database,
    uptimeSeconds: Math.round(process.uptime()),
    version: packageJson.version,
  });
});

// ----- 5. Errors -----

// No route matched
app.use((req, res, next) => {
  next(httpError(404, "Not Found"));
});

// Every error thrown above ends here. A 4xx shows its message; a 5xx hides it outside
// development, so the API never leaks internals.
app.use((err: HttpError, req: Request, res: Response, _next: NextFunction) => {
  const status = err.status ?? 500;
  if (status >= 500) console.error(err);

  const showMessage = status < 500 || app.get("env") === "development";
  return res.status(status).json({
    error: { message: showMessage ? err.message : "Internal Server Error" },
  });
});

export default app;
