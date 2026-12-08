import type { CookieOptions, Request, Response } from "express";
import { isProduction } from "../../config.js";
import { loginSchema, signupSchema } from "./auth.schemas.js";
import * as service from "./auth.service.js";

const cookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: isProduction,
  path: "/",
};

function startSession(res: Response, userId: number): void {
  res.cookie(service.SESSION_COOKIE, service.createSession(userId), {
    ...cookieOptions,
    maxAge: service.SESSION_MS,
  });
}

export async function signup(req: Request, res: Response): Promise<void> {
  const body = signupSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.issues[0].message });
    return;
  }

  const user = await service.register(body.data.email, body.data.password);
  if (!user) {
    res.status(409).json({ error: "Email is already registered" });
    return;
  }

  startSession(res, user.id);
  res.status(201).json({ user });
}

export async function login(req: Request, res: Response): Promise<void> {
  const body = loginSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.issues[0].message });
    return;
  }

  const user = await service.authenticate(body.data.email, body.data.password);
  if (!user) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  startSession(res, user.id);
  res.json({ user });
}

export function logout(req: Request, res: Response): void {
  const token: unknown = req.cookies?.[service.SESSION_COOKIE];
  if (typeof token === "string") service.endSession(token);

  res.clearCookie(service.SESSION_COOKIE, cookieOptions);
  res.status(204).end();
}

export function me(req: Request, res: Response): void {
  res.json({ user: req.user });
}
