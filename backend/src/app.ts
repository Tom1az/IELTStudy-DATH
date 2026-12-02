import fs from "node:fs";
import express, { type NextFunction, type Request, type Response } from "express";
import logger from "morgan";
import swaggerUi from "swagger-ui-express";
import YAML from "yaml";

import adaptiveRoute from "./routes/adaptive.ts";
import adminRoute from "./routes/admin.ts";
import attemptsRoute from "./routes/attempts.ts";
import authRoute from "./routes/auth.ts";
import coursesRoute from "./routes/courses.ts";
import diagnosticRoute from "./routes/diagnostic.ts";
import instructorRoute from "./routes/instructor.ts";
import { commentsRouter, reportsRouter } from "./routes/discussion.ts";
import { progressRouter, recommendationsRouter } from "./routes/learning.ts";
import lessonsRoute from "./routes/lessons.ts";
import meRoute from "./routes/me.ts";
import passagesRoute from "./routes/passages.ts";
import questionsRoute from "./routes/questions.ts";
import quizzesRoute from "./routes/quizzes.ts";
import skillsRoute from "./routes/skills.ts";
import uploadsRoute from "./routes/uploads.ts";
import { corsMiddleware, helmetMiddleware } from "./middlewares/security.ts";
import { db } from "./prisma/db.ts";
import packageJson from "../package.json" with { type: "json" };
import { httpError } from "./utils/http-error.ts";
import type { HttpError } from "./utils/http-error.ts";

//Initiate express app
const app = express();

const openapiDoc = YAML.parse(
  fs.readFileSync(new URL("./docs/openapi.yaml", import.meta.url), "utf8"),
);

// How many proxies sit in front of the app, so req.ip (which the rate limits key on) is the
// client's address. Render adds one; the frontend's /api/v1 proxy (Vercel) adds another, so
// production sets TRUST_PROXY=2 (docs/DEPLOYMENT.md).
app.set("trust proxy", Number(process.env.TRUST_PROXY ?? 1));

// Middlewares, client -> middlewares -> server (handled in controllers)
if (process.env.NODE_ENV !== "test") app.use(logger("dev"));
app.use(helmetMiddleware());
app.use(corsMiddleware());
app.use(express.json({ limit: "200kb" }));

// API docs
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(openapiDoc));

// Routes
app.use("/api/v1/auth", authRoute);
// Phase 3 (mastery, recommendations). Keep this ABOVE the /me router: it owns /me/mastery, and
// meRoute runs `authenticate` for every /me/* path before it finds out it has no match.
app.use("/api/v1", adaptiveRoute);
app.use("/api/v1/me", meRoute);
app.use("/api/v1/skills", skillsRoute);
app.use("/api/v1/courses", coursesRoute);
app.use("/api/v1/lessons", lessonsRoute);
app.use("/api/v1/passages", passagesRoute);
app.use("/api/v1/uploads", uploadsRoute);
app.use("/api/v1/questions", questionsRoute);
app.use("/api/v1/quizzes", quizzesRoute);
app.use("/api/v1/diagnostic", diagnosticRoute);
app.use("/api/v1/attempts", attemptsRoute);
app.use("/api/v1/instructor", instructorRoute);
app.use("/api/v1/admin", adminRoute);
app.use("/api/v1/recommendations", recommendationsRouter);
app.use("/api/v1/progress", progressRouter);
app.use("/api/v1/comments", commentsRouter);
app.use("/api/v1/reports", reportsRouter);

app.get("/", (req, res) => {
  return res.status(200).json({
    message: "Server is OK!",
  });
});

// For the host's health check and monitoring: is the database reachable, and for how long has
// this process been up. 503 when the database doesn't answer.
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

// Catch 404 and forward to error handler
app.use((req, res, next) => {
  next(httpError(404, "Not Found"));
});

// Error handler function
app.use((err: HttpError, req: Request, res: Response, _next: NextFunction) => {
  const status = err.status ?? 500;
  const isDev = app.get("env") === "development";

  if (status >= 500) console.error(err);

  return res.status(status).json({
    error: {
      message: (status < 500 || isDev) ? err.message : "Internal Server Error",
    },
  });
});

export default app;
