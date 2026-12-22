import { beforeAll, describe, expect, it } from 'vitest'

import {
  assertBackendAvailable,
  mintToken,
  pgrst,
  psql,
  psqlJson,
} from './helpers.ts'

// 0068 split the read policies per role. One expression for every reader
// (CURRENT_USER IN (...) OR (CURRENT_USER = 'apflora_ap_reader' AND …)) made
// the planner believe each table has ~2 % of its rows — it cannot evaluate
// CURRENT_USER inside an OR — and four security_invoker views took 25 s to
// over 150 s for every role. These checks pin the split, and what it has to
// keep: every role sees the same rows as before.

const READ_TABLES = [
  'ap',
  'ap_file',
  'ap_history',
  'apart',
  'apber',
  'apberuebersicht',
  'assozart',
  'beob',
  'erfkrit',
  'idealbiotop',
  'idealbiotop_file',
  'pop',
  'pop_file',
  'pop_history',
  'popber',
  'popmassnber',
  'tpop',
  'tpop_file',
  'tpop_history',
  'tpopber',
  'tpopkontr',
  'tpopkontr_file',
  'tpopkontrzaehl',
  'tpopmassn',
  'tpopmassn_file',
  'tpopmassnber',
  'ziel',
]
// apflora_freiwillig inherits apflora_reader, so a policy "TO apflora_reader"
// would cover it too. On these tables the volunteers must read nothing.
const VOLUNTEER_SEES_NOTHING = ['beob', 'apberuebersicht']
// not scoped by art: the restricted reader reads them like everyone else
const NOT_SCOPED_BY_ART = ['apberuebersicht']
const UNRESTRICTED = ['apflora_manager', 'apflora_reader', 'apflora_ap_writer']
const SLOW_VIEWS = [
  'v_tpop_erste_und_letzte_kontrolle_und_letzter_tpopber',
  'v_tpop_last_count_with_massn',
  'v_tpop_ekfrequenz_to_set_nie',
  'v_tpop_statuswidersprichtbericht',
]

const SECONDS = 1000

// how many rows a token can see, without transferring them
const visibleRows = async (table: string, token: string): Promise<number> => {
  const res = await pgrst(`/${table}?select=*`, {
    method: 'HEAD',
    token,
    prefer: 'count=exact',
  })
  expect(res.status, table).toBe(200)
  const total = res.contentRange?.split('/')[1]
  expect(total, `${table}: no total in "${res.contentRange}"`).toMatch(/^\d+$/)
  return Number(total)
}

describe('read policies per role', () => {
  beforeAll(async () => {
    await assertBackendAvailable()
  })

  it('no read policy checks the role inside an OR', () => {
    const offenders = psqlJson<{ tablename: string; qual: string }>(
      `select tablename, qual
       from pg_policies
       where schemaname = 'apflora'
         and policyname = 'reader'
         and qual ~* 'current_user'
         and qual ~ '\\mOR\\M'`,
    )
    expect(offenders).toEqual([])
  })

  it('the role check lives in the roles of the policy, not in its expression', () => {
    // "USING (TRUE)" is only safe for the roles it is written for
    const openToAll = psqlJson<{ tablename: string }>(
      `select tablename
       from pg_policies
       where schemaname = 'apflora'
         and policyname = 'reader'
         and qual = 'true'
         and roles = '{public}'
         and tablename = any(array[${READ_TABLES.map((t) => `'${t}'`).join(',')}]::text[])`,
    )
    expect(openToAll).toEqual([])
  })

  it.each(READ_TABLES)(
    '%s: every role sees what it saw before',
    async (table) => {
      const all = Number(psql(`select count(*) from apflora.${table}`))
      for (const role of UNRESTRICTED) {
        const seen = await visibleRows(table, mintToken(role, 'gabriel'))
        expect(seen, `${role} on ${table}`).toBe(all)
      }
      const volunteer = VOLUNTEER_SEES_NOTHING.includes(table) ? 0 : all
      expect(
        await visibleRows(table, mintToken('apflora_freiwillig', 'gabriel')),
        `apflora_freiwillig on ${table}`,
      ).toBe(volunteer)
      // apflora_ap_reader is scoped by apflora.ap_user: a username without an
      // entry there is granted nothing
      const reader = NOT_SCOPED_BY_ART.includes(table) ? all : 0
      expect(
        await visibleRows(
          table,
          mintToken('apflora_ap_reader', 'no-such-user'),
        ),
        `apflora_ap_reader without grants on ${table}`,
      ).toBe(reader)
    },
  )

  it.each(SLOW_VIEWS)('%s answers in time', async (view) => {
    // unfiltered and as a manager these took 25 s to over 150 s while the
    // planner worked with ~2 % of the rows; now 0.03–0.4 s on the notebook
    const started = Date.now()
    const res = await pgrst(`/${view}?select=*&limit=5`, {
      token: mintToken('apflora_manager', 'gabriel'),
      timeoutMs: 5 * SECONDS,
    }).catch((error: Error) => {
      throw new Error(`${view} did not answer in time: ${error.message}`)
    })
    expect(res.status, view).toBe(200)
    expect(Date.now() - started, `${view} took too long`).toBeLessThan(
      5 * SECONDS,
    )
  })
})
