export class ApiError extends Error {
  status: number
  /** Per-question messages, sent when a submission fails validation. */
  fields?: Record<string, string>

  constructor(message: string, status: number, fields?: Record<string, string>) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fields = fields
  }
}

export function errorMessage(error: unknown): string {
  return error instanceof ApiError
    ? error.message
    : 'Something went wrong. Please try again.'
}

let onUnauthorized = () => {}

/** Sets what happens when the server says there is no valid session. */
export function setUnauthorizedHandler(handler: () => void): void {
  onUnauthorized = handler
}

/** Calls the server. A body makes it a POST unless a method is given. */
export async function api<T>(
  path: string,
  { method, body }: { method?: 'GET' | 'POST'; body?: unknown } = {},
): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method: method ?? (body === undefined ? 'GET' : 'POST'),
      credentials: 'include',
      headers:
        body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError('Cannot reach the server. Check your connection.', 0)
  }

  // A 204 has no body, and a proxy error page is not JSON.
  const data = await response.json().catch(() => undefined)

  if (!response.ok) {
    if (response.status === 401) onUnauthorized()
    throw new ApiError(
      data?.error ?? 'Something went wrong. Please try again.',
      response.status,
      data?.fields,
    )
  }
  return data as T
}
