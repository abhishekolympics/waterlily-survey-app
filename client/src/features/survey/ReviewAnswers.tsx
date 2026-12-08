import { formatAnswer } from '../../lib/format.ts'
import type { Draft, SurveyQuestion } from './answers.ts'

interface Props {
  questions: SurveyQuestion[]
  draft: Draft
  onEdit: (index: number) => void
}

export default function ReviewAnswers({ questions, draft, onEdit }: Props) {
  return (
    <>
      <h2 className="text-xl font-semibold">Review your answers</h2>
      <dl className="mt-2 divide-y divide-slate-200">
        {questions.map((question, index) => {
          const { key, label } = question
          const shown = formatAnswer(question, draft[key] ?? '')

          return (
            <div key={key} className="flex items-start gap-4 py-3">
              <div className="min-w-0 flex-1">
                <dt className="text-sm text-slate-500">{label}</dt>
                <dd className="mt-1 break-words whitespace-pre-wrap">
                  {shown || <span className="text-slate-400">Not answered</span>}
                </dd>
              </div>
              <button
                type="button"
                onClick={() => onEdit(index)}
                aria-label={`Edit: ${label}`}
                className="cursor-pointer text-sm font-medium text-teal-700 hover:underline"
              >
                Edit
              </button>
            </div>
          )
        })}
      </dl>
    </>
  )
}
