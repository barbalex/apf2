import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// like the telemetry tests: the module touches window/localStorage only
// inside its functions — tests load a fresh instance per case with the
// browser globals replaced. dropCachesAndWorker's caches/serviceWorker
// access throws (ReferenceError) in node and is caught, so no stubbing
// needed there.
const loadModule = async () => {
  vi.resetModules()
  return await import('./installPreloadErrorRecovery.ts')
}

const addEventListenerMock = vi.fn()
const reloadMock = vi.fn()
const reportError = vi.hoisted(() => vi.fn())
vi.mock('./errorTelemetry.ts', () => ({ reportError }))
const messagesError = new Error(
  'Unable to preload CSS for https://apflora.ch/assets/Messages-CvdVKxop.css',
)

const firePreloadError = async (payload?: Error) => {
  const handler = addEventListenerMock.mock.calls.at(-1)?.[1]
  handler({ payload })
  // recover() is fire-and-forget from the listener: let it settle
  await new Promise((resolve) => setTimeout(resolve, 0))
}

beforeEach(() => {
  addEventListenerMock.mockClear()
  reloadMock.mockClear()
  reportError.mockClear()
  const session = new Map<string, string>()
  vi.stubGlobal('sessionStorage', {
    getItem: (key: string) => session.get(key) ?? null,
    setItem: (key: string, value: string) => session.set(key, value),
    removeItem: (key: string) => session.delete(key),
  })
  localStorage.clear()
  vi.stubGlobal('window', {
    addEventListener: addEventListenerMock,
    location: { reload: reloadMock, pathname: '/Daten/Projekte/test' },
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetModules()
})

describe('installPreloadErrorRecovery', () => {
  it('only confirms a Messages CSS recovery once, on a mount after reload', async () => {
    const first = await loadModule()
    first.installPreloadErrorRecovery()
    await firePreloadError(messagesError)
    first.reportMessagesCssRecovery()
    expect(reportError).not.toHaveBeenCalled()

    const next = await loadModule()
    next.installPreloadErrorRecovery()
    expect(reportError).not.toHaveBeenCalled()
    next.reportMessagesCssRecovery()
    next.reportMessagesCssRecovery()
    expect(reportError.mock.calls).toEqual([
      ['manual', 'Messages CSS recovery: component mounted after reload'],
    ])
  })

  it('does not count another chunk or an expired marker as a recovery', async () => {
    const first = await loadModule()
    first.installPreloadErrorRecovery()
    await firePreloadError(
      new Error('Unable to preload CSS for /assets/Other-123.css'),
    )
    const next = await loadModule()
    next.installPreloadErrorRecovery()
    next.reportMessagesCssRecovery()
    await firePreloadError(messagesError)
    const last = await loadModule()
    last.installPreloadErrorRecovery()
    vi.spyOn(Date, 'now').mockReturnValueOnce(Date.now() + 6 * 60 * 1000)
    last.reportMessagesCssRecovery()
    expect(reportError).not.toHaveBeenCalled()
  })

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
    for (let i = 0; i < 4; i++) await firePreloadError(messagesError)

    expect(reloadMock).toHaveBeenCalledTimes(3)
    expect(reportError.mock.calls).toEqual([
      ['manual', 'Messages CSS recovery: reload limit reached'],
    ])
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
