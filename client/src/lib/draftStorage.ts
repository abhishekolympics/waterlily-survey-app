// Unfinished surveys, kept for this browser tab only. Keys include the user, so
// someone else signing in to the same tab does not see them.
const prefix = (userId: number) => `draft:${userId}:`

// Storage can be full or blocked. The survey still works, it just is not saved.
function attempt<T>(action: () => T): T | undefined {
  try {
    return action()
  } catch {
    return undefined
  }
}

export function loadDraft<T>(userId: number, slug: string): T | undefined {
  return attempt(() => {
    const saved = sessionStorage.getItem(prefix(userId) + slug)
    return saved === null ? undefined : (JSON.parse(saved) as T)
  })
}

export function saveDraft<T>(userId: number, slug: string, draft: T): void {
  attempt(() =>
    sessionStorage.setItem(prefix(userId) + slug, JSON.stringify(draft)),
  )
}

export function clearDraft(userId: number, slug: string): void {
  attempt(() => sessionStorage.removeItem(prefix(userId) + slug))
}

export function clearUserDrafts(userId: number): void {
  attempt(() => {
    for (const key of Object.keys(sessionStorage)) {
      if (key.startsWith(prefix(userId))) sessionStorage.removeItem(key)
    }
  })
}
