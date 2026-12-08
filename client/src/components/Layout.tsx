import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router'
import { errorMessage } from '../lib/api.ts'
import { useAuth } from '../features/auth/context.ts'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  isActive
    ? 'font-medium text-teal-700'
    : 'text-slate-600 transition-colors hover:text-slate-900'

export default function Layout() {
  const { user, logout } = useAuth()
  const [error, setError] = useState('')

  async function handleLogout() {
    setError('')
    try {
      await logout()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <>
      <header className="border-b border-slate-200 bg-white">
        <nav className="mx-auto flex max-w-2xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3 text-sm">
          <Link to="/" className="mr-2 text-base font-semibold text-teal-800">
            Care Intake
          </Link>
          <NavLink to="/" end className={linkClass}>
            Survey
          </NavLink>
          <NavLink to="/responses" className={linkClass}>
            My responses
          </NavLink>
          <span className="ml-auto truncate text-slate-500">{user?.email}</span>
          <button
            type="button"
            onClick={handleLogout}
            className="cursor-pointer text-slate-600 hover:text-slate-900"
          >
            Log out
          </button>
        </nav>
      </header>
      <main className="mx-auto max-w-2xl px-4 py-8">
        {error && (
          <p role="alert" className="mb-4 text-sm text-red-700">
            {error}
          </p>
        )}
        <Outlet />
      </main>
    </>
  )
}
