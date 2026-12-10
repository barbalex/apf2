/**
 * Unregister before dropping caches: activation can otherwise reload
 * the page while its worker's precache is already gone. Unregistering
 * does not detach the current document's controller. Shared by VersionCheck's
 * update handshake and the vite:preloadError recovery — must stay
 * importable from the entry chunk, so it must not depend on app code.
 */
export const dropCachesAndWorker = async (signal?: AbortSignal) => {
  signal?.throwIfAborted()
  if ('serviceWorker' in navigator) {
    const registration = await navigator.serviceWorker.getRegistration()
    signal?.throwIfAborted()
    await registration?.unregister()
  }
  signal?.throwIfAborted()
  if (typeof caches === 'undefined') return
  const cacheKeys = await caches.keys()
  signal?.throwIfAborted()
  await Promise.all(cacheKeys.map((key) => caches.delete(key)))
}
