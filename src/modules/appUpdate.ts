// the update handshake between reloads: a stale bundle persists the
// version it is updating to (see VersionCheck), the bundle loading after
// the reload decides from it whether to clear, continue or give up

export interface PendingUpdate {
  target: string
  attempts: number
  startedAt: number
}

// the handshake gives up after this many reloads or this much time — a
// stubborn service worker must not be able to trap the app in a reload loop
export const MAX_UPDATE_ATTEMPTS = 3
export const GIVE_UP_AFTER_MS = 5 * 60 * 1000

const numericSegments = (version: string): number[] | null => {
  const segments = version.split('.').map(Number)
  return segments.every((n) => Number.isSafeInteger(n) && n >= 0) ? segments : (
      null
    )
}

/**
 * Compares the app's own versions ("1.137.96") numerically per segment,
 * so 1.137.100 > 1.137.99. Other shapes (a test target, a prerelease)
 * fall back to the string: only the identical string counts as reached.
 */
export const isVersionAtLeast = (version: string, target: string): boolean => {
  if (version === target) return true
  const own = numericSegments(version)
  const wanted = numericSegments(target)
  if (!own || !wanted) return false
  const length = Math.max(own.length, wanted.length)
  for (let i = 0; i < length; i++) {
    const difference = (own[i] ?? 0) - (wanted[i] ?? 0)
    if (difference !== 0) return difference > 0
  }
  return true
}

// true while an update may reload again: attempts not exhausted, not
// timed out. Whether this bundle is still behind the target is its
// caller's — constant for the lifetime of a document
export const hasUpdateAttemptsLeft = (
  pending: PendingUpdate,
  now = Date.now(),
) =>
  pending.attempts < MAX_UPDATE_ATTEMPTS &&
  now - pending.startedAt <= GIVE_UP_AFTER_MS

export type PendingUpdateAction = 'none' | 'resume' | 'failed'

/**
 * What a bundle mounting with a persisted pending update does:
 * - none: it is the target — or has moved past it. A second deploy can
 *   land while an update is under way, or the update is interrupted (tab
 *   closed, laptop asleep) and the app is reopened once the server moved
 *   on. The update is done: demanding the exact target reloaded the
 *   newest bundle up to the limit and then reported a failure
 * - resume: this bundle is still behind and may reload again
 * - failed: still behind, attempts exhausted or timed out
 */
export const getPendingUpdateAction = ({
  pending,
  appVersion,
  now = Date.now(),
}: {
  pending: PendingUpdate | null
  appVersion: string
  now?: number | undefined
}): PendingUpdateAction => {
  if (!pending) return 'none'
  if (isVersionAtLeast(appVersion, pending.target)) return 'none'
  return hasUpdateAttemptsLeft(pending, now) ? 'resume' : 'failed'
}
