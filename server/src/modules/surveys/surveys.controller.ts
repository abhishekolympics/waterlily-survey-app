import type { Request, Response } from "express";
import { z } from "zod";
import * as service from "./surveys.service.js";

const submissionSchema = z.object({
  answers: z.record(z.string(), z.unknown()),
});

export function getSurvey(req: Request, res: Response): void {
  const survey = service.findSurvey(String(req.params.slug));
  if (!survey) {
    res.status(404).json({ error: "Survey not found" });
    return;
  }
  res.json({ survey: service.describeSurvey(survey) });
}

export function createSubmission(req: Request, res: Response): void {
  const survey = service.findSurvey(String(req.params.slug));
  if (!survey) {
    res.status(404).json({ error: "Survey not found" });
    return;
  }

  const body = submissionSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: "Please send your answers" });
    return;
  }

  const result = service.submit(survey.id, req.user!.id, body.data.answers);
  if (!result.ok) {
    res
      .status(400)
      .json({ error: "Please check your answers", fields: result.errors });
    return;
  }

  res.status(201).json({ id: result.id });
}

export function listSubmissions(req: Request, res: Response): void {
  res.json({ submissions: service.listSubmissions(req.user!.id) });
}

export function getSubmission(req: Request, res: Response): void {
  // Someone else's submission gets the same 404 as a missing one.
  const submission = service.getSubmission(req.user!.id, Number(req.params.id));
  if (!submission) {
    res.status(404).json({ error: "Submission not found" });
    return;
  }
  res.json({ submission });
}
