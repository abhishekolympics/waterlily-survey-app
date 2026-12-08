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
    // Grey bars in the shape of a card, so the page does not jump as much.
    return (
      <div
        role="status"
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <span className="sr-only">Loading…</span>
        <div className="space-y-4 motion-safe:animate-pulse">
          <div className="h-5 w-1/2 rounded bg-slate-200" />
          <div className="h-4 w-full rounded bg-slate-200" />
          <div className="h-4 w-5/6 rounded bg-slate-200" />
          <div className="h-4 w-2/3 rounded bg-slate-200" />
        </div>
      </div>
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
