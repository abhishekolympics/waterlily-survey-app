import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import Spinner from '../../components/Spinner.tsx'
import { useAuth } from './context.ts'

export default function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div role="status" className="flex min-h-svh items-center justify-center">
        <span className="sr-only">Loading…</span>
        <Spinner className="size-8 text-teal-700" />
      </div>
    )
  }
  if (!user) {
    // Remember where they were headed, to return there after logging in.
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  return children
}
