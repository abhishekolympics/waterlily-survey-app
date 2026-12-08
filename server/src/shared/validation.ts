export type QuestionType =
  | "text"
  | "textarea"
  | "number"
  | "date"
  | "single_choice"
  | "multi_choice";

export interface Question {
  key: string;
  type: QuestionType;
  required: boolean;
  options: string[] | null;
  min: number | null;
  max: number | null;
  wholeNumber: boolean;
  noFuture: boolean;
}

export type AnswerValue = string | number | string[];

export type ValidationResult =
  | { ok: true; values: Map<string, AnswerValue> }
  | { ok: false; errors: Record<string, string> };

type Check = { value: AnswerValue } | { error: string };

const TEXT_MAX_LENGTH = { text: 200, textarea: 5000 };
const EXCLUSIVE_OPTION = "None of these";

function isBlank(raw: unknown): boolean {
  if (raw === undefined || raw === null) return true;
  if (typeof raw === "string") return raw.trim() === "";
  return Array.isArray(raw) && raw.length === 0;
}

/** True for a real calendar date written as YYYY-MM-DD. */
function isIsoDate(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  // Date rolls 2025-02-30 over into March, so compare the round trip.
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
}

function checkAnswer(question: Question, raw: unknown): Check {
  const { type, min, max } = question;
  const options = question.options ?? [];

  switch (type) {
    case "text":
    case "textarea": {
      if (typeof raw !== "string") return { error: "Please enter text" };
      const value = raw.trim();
      const limit = TEXT_MAX_LENGTH[type];
      if (value.length > limit) {
        return { error: `Please use at most ${limit} characters` };
      }
      return { value };
    }

    case "number": {
      if (typeof raw !== "number" || !Number.isFinite(raw)) {
        return { error: "Please enter a number" };
      }
      if (question.wholeNumber && !Number.isInteger(raw)) {
        return { error: "Please enter a whole number" };
      }
      if (min !== null && raw < min) {
        return { error: `Must be at least ${min.toLocaleString("en-US")}` };
      }
      if (max !== null && raw > max) {
        return { error: `Must be at most ${max.toLocaleString("en-US")}` };
      }
      return { value: raw };
    }

    case "date": {
      if (typeof raw !== "string" || !isIsoDate(raw)) {
        return { error: "Please enter a valid date (YYYY-MM-DD)" };
      }
      // YYYY-MM-DD strings sort by date. "Today" is the current UTC day.
      if (question.noFuture && raw > new Date().toISOString().slice(0, 10)) {
        return { error: "Date cannot be in the future" };
      }
      return { value: raw };
    }

    case "single_choice": {
      if (typeof raw !== "string" || !options.includes(raw)) {
        return { error: "Please choose one of the options" };
      }
      return { value: raw };
    }

    case "multi_choice": {
      if (!Array.isArray(raw) || !raw.every((item) => options.includes(item))) {
        return { error: "Please choose from the options" };
      }
      const value = [...new Set(raw as string[])];
      if (value.length > 1 && value.includes(EXCLUSIVE_OPTION)) {
        return { error: `"${EXCLUSIVE_OPTION}" cannot be combined with others` };
      }
      return { value };
    }
  }
}

/** Blank optional answers are left out of the returned values. */
export function validateAnswers(
  questions: Question[],
  answers: Record<string, unknown>,
): ValidationResult {
  const values = new Map<string, AnswerValue>();
  const errors = new Map<string, string>();

  const known = new Set(questions.map((q) => q.key));
  for (const key of Object.keys(answers)) {
    if (!known.has(key)) errors.set(key, "Unknown question");
  }

  for (const question of questions) {
    const { key } = question;
    const raw = Object.hasOwn(answers, key) ? answers[key] : undefined;

    if (isBlank(raw)) {
      if (question.required) errors.set(key, "This question is required");
      continue;
    }

    const result = checkAnswer(question, raw);
    if ("error" in result) errors.set(key, result.error);
    else values.set(key, result.value);
  }

  return errors.size > 0
    ? { ok: false, errors: Object.fromEntries(errors) }
    : { ok: true, values };
}
