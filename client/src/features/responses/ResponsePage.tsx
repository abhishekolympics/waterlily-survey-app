import { Link, useLocation, useParams } from 'react-router'
import LoadState from '../../components/LoadState.tsx'
import { formatAnswer } from '../../lib/format.ts'
import { formatDate, type SubmissionDetail } from './submissions.ts'
import { useApi } from '../../lib/useApi.ts'

export default function ResponsePage() {
  const { id = '' } = useParams()
  const location = useLocation()
  const { data, error, status, retry } = useApi<{
    submission: SubmissionDetail
  }>(`/submissions/${encodeURIComponent(id)}`)
  const submission = data?.submission

  return (
    <>
      {location.state?.submitted && (
        <p
          role="status"
          className="mb-6 rounded-md bg-teal-50 px-4 py-3 text-teal-800 motion-safe:animate-fade-up"
        >
          Thank you. Your answers have been submitted.
        </p>
      )}
      <Link to="/responses" className="text-sm text-teal-700 hover:underline">
        ← My responses
      </Link>

      {!submission ? (
        <div className="mt-4">
          {/* Retrying cannot help when the response does not exist. */}
          <LoadState
            error={error}
            onRetry={status === 404 ? undefined : retry}
          />
        </div>
      ) : (
        <div className="motion-safe:animate-fade-up">
          <h1 className="mt-2 text-2xl font-semibold">
            {submission.surveyTitle}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Submitted{' '}
            <time dateTime={submission.createdAt}>
              {formatDate(submission.createdAt)}
            </time>
          </p>
          <dl className="mt-6 divide-y divide-slate-200 rounded-md border border-slate-200 bg-white">
            {submission.answers.map(({ key, label, type, value }) => (
              <div key={key} className="px-4 py-3">
                <dt className="text-sm text-slate-500">{label}</dt>
                <dd className="mt-1 break-words whitespace-pre-wrap">
                  {value === null ? (
                    <span className="text-slate-400">Skipped</span>
                  ) : (
                    formatAnswer({ key, type }, value)
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </>
  )
}
