import { Router } from "express";
import { requireAuth } from "../../middleware/requireAuth.js";
import * as controller from "./surveys.controller.js";

export const surveysRouter = Router();

surveysRouter.get("/surveys/:slug", requireAuth, controller.getSurvey);
surveysRouter.post(
  "/surveys/:slug/submissions",
  requireAuth,
  controller.createSubmission,
);
surveysRouter.get("/submissions", requireAuth, controller.listSubmissions);
surveysRouter.get("/submissions/:id", requireAuth, controller.getSubmission);
