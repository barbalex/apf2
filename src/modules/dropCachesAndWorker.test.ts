import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  UNREGISTER_WAIT_MS,
  dropCachesAndWorker,
} from './dropCachesAndWorker.ts'

const unregister = vi.fn()
const keys = vi.fn()
const deleteCache = vi.fn()

beforeEach(() => {
  vi.useFakeTimers()
  unregister.mockReset().mockResolvedValue(true)
  keys.mockReset().mockResolvedValue(['precache'])
  deleteCache.mockReset().mockResolvedValue(true)
  vi.stubGlobal('navigator', {
    serviceWorker: {
      getRegistration: vi.fn().mockResolvedValue({ unregister }),
    },
  })
  vi.stubGlobal('caches', { keys, delete: deleteCache })
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('dropCachesAndWorker', () => {
  it('drops the caches only once unregistration completed, however long it takes', async () => {
    const pending = Promise.withResolvers<boolean>()
    unregister.mockReturnValue(pending.promise)
    const work = dropCachesAndWorker()
    await vi.advanceTimersByTimeAsync(30_000)
    expect(unregister).toHaveBeenCalledOnce()
    expect(deleteCache).not.toHaveBeenCalled()
    pending.resolve(true)
    await work
    expect(deleteCache).toHaveBeenCalledExactlyOnceWith('precache')
  })

  it('stops waiting for a held-back unregistration at the bound', async () => {
    unregister.mockReturnValue(Promise.withResolvers<boolean>().promise)
    const work = dropCachesAndWorker()
    await vi.advanceTimersByTimeAsync(UNREGISTER_WAIT_MS - 1)
    expect(deleteCache).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    await work
    expect(deleteCache).toHaveBeenCalledExactlyOnceWith('precache')
  })

  it('keeps a failure that arrives after it stopped waiting handled', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const pending = Promise.withResolvers<boolean>()
    unregister.mockReturnValue(pending.promise)
    const work = dropCachesAndWorker()
    await vi.advanceTimersByTimeAsync(UNREGISTER_WAIT_MS)
    await work
    pending.reject(new Error('unregister failed late'))
    await vi.advanceTimersByTimeAsync(0)
    expect(console.warn).toHaveBeenCalledOnce()
    expect(deleteCache).toHaveBeenCalledExactlyOnceWith('precache')
  })

  it('preserves caches and surfaces an unregistration failure', async () => {
    const error = new Error('Unregister failed')
    unregister.mockRejectedValue(error)
    await expect(dropCachesAndWorker()).rejects.toThrow(error)
    expect(deleteCache).not.toHaveBeenCalled()
  })

  it('stops waiting when aborted and deletes no caches afterwards', async () => {
    unregister.mockReturnValue(Promise.withResolvers<boolean>().promise)
    const controller = new AbortController()
    const work = dropCachesAndWorker(controller.signal)
    await vi.advanceTimersByTimeAsync(0)
    controller.abort()
    await expect(work).rejects.toThrow('aborted')
    await vi.advanceTimersByTimeAsync(UNREGISTER_WAIT_MS)
    expect(deleteCache).not.toHaveBeenCalled()
  })
})
