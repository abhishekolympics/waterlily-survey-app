import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { useAuth } from '../auth/context.ts'

export default function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return <p className="p-8 text-center text-slate-500">Loading…</p>
  }
  if (!user) {
    // Remember where they were headed, to return there after logging in.
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  return children
}
