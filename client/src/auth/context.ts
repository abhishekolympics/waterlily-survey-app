import { createContext, useContext } from 'react'

export interface User {
  id: number
  email: string
}

export interface Auth {
  user: User | null
  /** True until the first "who am I" check has finished. */
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  signup: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

export const AuthContext = createContext<Auth | null>(null)

export function useAuth(): Auth {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('useAuth must be used inside AuthProvider')
  return auth
}
