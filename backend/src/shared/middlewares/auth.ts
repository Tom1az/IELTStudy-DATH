// authenticate: who is calling (from the Bearer token). authorize: is their role allowed.
import type { NextFunction, Request, Response } from "express";
import { db } from "../../prisma/db.ts";
import { httpError } from "../http-error.ts";
import { passwordVersion, verifyToken } from "../jwt.ts";
import { toPublicUser } from "../public-user.ts";
import type { UserRole } from "../public-user.ts";

const Users = db.orm.public.Users;

// Checks the `Authorization: Bearer <token>` header and loads the user into `req.user`.
// The user is reloaded from the database on every request (a primary-key lookup), so a role
// change or a deactivation takes effect at once instead of when the token expires.
export const authenticate = async (req: Request, res: Response, next: NextFunction) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    throw httpError(401, "Please log in");
  }

  const verified = verifyToken(header.slice("Bearer ".length));
  if (verified === null) {
    throw httpError(401, "Please log in");
  }

  const user = await Users.first({ userId: verified.userId });
  if (!user) {
    throw httpError(401, "Please log in");
  }
  // A password reset logs out every session issued before it. The token carries the password
  // version it was issued for and must match the database exactly (no second-resolution race).
  // A token without the claim is only valid for a user who never changed their password.
  const currentVersion = passwordVersion(user.passwordChangedAt);
  const tokenVersion = verified.passwordVersion ?? (currentVersion === 0 ? 0 : null);
  if (tokenVersion !== currentVersion) {
    throw httpError(401, "Your password was changed. Please log in again");
  }
  if (!user.isActive) {
    throw httpError(401, "This account is deactivated");
  }

  req.user = toPublicUser(user);
  next();
};

// For routes guests may read (the course catalog). Without an Authorization header the request
// goes on with `req.user` unset; with one, the token is checked exactly as in `authenticate`, so
// an expired or revoked token still gets a 401 instead of being treated as a guest.
export const optionalAuthenticate = async (req: Request, res: Response, next: NextFunction) => {
  if (!req.headers.authorization) {
    next();
    return;
  }
  await authenticate(req, res, next);
};

// Lets the request through only if the logged-in user has one of `roles`.
// Use it after `authenticate`, e.g. router.post("/", authenticate, authorize("instructor"), ...).
export const authorize = (...roles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      throw httpError(401, "Please log in");
    }
    if (!roles.includes(req.user.role)) {
      throw httpError(403, "You don't have permission to do this");
    }
    next();
  };
};
