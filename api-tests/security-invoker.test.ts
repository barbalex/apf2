import { beforeAll, describe, expect, it } from 'vitest'

import {
  assertBackendAvailable,
  mintToken,
  pgrst,
  psqlJson,
} from './helpers.ts'

// A view runs as its owner unless security_invoker is set — and the views
// here are owned by postgres, who bypasses RLS. So a reader restricted to a
// few arts read every art's rows through such a view. 0064 fixed the legacy
// views, 0067 the quality-control views of issues 840/847. The catalog
// check keeps the next view from reopening the gap (pgrls VIEW001 is not
// run in CI); the request checks show what the gap meant in practice.
//
// Running as the caller also puts the RLS policies into the plan, and they
// mislead the planner: CURRENT_USER inside an OR is scored at ~2 %, so every
// table looks tiny and joins with a laddered shape turn into nested loops
// over all row pairs (the two zielrelevante views took 50–70 s per request
// that way — see the comment in 01_qk_views.sql). The time bound is what
// catches the next view that does it. Measured unfiltered on the notebook:
// under half a second for each; 5 s leaves room for a slow machine, and six
// times that still fits the test timeout.

const VIEWS_WITHOUT_INVOKER = `select c.relname
  from pg_class c
  where c.relnamespace = 'apflora'::regnamespace
    and c.relkind in ('v', 'm')
    and not (coalesce(c.reloptions, '{}') @> array['security_invoker=true'])`

const QK_VIEWS = [
  'v_q_tpopmassn_datum_jahr',
  'v_q_tpopfeldkontr_datum_jahr',
  'v_q_tpopfreiwkontr_datum_jahr',
  'v_q_anpflanzung_ohne_zielrelevante_einheit',
  'v_q_anpflanzung_zielrelevante_einheit_falsch',
  'v_q_anpflanzung_zielrelevante_anzahl_falsch',
]

const SECONDS = 1000

describe('security_invoker', () => {
  beforeAll(async () => {
    await assertBackendAvailable()
  })

  it('every view in the apflora schema runs as its caller', () => {
    const views = psqlJson<{ relname: string }>(VIEWS_WITHOUT_INVOKER)
    expect(views.map((v) => v.relname)).toEqual([])
  })

  it('the quality-control views hold rows a manager can read — quickly', async () => {
    // without rows the next test would pass for the wrong reason
    let rows = 0
    for (const view of QK_VIEWS) {
      const started = Date.now()
      const res = await pgrst(`/${view}?select=ap_id`, {
        token: mintToken('apflora_manager', 'gabriel'),
        timeoutMs: 5 * SECONDS,
      }).catch((error: Error) => {
        throw new Error(`${view} did not answer in time: ${error.message}`)
      })
      expect(res.status, view).toBe(200)
      expect(Date.now() - started, `${view} took too long`).toBeLessThan(
        5 * SECONDS,
      )
      rows += Array.isArray(res.data) ? res.data.length : 0
    }
    expect(rows).toBeGreaterThan(0)
  })

  it('a reader without art grants sees no rows through them', async () => {
    // ap_reader is scoped by ap_user; a username with no entry there is
    // granted nothing
    const token = mintToken('apflora_ap_reader', 'no-such-user')
    for (const view of QK_VIEWS) {
      const res = await pgrst(`/${view}?select=ap_id`, { token })
      expect(res.status, view).toBe(200)
      expect(res.data, view).toEqual([])
    }
  })
})
