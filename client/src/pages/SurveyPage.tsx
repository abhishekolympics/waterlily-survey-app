import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { api, ApiError, errorMessage } from '../api.ts'
import QuestionField from '../components/QuestionField.tsx'
import ReviewAnswers from '../components/ReviewAnswers.tsx'
import { primaryButtonClass, secondaryButtonClass } from '../styles.ts'
import { validate, type Draft, type Survey } from '../survey/answers.ts'

const SLUG = 'care-intake'

export default function SurveyPage() {
  const [survey, setSurvey] = useState<Survey | null>(null)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    api<{ survey: Survey }>(`/surveys/${SLUG}`)
      .then((data) => setSurvey(data.survey))
      .catch((err) => setLoadError(errorMessage(err)))
  }, [])

  if (loadError) {
    return (
      <div role="alert">
        <p className="text-red-700">{loadError}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className={`${secondaryButtonClass} mt-4`}
        >
          Try again
        </button>
      </div>
    )
  }
  if (!survey) return <p className="text-slate-500">Loading…</p>

  return <SurveyForm survey={survey} />
}

function SurveyForm({ survey }: { survey: Survey }) {
  const { questions } = survey
  const reviewStep = questions.length
  const navigate = useNavigate()

  const [step, setStep] = useState(0)
  const [draft, setDraft] = useState<Draft>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitError, setSubmitError] = useState('')
  const [pending, setPending] = useState(false)
  // Set once the review screen is reached, so later edits return to it.
  const [reviewed, setReviewed] = useState(false)

  const question = step < reviewStep ? questions[step] : undefined

  function goTo(next: number) {
    setSubmitError('')
    if (next === reviewStep) setReviewed(true)
    setStep(next)
  }

  function change(key: string, value: string | string[]) {
    setDraft((current) => ({ ...current, [key]: value }))
    setErrors(({ [key]: _cleared, ...rest }) => rest)
  }

  /** Shows the errors on the first question that has one. */
  function showErrors(found: Record<string, string>): boolean {
    const index = questions.findIndex((q) => q.key in found)
    if (index === -1) return false
    setErrors(found)
    goTo(index)
    return true
  }

  function next() {
    const result = validate([question!], draft)
    if (!result.ok) {
      setErrors((current) => ({ ...current, ...result.errors }))
      return
    }
    // This answer passed, even if the server flagged it and it was not changed.
    const { [question!.key]: _passed, ...remaining } = errors
    setErrors(remaining)
    if (!reviewed) goTo(step + 1)
    // Fix any other flagged answers before going back to the review.
    else if (!showErrors(remaining)) goTo(reviewStep)
  }

  async function submit() {
    const result = validate(questions, draft)
    if (!result.ok) {
      showErrors(result.errors)
      return
    }

    setSubmitError('')
    setPending(true)
    try {
      const { id } = await api<{ id: number }>(
        `/surveys/${survey.slug}/submissions`,
        { body: { answers: Object.fromEntries(result.values) } },
      )
      navigate(`/responses/${id}`, { state: { submitted: true } })
    } catch (err) {
      setPending(false)
      if (err instanceof ApiError && err.fields && showErrors(err.fields)) return
      setSubmitError(errorMessage(err))
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (question) next()
    else void submit()
  }

  const position = Math.min(step + 1, reviewStep)
  const otherErrors = Object.keys(errors).some((key) => key !== question?.key)
  const nextLabel = reviewed && !otherErrors ? 'Back to review' : 'Next'

  return (
    <form onSubmit={handleSubmit} noValidate>
      <h1 className="text-2xl font-semibold">{survey.title}</h1>
      <p className="mt-4 text-sm text-slate-500">
        {question ? `Question ${position} of ${reviewStep}` : 'Review'}
      </p>
      <div
        role="progressbar"
        aria-label="Survey progress"
        aria-valuemin={0}
        aria-valuemax={reviewStep}
        aria-valuenow={position}
        className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200"
      >
        <div
          className="h-full bg-teal-700 transition-[width]"
          style={{ width: `${(position / reviewStep) * 100}%` }}
        />
      </div>

      <div className="mt-8">
        {question ? (
          <QuestionField
            key={question.key}
            question={question}
            value={draft[question.key]}
            error={errors[question.key]}
            onChange={(value) => change(question.key, value)}
          />
        ) : (
          <ReviewAnswers questions={questions} draft={draft} onEdit={goTo} />
        )}
      </div>

      {submitError && (
        <p role="alert" className="mt-4 text-sm text-red-700">
          {submitError}
        </p>
      )}

      <div className="mt-8 flex justify-between">
        <button
          type="button"
          onClick={() => goTo(step - 1)}
          disabled={step === 0 || pending}
          className={secondaryButtonClass}
        >
          Previous
        </button>
        {/* The keys stop one click on Next from also submitting the review. */}
        <button
          key={question ? 'next' : 'submit'}
          type="submit"
          disabled={pending}
          className={primaryButtonClass}
        >
          {question ? nextLabel : pending ? 'Submitting…' : 'Submit'}
        </button>
      </div>
    </form>
  )
}
