import { useEffect, useState } from 'react'
import { api, ApiError, errorMessage } from './api.ts'

interface Result<T> {
  request: string
  data?: T
  error?: string
  status?: number
}

/** Loads a GET endpoint. With neither data nor error, it is still loading. */
export function useApi<T>(path: string) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<Result<T>>()
  const request = `${attempt} ${path}`

  useEffect(() => {
    // Drops the answer to a request that has since been replaced.
    let stale = false
    api<T>(path)
      .then((data) => {
        if (!stale) setResult({ request, data })
      })
      .catch((err) => {
        if (stale) return
        const status = err instanceof ApiError ? err.status : undefined
        setResult({ request, error: errorMessage(err), status })
      })
    return () => {
      stale = true
    }
  }, [path, request])

  const current = result?.request === request ? result : undefined

  return {
    data: current?.data,
    error: current?.error,
    status: current?.status,
    retry: () => setAttempt((count) => count + 1),
  }
}
