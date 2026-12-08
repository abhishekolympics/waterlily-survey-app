import { useEffect, useState, type ReactNode } from 'react'
import { api, setUnauthorizedHandler } from '../../lib/api.ts'
import { clearUserDrafts } from '../../lib/draftStorage.ts'
import { AuthContext, type Auth, type User } from './context.ts'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // An expired session logs out, and RequireAuth then redirects to /login.
    // Drafts are kept, so the survey can be resumed after logging in again.
    setUnauthorizedHandler(() => setUser(null))
    api<{ user: User }>('/auth/me')
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false))
  }, [])

  async function authenticate(path: string, email: string, password: string) {
    const data = await api<{ user: User }>(path, { body: { email, password } })
    setUser(data.user)
  }

  const auth: Auth = {
    user,
    loading,
    login: (email, password) => authenticate('/auth/login', email, password),
    signup: (email, password) => authenticate('/auth/signup', email, password),
    logout: async () => {
      await api('/auth/logout', { method: 'POST' })
      if (user) clearUserDrafts(user.id)
      setUser(null)
    },
  }

  return <AuthContext value={auth}>{children}</AuthContext>
}
