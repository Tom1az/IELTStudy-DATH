// helmet (security headers), CORS and rate limits for the auth endpoints.
import cors from "cors";
import type { Request, RequestHandler } from "express";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import helmet from "helmet";

// The frontend normally calls the API through its own origin (Next.js rewrites), which needs no
// CORS at all. CORS_ORIGINS lists the extra origins allowed to call the API straight from a
// browser, comma-separated (e.g. a Vercel preview). Without it, cross-origin calls are refused.
export const corsMiddleware = (): RequestHandler => {
  const origins = (process.env.CORS_ORIGINS ?? "")
    .split(",")
    .map((o) => o.trim().replace(/\/$/, ""))
    .filter(Boolean);
  return cors({
    origin: origins.length > 0 ? origins : false,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Authorization", "Content-Type"],
    maxAge: 600,
  });
};

// Swagger UI (/api-docs) loads inline scripts and styles, so helmet's default CSP would break it.
// The API itself only returns JSON, which a CSP doesn't affect, so CSP is left off.
export const helmetMiddleware = (): RequestHandler =>
  helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false });

// Limits per client IP. Off in unit/integration tests and when RATE_LIMIT_DISABLED=1 (the E2E
// run), which log in many times from one address. Never set that flag in production.
const limitsOff = () =>
  process.env.RATE_LIMIT_DISABLED === "1" ||
  (process.env.NODE_ENV === "test" && process.env.RATE_LIMIT_IN_TESTS !== "1");

// The client's address (ipKeyGenerator groups an IPv6 /56, so one client can't rotate through
// addresses), plus the email for the endpoints that take one. Counting per address and email
// means several learners behind one school or office network don't lock each other out, while
// guessing one account's password from one address is still limited.
const keyOf = (withEmail: boolean) => (req: Request) => {
  const ip = ipKeyGenerator(req.ip ?? "unknown");
  const email =
    withEmail && typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  return email ? `${ip}|${email}` : ip;
};

const limiter = (windowMinutes: number, limit: number, withEmail = false): RequestHandler =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    keyGenerator: keyOf(withEmail),
    skip: limitsOff,
    handler: (_req, res) => {
      res.status(429).json({ error: { message: "Too many requests, please try again later" } });
    },
  });

// 10 login attempts per 15 minutes per address and email
export const loginLimiter = limiter(15, 10, true);
// 5 reset emails per hour per address and email, 10 reset attempts per hour per address
export const forgotPasswordLimiter = limiter(60, 5, true);
export const resetPasswordLimiter = limiter(60, 10);
