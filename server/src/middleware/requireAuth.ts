import type { RequestHandler } from "express";
import type { User } from "../modules/auth/auth.repository.js";
import { findSessionUser, SESSION_COOKIE } from "../modules/auth/auth.service.js";

declare global {
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

/** Needs cookieParser() to have run first. Sets req.user. */
export const requireAuth: RequestHandler = (req, res, next) => {
  const token: unknown = req.cookies?.[SESSION_COOKIE];
  const user =
    typeof token === "string" ? findSessionUser(token) : undefined;

  if (!user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  req.user = user;
  next();
};
