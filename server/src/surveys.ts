import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "./auth.js";
import { all, db, one, transaction } from "./db.js";
import { validateAnswers, type QuestionType } from "./validation.js";

interface SurveyRow {
  id: number;
  slug: string;
  title: string;
}

interface QuestionRow {
  id: number;
  key: string;
  label: string;
  description: string | null;
  type: QuestionType;
  required: number;
  options: string | null;
  min: number | null;
  max: number | null;
  wholeNumber: number;
  noFuture: number;
}

interface SubmissionRow {
  id: number;
  surveySlug: string;
  surveyTitle: string;
  createdAt: string;
}

const SELECT_SUBMISSIONS = `
  SELECT submissions.id,
         surveys.slug AS surveySlug,
         surveys.title AS surveyTitle,
         submissions.created_at AS createdAt
    FROM submissions
    JOIN surveys ON surveys.id = submissions.survey_id
   WHERE submissions.user_id = ?`;

const submissionSchema = z.object({
  answers: z.record(z.string(), z.unknown()),
});

function findSurvey(slug: string): SurveyRow | undefined {
  return one<SurveyRow>(
    "SELECT id, slug, title FROM surveys WHERE slug = ?",
    slug,
  );
}

function findQuestions(surveyId: number) {
  const rows = all<QuestionRow>(
    `SELECT id, key, label, description, type, required, options, min, max,
            whole_number AS wholeNumber, no_future AS noFuture
       FROM questions WHERE survey_id = ? ORDER BY position`,
    surveyId,
  );
  return rows.map((row) => ({
    ...row,
    required: row.required === 1,
    wholeNumber: row.wholeNumber === 1,
    noFuture: row.noFuture === 1,
    options: row.options ? (JSON.parse(row.options) as string[]) : null,
  }));
}

export const surveysRouter = Router();

surveysRouter.get("/surveys/:slug", requireAuth, (req, res) => {
  const survey = findSurvey(String(req.params.slug));
  if (!survey) {
    res.status(404).json({ error: "Survey not found" });
    return;
  }
  res.json({
    survey: {
      slug: survey.slug,
      title: survey.title,
      questions: findQuestions(survey.id).map(({ id, ...question }) => question),
    },
  });
});

surveysRouter.post("/surveys/:slug/submissions", requireAuth, (req, res) => {
  const survey = findSurvey(String(req.params.slug));
  if (!survey) {
    res.status(404).json({ error: "Survey not found" });
    return;
  }

  const body = submissionSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: "Please send your answers" });
    return;
  }

  const questions = findQuestions(survey.id);
  const result = validateAnswers(questions, body.data.answers);
  if (!result.ok) {
    res
      .status(400)
      .json({ error: "Please check your answers", fields: result.errors });
    return;
  }

  const id = transaction(() => {
    const { lastInsertRowid } = db
      .prepare("INSERT INTO submissions (survey_id, user_id) VALUES (?, ?)")
      .run(survey.id, req.user!.id);

    const insertAnswer = db.prepare(
      "INSERT INTO answers (submission_id, question_id, value) VALUES (?, ?, ?)",
    );
    for (const question of questions) {
      const value = result.values.get(question.key);
      if (value === undefined) continue;
      insertAnswer.run(lastInsertRowid, question.id, JSON.stringify(value));
    }
    return Number(lastInsertRowid);
  });

  res.status(201).json({ id });
});

surveysRouter.get("/submissions", requireAuth, (req, res) => {
  const submissions = all<SubmissionRow>(
    `${SELECT_SUBMISSIONS}
     ORDER BY submissions.created_at DESC, submissions.id DESC`,
    req.user!.id,
  );
  res.json({ submissions });
});

surveysRouter.get("/submissions/:id", requireAuth, (req, res) => {
  // Someone else's submission gets the same 404 as a missing one.
  const submission = one<SubmissionRow>(
    `${SELECT_SUBMISSIONS} AND submissions.id = ?`,
    req.user!.id,
    Number(req.params.id),
  );
  if (!submission) {
    res.status(404).json({ error: "Submission not found" });
    return;
  }

  // Every question of the survey, with null where it was left blank.
  const answers = all<{
    key: string;
    label: string;
    description: string | null;
    type: QuestionType;
    value: string | null;
  }>(
    `SELECT questions.key, questions.label, questions.description,
            questions.type, answers.value
       FROM submissions
       JOIN questions ON questions.survey_id = submissions.survey_id
       LEFT JOIN answers
         ON answers.submission_id = submissions.id
        AND answers.question_id = questions.id
      WHERE submissions.id = ?
      ORDER BY questions.position`,
    submission.id,
  ).map((row) => ({
    ...row,
    value: row.value === null ? null : (JSON.parse(row.value) as unknown),
  }));

  res.json({ submission: { ...submission, answers } });
});
