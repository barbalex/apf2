import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  UNREGISTER_WAIT_MS,
  dropCachesAndWorker,
} from './dropCachesAndWorker.ts'
import { isAppUpdateRunning, reloadAfterUpdate } from './reloadAfterUpdate.ts'

vi.mock('./dropCachesAndWorker.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./dropCachesAndWorker.ts')>()),
  dropCachesAndWorker: vi.fn(),
}))

const cleanup = vi.mocked(dropCachesAndWorker)
const reload = vi.fn()
const fetchPage = vi.fn()
const beforeReload = vi.fn()
const onError = vi.fn()
let cancel: (() => void) | undefined

beforeEach(() => {
  vi.useFakeTimers()
  vi.clearAllMocks()
  cleanup.mockResolvedValue()
  fetchPage.mockResolvedValue({ ok: true })
  vi.stubGlobal('fetch', fetchPage)
  vi.stubGlobal('window', {
    location: { href: 'https://example.test/Daten?existing=1#form', reload },
  })
})

afterEach(() => {
  cancel?.()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('reloadAfterUpdate', () => {
  it('waits for cleanup, then retries a navigation that leaves the document alive only once', async () => {
    const pending = Promise.withResolvers<void>()
    cleanup.mockReturnValue(pending.promise)
    cancel = reloadAfterUpdate({ beforeReload, onError })
    expect(isAppUpdateRunning()).toBe(true)
    expect(reload).not.toHaveBeenCalled()

    pending.resolve()
    await vi.advanceTimersByTimeAsync(0)
    expect(beforeReload).toHaveBeenCalledTimes(1)
    expect(reload).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(15_000)
    expect(reload).toHaveBeenCalledTimes(2)
    expect(onError).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(15_000)
    expect(onError).toHaveBeenCalledWith(
      new Error('App update: navigation did not complete'),
    )
    expect(isAppUpdateRunning()).toBe(false)
    await vi.advanceTimersByTimeAsync(60_000)
    expect(reload).toHaveBeenCalledTimes(2)
  })

  it('lets the cleanup take the time a held-back unregistration needs, then times out', async () => {
    const pending = Promise.withResolvers<void>()
    cleanup.mockReturnValue(pending.promise)
    cancel = reloadAfterUpdate({ beforeReload, onError })

    await vi.advanceTimersByTimeAsync(15_000)
    expect(onError).not.toHaveBeenCalled()
    expect(isAppUpdateRunning()).toBe(true)
    await vi.advanceTimersByTimeAsync(UNREGISTER_WAIT_MS)
    expect(onError).toHaveBeenCalledWith(
      new Error('App update: timed out while removing the worker and caches'),
    )
    expect(cleanup.mock.calls[0]?.[0]?.aborted).toBe(true)
    expect(isAppUpdateRunning()).toBe(false)
    pending.resolve()
    await vi.advanceTimersByTimeAsync(60_000)
    expect(reload).not.toHaveBeenCalled()
    expect(onError).toHaveBeenCalledTimes(1)
  })

  it('names a page request that never answers and keeps the cached app', async () => {
    fetchPage.mockReturnValue(Promise.withResolvers<Response>().promise)
    cancel = reloadAfterUpdate({ beforeReload, onError })

    await vi.advanceTimersByTimeAsync(15_000)
    expect(onError).toHaveBeenCalledExactlyOnceWith(
      new Error('App update: timed out while requesting the page'),
    )
    expect(cleanup).not.toHaveBeenCalled()
    expect(reload).not.toHaveBeenCalled()
    expect(isAppUpdateRunning()).toBe(false)
  })

  it('keeps the offline cache and reports a rejected page fetch instead of navigating', async () => {
    const error = new TypeError('Failed to fetch')
    fetchPage.mockRejectedValue(error)
    cancel = reloadAfterUpdate({ beforeReload, onError })

    await vi.advanceTimersByTimeAsync(60_000)
    expect(onError).toHaveBeenCalledExactlyOnceWith(error)
    expect(cleanup).not.toHaveBeenCalled()
    expect(reload).not.toHaveBeenCalled()
    expect(isAppUpdateRunning()).toBe(false)
    const url = fetchPage.mock.calls[0]?.[0] as URL
    expect(url.pathname).toBe('/Daten')
    expect(url.searchParams.get('existing')).toBe('1')
    expect(url.searchParams.has('_appUpdate')).toBe(true)
  })

  it('reports cleanup failure without deleting more state or navigating', async () => {
    const error = new Error('Unregister failed')
    cleanup.mockRejectedValue(error)
    cancel = reloadAfterUpdate({ beforeReload, onError })

    await vi.advanceTimersByTimeAsync(60_000)
    expect(onError).toHaveBeenCalledExactlyOnceWith(error)
    expect(beforeReload).not.toHaveBeenCalled()
    expect(reload).not.toHaveBeenCalled()
    expect(isAppUpdateRunning()).toBe(false)
  })

  it('honours the persisted reload limit before navigating again', async () => {
    beforeReload.mockImplementationOnce(() => {
      throw new Error('App update: reload limit reached')
    })
    cancel = reloadAfterUpdate({ beforeReload, onError })

    await vi.advanceTimersByTimeAsync(60_000)
    expect(reload).not.toHaveBeenCalled()
    expect(onError).toHaveBeenCalledExactlyOnceWith(
      new Error('App update: reload limit reached'),
    )
  })

  it('cancels pending work when the component unmounts, including StrictMode remounts', async () => {
    const pending = Promise.withResolvers<void>()
    cleanup.mockReturnValue(pending.promise)
    cancel = reloadAfterUpdate({ beforeReload, onError })
    cancel()
    pending.resolve()
    await vi.advanceTimersByTimeAsync(60_000)
    expect(beforeReload).not.toHaveBeenCalled()
    expect(reload).not.toHaveBeenCalled()
    expect(onError).not.toHaveBeenCalled()
    expect(isAppUpdateRunning()).toBe(false)
  })
})
