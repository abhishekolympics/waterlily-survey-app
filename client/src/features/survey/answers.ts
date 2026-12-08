// The rules come straight from the server, so the two cannot drift apart.
import {
  validateAnswers,
  type Question,
} from '../../../../server/src/shared/validation.ts'

export interface SurveyQuestion extends Question {
  label: string
  description: string | null
}

export interface Survey {
  slug: string
  title: string
  questions: SurveyQuestion[]
}

/** What the inputs hold, keyed by question key. Numbers stay text while typing. */
export type Draft = Record<string, string | string[]>

/** Checks the given questions only, and returns values ready to send. */
export function validate(questions: SurveyQuestion[], draft: Draft) {
  const answers: Record<string, unknown> = {}
  for (const { key, type } of questions) {
    const value = draft[key]
    const isNumber =
      type === 'number' && typeof value === 'string' && value.trim() !== ''
    if (value !== undefined) answers[key] = isNumber ? Number(value) : value
  }
  return validateAnswers(questions, answers)
}
