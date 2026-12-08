import { Router } from "express";
import { loginLimiter, signupLimiter } from "../../middleware/rateLimit.js";
import { requireAuth } from "../../middleware/requireAuth.js";
import * as controller from "./auth.controller.js";

export const authRouter = Router();

authRouter.post("/signup", signupLimiter, controller.signup);
authRouter.post("/login", loginLimiter, controller.login);
authRouter.post("/logout", controller.logout);
authRouter.get("/me", requireAuth, controller.me);
