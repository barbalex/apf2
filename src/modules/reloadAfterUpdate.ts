import {
  UNREGISTER_WAIT_MS,
  dropCachesAndWorker,
} from './dropCachesAndWorker.ts'

const WAIT_MS = 15_000
let updateRunning = false

export const isAppUpdateRunning = () => updateRunning

export const reloadAfterUpdate = ({
  beforeReload,
  onError,
}: {
  beforeReload: () => void
  onError: (error: unknown) => void
}) => {
  const controller = new AbortController()
  updateRunning = true
  let timer: ReturnType<typeof setTimeout> | undefined
  // what the watchdog interrupts is what the reported error names
  let step = 'requesting the page'

  const cancel = () => {
    if (controller.signal.aborted) return
    clearTimeout(timer)
    controller.abort()
    updateRunning = false
  }
  const fail = (error: unknown) => {
    if (controller.signal.aborted) return
    cancel()
    onError(error)
  }
  const watchdog = (ms: number) => {
    clearTimeout(timer)
    timer = setTimeout(
      () => fail(new Error(`App update: timed out while ${step}`)),
      ms,
    )
  }
  const reload = () => {
    if (controller.signal.aborted) return
    try {
      beforeReload()
      window.location.reload()
    } catch (error) {
      fail(error)
    }
  }

  watchdog(WAIT_MS)
  // A normal fetch of "/" can hit the worker's precache even with
  // cache: 'no-store'. An unrecognised query forces a network check
  // before removing the offline copy or attempting a navigation.
  const url = new URL(window.location.href)
  url.searchParams.set('_appUpdate', String(Date.now()))
  void fetch(url, { cache: 'no-store', signal: controller.signal })
    .then(async (response) => {
      if (!response.ok) {
        throw new Error(`App update: page request failed (${response.status})`)
      }
      step = 'removing the worker and caches'
      // the browser may first be downloading a newer worker
      watchdog(UNREGISTER_WAIT_MS + WAIT_MS)
      await dropCachesAndWorker(controller.signal)
    })
    .then(() => {
      if (controller.signal.aborted) return
      clearTimeout(timer)
      // reload() returns before navigation succeeds. Keep a watchdog in
      // this document: a rejected/cancelled navigation may leave it alive.
      timer = setTimeout(() => {
        timer = setTimeout(
          () => fail(new Error('App update: navigation did not complete')),
          WAIT_MS,
        )
        reload()
      }, WAIT_MS)
      reload()
    })
    .catch(fail)

  return cancel
}
