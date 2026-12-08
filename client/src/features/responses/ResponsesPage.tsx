import { Link } from 'react-router'
import LoadState from '../../components/LoadState.tsx'
import { primaryButtonClass } from '../../lib/styles.ts'
import { formatDate, type Submission } from './submissions.ts'
import { useApi } from '../../lib/useApi.ts'

export default function ResponsesPage() {
  const { data, error, retry } = useApi<{ submissions: Submission[] }>(
    '/submissions',
  )

  return (
    <>
      <h1 className="text-2xl font-semibold">My responses</h1>
      <div className="mt-6 motion-safe:animate-fade-up">
        {!data ? (
          <LoadState error={error} onRetry={retry} />
        ) : data.submissions.length === 0 ? (
          <div className="rounded-md border border-dashed border-slate-300 bg-white px-4 py-10 text-center">
            <p className="text-slate-600">You have not submitted anything yet.</p>
            <Link to="/" className={`${primaryButtonClass} mt-4 inline-block`}>
              Start survey
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-slate-200 rounded-md border border-slate-200 bg-white">
            {data.submissions.map(({ id, surveyTitle, createdAt }) => (
              <li key={id}>
                <Link
                  to={`/responses/${id}`}
                  className="flex flex-wrap items-baseline justify-between gap-x-4 px-4 py-3 transition-colors hover:bg-slate-50"
                >
                  <span className="font-medium text-teal-700">
                    {surveyTitle}
                  </span>
                  <time dateTime={createdAt} className="text-sm text-slate-500">
                    {formatDate(createdAt)}
                  </time>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}
