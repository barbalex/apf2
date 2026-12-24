/**
 * Unregister before dropping caches: activation can otherwise reload the
 * page while its worker's precache is already gone. Unregistering
 * does not detach the current document's controller. Shared by VersionCheck's
 * update handshake and the vite:preloadError recovery — must stay
 * importable from the entry chunk, so it must not depend on app code.
 *
 * Chromium holds unregister()'s promise back while a newer worker version is
 * installing — and the page's own register() call starts exactly that
 * download whenever it loads after a deploy. The promise settles the moment
 * that worker is installed, and the wait is worth it: the worker stores its
 * files one at a time and never revisits one, so a precache deleted
 * underneath it stays incomplete (index.html is among the first to go).
 * Past the bound the cleanup continues anyway: an updated app without a
 * complete offline copy beats one that keeps reporting a failed update.
 */
export const UNREGISTER_WAIT_MS = 120_000

// resolves with true once `work` settles and with false once `ms` has
// passed; rejects when `signal` aborts or `work` fails — whichever is first
const settleWithin = (
  work: Promise<unknown>,
  ms: number,
  signal?: AbortSignal,
): Promise<boolean> =>
  new Promise((resolve, reject) => {
    const finish = (outcome: () => void) => {
      clearTimeout(timer)
      signal?.removeEventListener('abort', onAbort)
      outcome()
    }
    const onAbort = () => finish(() => reject(signal?.reason))
    const timer = setTimeout(() => finish(() => resolve(false)), ms)
    signal?.addEventListener('abort', onAbort)
    if (signal?.aborted) onAbort()
    work.then(
      () => finish(() => resolve(true)),
      (error) => finish(() => reject(error)),
    )
  })

export const dropCachesAndWorker = async (signal?: AbortSignal) => {
  signal?.throwIfAborted()
  if ('serviceWorker' in navigator) {
    const registration = await navigator.serviceWorker.getRegistration()
    signal?.throwIfAborted()
    if (registration) {
      const unregistered = registration.unregister()
      const settled = await settleWithin(
        unregistered,
        UNREGISTER_WAIT_MS,
        signal,
      )
      if (!settled) {
        // it settles once the new worker is installed. Nothing waits for it,
        // but a failure arriving then must not go unhandled
        unregistered.catch((error) => {
          console.warn('Cannot unregister the service worker', error)
        })
      }
    }
  }
  signal?.throwIfAborted()
  if (typeof caches === 'undefined') return
  const cacheKeys = await caches.keys()
  signal?.throwIfAborted()
  await Promise.all(cacheKeys.map((key) => caches.delete(key)))
}
