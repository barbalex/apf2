import { describe, expect, it } from 'vitest'

import {
  getPendingUpdateAction,
  isVersionAtLeast,
  MAX_UPDATE_ATTEMPTS,
} from './appUpdate.ts'

const appVersion = '1.137.96'
const startedAt = Date.UTC(2026, 11, 10, 12, 0, 0)
const now = startedAt + 60_000

describe('isVersionAtLeast', () => {
  it('compares the numeric segments', () => {
    expect(isVersionAtLeast('1.137.96', '1.137.95')).toBe(true)
    expect(isVersionAtLeast('1.137.96', '1.137.96')).toBe(true)
    expect(isVersionAtLeast('1.137.96', '1.137.97')).toBe(false)
    expect(isVersionAtLeast('1.138.0', '1.137.99')).toBe(true)
    expect(isVersionAtLeast('2.0.0', '1.999.999')).toBe(true)
  })

  it('sorts patch numbers numerically, not as strings', () => {
    expect(isVersionAtLeast('1.137.100', '1.137.99')).toBe(true)
  })

  it('pads a missing segment with zero', () => {
    expect(isVersionAtLeast('1.138', '1.137.96')).toBe(true)
    expect(isVersionAtLeast('1.137', '1.137.0')).toBe(true)
  })

  it('falls back to the string for versions that are not numeric', () => {
    expect(isVersionAtLeast('999.0.0-update-test', '999.0.0-update-test')).toBe(
      true,
    )
    expect(isVersionAtLeast('1.137.96', '999.0.0-update-test')).toBe(false)
    expect(isVersionAtLeast('1.137.96-rc.1', '1.137.96')).toBe(false)
    expect(isVersionAtLeast('1.137.96', '1.137.96-rc.1')).toBe(false)
  })
})

describe('getPendingUpdateAction', () => {
  it('has nothing to do without a pending update', () => {
    expect(getPendingUpdateAction({ pending: null, appVersion, now })).toBe(
      'none',
    )
  })

  it('resumes while the bundle is behind and reloads are left', () => {
    for (const attempts of [0, MAX_UPDATE_ATTEMPTS - 1]) {
      expect(
        getPendingUpdateAction({
          pending: { target: '1.137.97', attempts, startedAt },
          appVersion,
          now,
        }),
      ).toBe('resume')
    }
  })

  it('clears an update whose target the bundle is or has passed', () => {
    // regression: compared as strings, the newest bundle counted as stale
    // towards an older target — it reloaded up to the limit and reported
    // "App update: reload limit reached" while being up to date
    for (const target of ['1.137.96', '1.137.95', '1.136.200']) {
      for (const pending of [
        { target, attempts: 0, startedAt },
        { target, attempts: MAX_UPDATE_ATTEMPTS, startedAt: startedAt - 1 },
      ]) {
        expect(getPendingUpdateAction({ pending, appVersion, now })).toBe(
          'none',
        )
      }
    }
  })

  it('fails once the reloads are exhausted', () => {
    expect(
      getPendingUpdateAction({
        pending: {
          target: '1.137.97',
          attempts: MAX_UPDATE_ATTEMPTS,
          startedAt,
        },
        appVersion,
        now,
      }),
    ).toBe('failed')
  })

  it('fails once the handshake timed out', () => {
    const fiveMinutesAgo = now - 5 * 60 * 1000
    expect(
      getPendingUpdateAction({
        pending: {
          target: '1.137.97',
          attempts: 0,
          startedAt: fiveMinutesAgo - 1,
        },
        appVersion,
        now,
      }),
    ).toBe('failed')
    // the last moment inside the window still resumes
    expect(
      getPendingUpdateAction({
        pending: { target: '1.137.97', attempts: 0, startedAt: fiveMinutesAgo },
        appVersion,
        now,
      }),
    ).toBe('resume')
  })
})
