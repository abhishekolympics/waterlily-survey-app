import { validateAnswers } from "../../shared/validation.js";
import * as repository from "./surveys.repository.js";
import type { SurveyRow } from "./surveys.repository.js";

export const findSurvey = repository.findSurvey;
export const listSubmissions = repository.findSubmissions;

function loadQuestions(surveyId: number) {
  return repository.findQuestions(surveyId).map((row) => ({
    ...row,
    required: row.required === 1,
    wholeNumber: row.wholeNumber === 1,
    noFuture: row.noFuture === 1,
    options: row.options ? (JSON.parse(row.options) as string[]) : null,
  }));
}

export function describeSurvey({ id, slug, title }: SurveyRow) {
  return {
    slug,
    title,
    questions: loadQuestions(id).map(({ id, ...question }) => question),
  };
}

/** Validates the answers and saves them only if all of them pass. */
export function submit(
  surveyId: number,
  userId: number,
  answers: Record<string, unknown>,
): { ok: true; id: number } | { ok: false; errors: Record<string, string> } {
  const questions = loadQuestions(surveyId);
  const result = validateAnswers(questions, answers);
  if (!result.ok) return result;

  const rows = questions.flatMap((question) => {
    const value = result.values.get(question.key);
    return value === undefined
      ? []
      : [{ questionId: question.id, value: JSON.stringify(value) }];
  });
  return { ok: true, id: repository.insertSubmission(surveyId, userId, rows) };
}

/** Returns undefined unless the submission exists and belongs to the user. */
export function getSubmission(userId: number, id: number) {
  const submission = repository.findSubmission(userId, id);
  if (!submission) return undefined;

  const answers = repository.findAnswers(submission.id).map((row) => ({
    ...row,
    value: row.value === null ? null : (JSON.parse(row.value) as unknown),
  }));
  return { ...submission, answers };
}
