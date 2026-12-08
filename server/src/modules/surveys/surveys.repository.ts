import { all, db, one, transaction } from "../../db/index.js";
import type { QuestionType } from "../../shared/validation.js";

export interface SurveyRow {
  id: number;
  slug: string;
  title: string;
}

export interface QuestionRow {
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

export interface SubmissionRow {
  id: number;
  surveySlug: string;
  surveyTitle: string;
  createdAt: string;
}

export interface AnswerRow {
  key: string;
  label: string;
  description: string | null;
  type: QuestionType;
  value: string | null;
}

const SELECT_SUBMISSIONS = `
  SELECT submissions.id,
         surveys.slug AS surveySlug,
         surveys.title AS surveyTitle,
         submissions.created_at AS createdAt
    FROM submissions
    JOIN surveys ON surveys.id = submissions.survey_id
   WHERE submissions.user_id = ?`;

export function findSurvey(slug: string): SurveyRow | undefined {
  return one<SurveyRow>(
    "SELECT id, slug, title FROM surveys WHERE slug = ?",
    slug,
  );
}

export function findQuestions(surveyId: number): QuestionRow[] {
  return all<QuestionRow>(
    `SELECT id, key, label, description, type, required, options, min, max,
            whole_number AS wholeNumber, no_future AS noFuture
       FROM questions WHERE survey_id = ? ORDER BY position`,
    surveyId,
  );
}

/** Saves a submission and its answers together, and returns its id. */
export function insertSubmission(
  surveyId: number,
  userId: number,
  answers: { questionId: number; value: string }[],
): number {
  return transaction(() => {
    const { lastInsertRowid } = db
      .prepare("INSERT INTO submissions (survey_id, user_id) VALUES (?, ?)")
      .run(surveyId, userId);

    const insertAnswer = db.prepare(
      "INSERT INTO answers (submission_id, question_id, value) VALUES (?, ?, ?)",
    );
    for (const { questionId, value } of answers) {
      insertAnswer.run(lastInsertRowid, questionId, value);
    }
    return Number(lastInsertRowid);
  });
}

export function findSubmissions(userId: number): SubmissionRow[] {
  return all<SubmissionRow>(
    `${SELECT_SUBMISSIONS}
     ORDER BY submissions.created_at DESC, submissions.id DESC`,
    userId,
  );
}

export function findSubmission(
  userId: number,
  id: number,
): SubmissionRow | undefined {
  return one<SubmissionRow>(
    `${SELECT_SUBMISSIONS} AND submissions.id = ?`,
    userId,
    id,
  );
}

/** Every question of the survey, with null where it was left blank. */
export function findAnswers(submissionId: number): AnswerRow[] {
  return all<AnswerRow>(
    `SELECT questions.key, questions.label, questions.description,
            questions.type, answers.value
       FROM submissions
       JOIN questions ON questions.survey_id = submissions.survey_id
       LEFT JOIN answers
         ON answers.submission_id = submissions.id
        AND answers.question_id = questions.id
      WHERE submissions.id = ?
      ORDER BY questions.position`,
    submissionId,
  );
}
