import { rateLimit, type Options } from "express-rate-limit";
import { AUTH_RATE_LIMIT } from "../config.js";

// Attempts per IP address. Counts are in memory, so they reset on restart.
function authLimiter(options: Partial<Options> = {}) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: AUTH_RATE_LIMIT,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many attempts. Please try again in 15 minutes." },
    ...options,
  });
}

// Only failed logins count, so using the app normally never locks anyone out.
export const loginLimiter = authLimiter({ skipSuccessfulRequests: true });
export const signupLimiter = authLimiter();
