import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import Spinner from '../../components/Spinner.tsx'
import { errorMessage } from '../../lib/api.ts'
import { useAuth } from './context.ts'
import { inputClass, primaryButtonClass } from '../../lib/styles.ts'

const COPY = {
  login: {
    title: 'Log in',
    pending: 'Logging in…',
    prompt: 'New here?',
    linkTo: '/signup',
    linkText: 'Create an account',
  },
  signup: {
    title: 'Create account',
    pending: 'Creating account…',
    prompt: 'Already have an account?',
    linkTo: '/login',
    linkText: 'Log in',
  },
}

export default function AuthForm({ mode }: { mode: 'login' | 'signup' }) {
  const auth = useAuth()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const copy = COPY[mode]

  // Covers both arriving already logged in and a successful submit.
  if (auth.user) {
    return <Navigate to={location.state?.from ?? '/'} replace />
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setPending(true)
    try {
      await auth[mode](email, password)
    } catch (err) {
      setError(errorMessage(err))
      setPending(false)
    }
  }

  return (
    <main className="flex min-h-svh items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-8 shadow-sm motion-safe:animate-fade-up">
        <p className="text-sm font-medium text-teal-700">Care Intake</p>
        <h1 className="mt-1 text-2xl font-semibold">{copy.title}</h1>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <label className="block text-sm font-medium text-slate-700">
            Email
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Password
            <input
              type="password"
              autoComplete={
                mode === 'login' ? 'current-password' : 'new-password'
              }
              required
              minLength={mode === 'signup' ? 8 : undefined}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
            />
          </label>
          {mode === 'signup' && (
            <p className="text-sm text-slate-500">Use at least 8 characters.</p>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            className={`${primaryButtonClass} flex w-full items-center justify-center gap-2`}
          >
            {pending && <Spinner />}
            {pending ? copy.pending : copy.title}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          {copy.prompt}{' '}
          <Link
            to={copy.linkTo}
            state={location.state}
            className="font-medium text-teal-700 hover:underline"
          >
            {copy.linkText}
          </Link>
        </p>
      </div>
    </main>
  )
}
