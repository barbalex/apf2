import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { dropCachesAndWorker } from './dropCachesAndWorker.ts'

const unregister = vi.fn()
const keys = vi.fn()
const deleteCache = vi.fn()

beforeEach(() => {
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
  vi.unstubAllGlobals()
})

describe('dropCachesAndWorker', () => {
  it('leaves caches intact until unregistration completes', async () => {
    const pending = Promise.withResolvers<boolean>()
    unregister.mockReturnValue(pending.promise)
    const work = dropCachesAndWorker()
    await Promise.resolve()
    expect(unregister).toHaveBeenCalledOnce()
    expect(keys).not.toHaveBeenCalled()
    expect(deleteCache).not.toHaveBeenCalled()
    pending.resolve(true)
    await work
    expect(deleteCache).toHaveBeenCalledExactlyOnceWith('precache')
  })

  it('preserves caches and surfaces an unregistration failure', async () => {
    const error = new Error('Unregister failed')
    unregister.mockRejectedValue(error)
    await expect(dropCachesAndWorker()).rejects.toThrow(error)
    expect(deleteCache).not.toHaveBeenCalled()
  })

  it('does not delete caches after a timed-out unregistration eventually finishes', async () => {
    const pending = Promise.withResolvers<boolean>()
    unregister.mockReturnValue(pending.promise)
    const controller = new AbortController()
    const work = dropCachesAndWorker(controller.signal)
    await Promise.resolve()
    controller.abort()
    pending.resolve(true)
    await expect(work).rejects.toThrow('aborted')
    expect(deleteCache).not.toHaveBeenCalled()
  })
})
