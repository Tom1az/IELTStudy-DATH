// Login tokens (JWT): sign one at login, verify it on every request.
import jwt from "jsonwebtoken";

// Tokens follow the API contract: HS256, `sub` = the user's id, valid for 1 day, no refresh token
const ALGORITHM = "HS256";
const EXPIRES_IN = "1d";

const getSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not set. Add it to backend/.env (see .env.example).");
  }
  return secret;
};

// `pwd` binds the token to the password version: the epoch ms of users.password_changed_at, or 0
// if the password was never changed. The auth middleware compares it with the database exactly.
export const passwordVersion = (passwordChangedAt: Temporal.Instant | null) =>
  passwordChangedAt === null ? 0 : passwordChangedAt.epochMilliseconds;

export const signToken = (userId: number, passwordChangedAt: Temporal.Instant | null = null) => {
  return jwt.sign({ pwd: passwordVersion(passwordChangedAt) }, getSecret(), {
    subject: String(userId),
    algorithm: ALGORITHM,
    expiresIn: EXPIRES_IN,
  });
};

// Returns the user id and the issue time (seconds since the epoch) inside a valid token, or
// null if the token is bad, expired or signed with another secret. Pinning the algorithm stops
// a token from choosing its own (e.g. "none").
export const verifyToken = (token: string) => {
  let payload;
  try {
    payload = jwt.verify(token, getSecret(), { algorithms: [ALGORITHM] });
  } catch {
    return null;
  }

  if (typeof payload === "string") return null;

  const userId = Number(payload.sub);
  if (!Number.isInteger(userId) || userId < 1) return null;
  if (typeof payload.iat !== "number") return null;

  // Tokens from before this claim existed have none
  const passwordVersion = typeof payload.pwd === "number" ? payload.pwd : null;

  return { userId, issuedAt: payload.iat, passwordVersion };
};
