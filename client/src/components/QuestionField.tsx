import { inputClass } from '../styles.ts'
import type { SurveyQuestion } from '../survey/answers.ts'

interface Props {
  question: SurveyQuestion
  value: string | string[] | undefined
  error?: string
  onChange: (value: string | string[]) => void
}

export default function QuestionField({
  question,
  value,
  error,
  onChange,
}: Props) {
  const { key, type, label, description, required, options } = question
  const errorId = `${key}-error`
  const descriptionId = `${key}-description`
  const describedBy =
    [description && descriptionId, error && errorId].filter(Boolean).join(' ') ||
    undefined
  const isChoice = type === 'single_choice' || type === 'multi_choice'
  const text = typeof value === 'string' ? value : ''
  const selected = Array.isArray(value) ? value : []

  const heading = (
    <>
      {label}
      {!required && (
        <span className="font-normal text-slate-500"> (optional)</span>
      )}
    </>
  )
  const hint = description && (
    <p id={descriptionId} className="mt-1 text-sm text-slate-500">
      {description}
    </p>
  )
  const message = error && (
    <p id={errorId} role="alert" className="mt-3 text-sm text-red-700">
      {error}
    </p>
  )

  if (isChoice) {
    const multiple = type === 'multi_choice'

    function toggle(option: string, checked: boolean) {
      if (!multiple) onChange(option)
      else if (checked) onChange([...selected, option])
      else onChange(selected.filter((item) => item !== option))
    }

    return (
      <fieldset aria-describedby={describedBy}>
        <legend className="text-xl font-semibold">{heading}</legend>
        {hint}
        {multiple && (
          <p className="mt-1 text-sm text-slate-500">Select all that apply.</p>
        )}
        <div className="mt-4 space-y-2">
          {options?.map((option, index) => (
            <label
              key={option}
              className="flex cursor-pointer items-center gap-3 rounded-md border border-slate-300 bg-white px-3 py-2 has-checked:border-teal-600 has-checked:bg-teal-50"
            >
              <input
                type={multiple ? 'checkbox' : 'radio'}
                name={key}
                autoFocus={index === 0}
                checked={multiple ? selected.includes(option) : text === option}
                onChange={(e) => toggle(option, e.target.checked)}
                className="size-4 accent-teal-700"
              />
              {option}
            </label>
          ))}
        </div>
        {message}
      </fieldset>
    )
  }

  const shared = {
    id: key,
    autoFocus: true,
    value: text,
    'aria-invalid': Boolean(error),
    'aria-describedby': describedBy,
    className: `${inputClass} mt-4`,
  }

  return (
    <div>
      <label htmlFor={key} className="text-xl font-semibold">
        {heading}
      </label>
      {hint}
      {type === 'textarea' ? (
        <textarea
          {...shared}
          rows={5}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          {...shared}
          // A number input reports "" for bad text, which would hide the mistake.
          type={type === 'date' ? 'date' : 'text'}
          inputMode={type === 'number' ? 'decimal' : undefined}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {message}
    </div>
  )
}
