import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import {
  Router,
  type CookieOptions,
  type RequestHandler,
  type Response,
} from "express";
import { rateLimit, type Options } from "express-rate-limit";
import { z } from "zod";
import { db, one } from "./db.js";

// The app must use express.json() and cookieParser() before these handlers.

export interface User {
  id: number;
  email: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

const SESSION_COOKIE = "session";
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;
const KEY_LENGTH = 64;

const cookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

const email = z
  .string({ error: "Please enter your email" })
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: "Please enter a valid email address" }));

const bodyError = { error: "Please enter your email and password" };

const signupSchema = z.object(
  {
    email,
    password: z
      .string({ error: "Please enter a password" })
      .min(8, "Password must be at least 8 characters")
      .max(200, "Password must be at most 200 characters"),
  },
  bodyError,
);

// No minimum here: a short password is just a wrong password.
const loginSchema = z.object(
  {
    email,
    password: z
      .string({ error: "Please enter your password" })
      .max(200, "Password must be at most 200 characters"),
  },
  bodyError,
);

const scryptAsync = promisify(scrypt) as (
  password: string,
  salt: Buffer,
  keyLength: number,
) => Promise<Buffer>;

async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, KEY_LENGTH);
  return `${salt.toString("hex")}:${key.toString("hex")}`;
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [salt, key] = stored.split(":").map((part) => Buffer.from(part, "hex"));
  return timingSafeEqual(key, await scryptAsync(password, salt, key.length));
}

// Checked when the email is unknown, so both login failures take as long.
const dummyHash = await hashPassword(randomBytes(32).toString("hex"));

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function startSession(res: Response, userId: number): void {
  const token = randomBytes(32).toString("base64url");
  const now = Date.now();

  db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(
    new Date(now).toISOString(),
  );
  db.prepare(
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)",
  ).run(hashToken(token), userId, new Date(now + SESSION_MS).toISOString());

  res.cookie(SESSION_COOKIE, token, { ...cookieOptions, maxAge: SESSION_MS });
}

export const requireAuth: RequestHandler = (req, res, next) => {
  const token: unknown = req.cookies?.[SESSION_COOKIE];
  const user =
    typeof token === "string"
      ? one<User>(
          `SELECT users.id, users.email
             FROM sessions
             JOIN users ON users.id = sessions.user_id
            WHERE sessions.token_hash = ? AND sessions.expires_at > ?`,
          hashToken(token),
          new Date().toISOString(),
        )
      : undefined;

  if (!user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  req.user = { id: user.id, email: user.email };
  next();
};

// Attempts per IP address. Counts are in memory, so they reset on restart.
function authLimiter(options: Partial<Options> = {}) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: Number(process.env.AUTH_RATE_LIMIT) || 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many attempts. Please try again in 15 minutes." },
    ...options,
  });
}

// Only failed logins count, so using the app normally never locks anyone out.
const loginLimiter = authLimiter({ skipSuccessfulRequests: true });
const signupLimiter = authLimiter();

export const authRouter = Router();

authRouter.post("/signup", signupLimiter, async (req, res) => {
  const body = signupSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.issues[0].message });
    return;
  }
  const { email, password } = body.data;

  // ON CONFLICT also covers two signups racing for the same email.
  const user = one<User>(
    `INSERT INTO users (email, password_hash) VALUES (?, ?)
       ON CONFLICT (email) DO NOTHING
       RETURNING id, email`,
    email,
    await hashPassword(password),
  );
  if (!user) {
    res.status(409).json({ error: "Email is already registered" });
    return;
  }

  startSession(res, user.id);
  res.status(201).json({ user: { id: user.id, email: user.email } });
});

authRouter.post("/login", loginLimiter, async (req, res) => {
  const body = loginSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.issues[0].message });
    return;
  }
  const { email, password } = body.data;

  const user = one<User & { password_hash: string }>(
    "SELECT id, email, password_hash FROM users WHERE email = ?",
    email,
  );
  const valid = await verifyPassword(password, user?.password_hash ?? dummyHash);
  if (!user || !valid) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  startSession(res, user.id);
  res.json({ user: { id: user.id, email: user.email } });
});

authRouter.post("/logout", (req, res) => {
  const token: unknown = req.cookies?.[SESSION_COOKIE];
  if (typeof token === "string") {
    db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(hashToken(token));
  }
  res.clearCookie(SESSION_COOKIE, cookieOptions);
  res.status(204).end();
});

authRouter.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});
