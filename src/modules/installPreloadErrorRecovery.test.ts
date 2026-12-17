import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// like the telemetry tests: the module touches window/localStorage only
// inside its functions — tests load a fresh instance per case with the
// browser globals replaced.
const loadModule = async () => {
  vi.resetModules()
  return await import('./installPreloadErrorRecovery.ts')
}

const addEventListenerMock = vi.fn()
const reloadMock = vi.fn()
const reportError = vi.hoisted(() => vi.fn())
vi.mock('./errorTelemetry.ts', () => ({ reportError }))
const cleanup = vi.hoisted(() => vi.fn<() => Promise<void>>())
vi.mock('./dropCachesAndWorker.ts', () => ({ dropCachesAndWorker: cleanup }))

const firePreloadError = async () => {
  const handler = addEventListenerMock.mock.calls.at(-1)?.[1]
  handler({})
  // recover() is fire-and-forget from the listener: let it settle
  await new Promise((resolve) => setTimeout(resolve, 0))
}

beforeEach(() => {
  addEventListenerMock.mockClear()
  reloadMock.mockClear()
  reportError.mockClear()
  cleanup.mockReset()
  cleanup.mockResolvedValue()
  localStorage.clear()
  vi.stubGlobal('window', {
    addEventListener: addEventListenerMock,
    location: { reload: reloadMock, pathname: '/Daten/Projekte/test' },
  })
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.resetModules()
})

describe('installPreloadErrorRecovery', () => {
  it('reloads on the first vite:preloadError', async () => {
    const { installPreloadErrorRecovery } = await loadModule()

    installPreloadErrorRecovery()
    expect(addEventListenerMock).toHaveBeenCalledWith(
      'vite:preloadError',
      expect.any(Function),
    )
    await firePreloadError()

    expect(reloadMock).toHaveBeenCalledTimes(1)
  })

  it('reloads at most MAX_ATTEMPTS times', async () => {
    const { installPreloadErrorRecovery } = await loadModule()

    installPreloadErrorRecovery()
    for (let i = 0; i < 4; i++) await firePreloadError()

    expect(reloadMock).toHaveBeenCalledTimes(3)
    // giving up is silent: the error that caused it is what gets reported
    expect(reportError).not.toHaveBeenCalled()
  })

  it('reports a failed cache cleanup and reloads anyway', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    cleanup.mockRejectedValueOnce(new Error('caches locked'))
    const { installPreloadErrorRecovery } = await loadModule()

    installPreloadErrorRecovery()
    await firePreloadError()

    expect(reportError.mock.calls).toEqual([
      ['manual', new Error('caches locked')],
    ])
    expect(reloadMock).toHaveBeenCalledTimes(1)
  })

  it('starts fresh after the attempt window expired', async () => {
    const { installPreloadErrorRecovery } = await loadModule()

    installPreloadErrorRecovery()
    for (let i = 0; i < 6; i++) await firePreloadError()
    expect(reloadMock).toHaveBeenCalledTimes(3)

    // age out the counter: a much-later incident gets new attempts
    const raw = JSON.parse(
      localStorage.getItem('preloadErrorRecoveryAttempts') ?? '{}',
    ) as {
      attempts: number
      startedAt: number
    }
    localStorage.setItem(
      'preloadErrorRecoveryAttempts',
      JSON.stringify({ ...raw, startedAt: Date.now() - 6 * 60 * 1000 }),
    )
    await firePreloadError()

    expect(reloadMock).toHaveBeenCalledTimes(4)
  })
})
