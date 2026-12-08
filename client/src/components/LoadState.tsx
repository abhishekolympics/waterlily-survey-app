import { secondaryButtonClass } from '../lib/styles.ts'

/** Shown in place of content that is loading or failed to load. */
export default function LoadState({
  error,
  onRetry,
}: {
  error?: string
  onRetry?: () => void
}) {
  if (!error) {
    return (
      <p role="status" className="text-slate-500">
        Loading…
      </p>
    )
  }

  return (
    <div role="alert">
      <p className="text-red-700">{error}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className={`${secondaryButtonClass} mt-4`}
        >
          Try again
        </button>
      )}
    </div>
  )
}
