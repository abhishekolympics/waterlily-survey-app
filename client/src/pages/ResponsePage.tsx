import { useLocation, useParams } from 'react-router'

export default function ResponsePage() {
  const { id } = useParams()
  const location = useLocation()

  return (
    <>
      {location.state?.submitted && (
        <p
          role="status"
          className="mb-6 rounded-md bg-teal-50 px-4 py-3 text-teal-800"
        >
          Thank you. Your answers have been submitted.
        </p>
      )}
      <h1 className="text-2xl font-semibold">Response {id}</h1>
    </>
  )
}
