import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { store } from '../store/store.ts'
import { userAtom } from '../store/user.ts'
import { apiCount, apiFetch, ApiError, rpc, rpcCount } from './api.ts'

const expiredToken = `e30.${Buffer.from(
  JSON.stringify({ exp: 0 }),
).toString('base64url')}.signature`

const unauthenticatedUser = { name: '', token: null, id: null }

const installExpiredSession = () => {
  store.set(userAtom, {
    name: 'test',
    token: expiredToken,
    id: 'test-id',
  })
}

describe('expired API sessions', () => {
  const fetchMock = vi.fn<typeof fetch>()

  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
    vi.stubGlobal('window', { location: { hostname: 'localhost' } })
  })

  afterEach(() => {
    store.set(userAtom, unauthenticatedUser)
    vi.unstubAllGlobals()
  })

  it('blocks the whole batch when the first lookup clears an expired session', async () => {
    installExpiredSession()

    const requests = [
      apiFetch('/tpop_apberrelevant_grund_werte?select=code,text'),
      apiFetch('/ch_administrative_unit?select=text'),
      apiCount('/tpop'),
      rpcCount('query_tpop', {}),
    ]
    await Promise.all(requests.map(async (request) => {
      await expect(request).rejects.toBeInstanceOf(ApiError)
      await expect(request).rejects.toMatchObject({ status: 401 })
    }))

    expect(store.get(userAtom).token).toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('still allows the unauthenticated login request', async () => {
    store.set(userAtom, unauthenticatedUser)
    fetchMock.mockResolvedValue(Response.json({}))

    await rpc('login', {}, { allowAnonymous: true })

    expect(fetchMock).toHaveBeenCalledOnce()
    const options = fetchMock.mock.calls[0]?.[1]
    expect(new Headers(options?.headers).has('authorization')).toBe(false)
  })
})
