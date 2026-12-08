import type { QuestionType } from "../shared/validation.js";
import { db, one, transaction } from "./connection.js";

interface SeedQuestion {
  key: string;
  label: string;
  description?: string;
  type: QuestionType;
  required: boolean;
  options?: string[];
  min?: number;
  max?: number;
  /** Numbers only: reject fractions. */
  wholeNumber?: boolean;
  /** Dates only: reject days after today. */
  noFuture?: boolean;
}

interface SeedSurvey {
  slug: string;
  title: string;
  questions: SeedQuestion[];
}

export const INTAKE_SURVEY: SeedSurvey = {
  slug: "care-intake",
  title: "Long-Term Care Intake",
  questions: [
    {
      key: "full_name",
      label: "What is your full name?",
      type: "text",
      required: true,
    },
    {
      key: "date_of_birth",
      label: "What is your date of birth?",
      type: "date",
      required: true,
      noFuture: true,
    },
    {
      key: "marital_status",
      label: "What is your marital status?",
      type: "single_choice",
      required: true,
      options: ["Single", "Married", "Domestic partnership", "Divorced", "Widowed"],
    },
    {
      key: "living_arrangement",
      label: "Who do you live with?",
      type: "single_choice",
      required: true,
      options: [
        "I live alone",
        "Spouse or partner",
        "Children or other family",
        "Roommate or friend",
        "Care facility",
      ],
    },
    {
      key: "health_conditions",
      label: "Which health conditions do you have?",
      type: "multi_choice",
      required: true,
      options: [
        "Heart disease",
        "Diabetes",
        "High blood pressure",
        "Stroke",
        "Cancer",
        "Arthritis",
        "Memory loss or dementia",
        "Other",
        "None of these",
      ],
    },
    {
      key: "daily_activities_help",
      label: "How many daily activities do you need help with?",
      description:
        "Bathing, dressing, eating, toileting, moving around, continence",
      type: "number",
      required: true,
      min: 0,
      max: 6,
      wholeNumber: true,
    },
    {
      key: "household_income",
      label: "What is your annual household income (USD)?",
      type: "number",
      required: true,
      min: 0,
      max: 10_000_000,
    },
    {
      key: "ltc_insurance",
      label: "Do you have long-term care insurance?",
      type: "single_choice",
      required: true,
      options: ["Yes", "No", "Not sure"],
    },
    {
      key: "additional_notes",
      label: "Is there anything else you would like us to know?",
      type: "textarea",
      required: false,
    },
  ],
};

/** Inserts the intake survey if it is not there yet. */
export function seedSurvey(): void {
  transaction(() => {
    const { slug, title, questions } = INTAKE_SURVEY;
    if (one("SELECT 1 FROM surveys WHERE slug = ?", slug)) return;

    const { lastInsertRowid: surveyId } = db
      .prepare("INSERT INTO surveys (slug, title) VALUES (?, ?)")
      .run(slug, title);

    const insertQuestion = db.prepare(`
      INSERT INTO questions
        (survey_id, key, position, label, description, type, required,
         options, min, max, whole_number, no_future)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    questions.forEach((q, position) => {
      insertQuestion.run(
        surveyId,
        q.key,
        position,
        q.label,
        q.description ?? null,
        q.type,
        q.required ? 1 : 0,
        q.options ? JSON.stringify(q.options) : null,
        q.min ?? null,
        q.max ?? null,
        q.wholeNumber ? 1 : 0,
        q.noFuture ? 1 : 0,
      );
    });
  });
}
