import { beforeAll, describe, expect, it } from 'vitest'

import {
  assertBackendAvailable,
  mintToken,
  pgrst,
  psql,
  psqlJson,
} from './helpers.ts'

// 0069: apflora.ae_lr_delarze - the list behind "Lebensraum nach Delarze" on
// a Kontrolle - is a local table. It was a foreign table, a live view on the
// ae database of arteigenschaften.ch, and broke the whole form when that
// database was closed to the outside (#851). The list is open data: no RLS.
// Reading is all the app roles get.

const READING_ROLES = [
  'apflora_manager',
  'apflora_reader',
  'apflora_ap_writer',
  'apflora_ap_reader',
]
const NO_SUCH_ROW = 'id=eq.00000000-0000-0000-0000-000000000000'

describe('ae_lr_delarze', () => {
  beforeAll(async () => {
    await assertBackendAvailable()
  })

  it('is a filled local table without RLS', () => {
    const [table] = psqlJson<{
      relkind: string
      relrowsecurity: boolean
      policies: number
      rows: number
    }>(`select c.relkind, c.relrowsecurity,
       (select count(*) from pg_policies p
        where p.schemaname = 'apflora' and p.tablename = 'ae_lr_delarze') as policies,
       (select count(*) from apflora.ae_lr_delarze) as rows
       from pg_class c where c.oid = 'apflora.ae_lr_delarze'::regclass`)
    expect(table?.relkind).toBe('r')
    // open data
    expect(table?.relrowsecurity).toBe(false)
    expect(table?.policies).toBe(0)
    // 279 on 2026-12-24. A refresh moves the number - empty must not happen
    expect(table?.rows).toBeGreaterThan(200)
  })

  it('nothing reads another database live any more', () => {
    // psql answers with a line break after the number
    expect(psql('select count(*) from pg_foreign_server').trim()).toBe('0')
    expect(psql('select count(*) from pg_foreign_table').trim()).toBe('0')
    expect(
      psql(
        `select count(*) from pg_extension where extname = 'postgres_fdw'`,
      ).trim(),
    ).toBe('0')
  })

  it.each(READING_ROLES)('%s reads the list', async (role) => {
    const res = await pgrst(
      '/ae_lr_delarze?order=label.asc&select=label,einheit',
      { token: mintToken(role, 'gabriel') },
    )
    expect(res.status).toBe(200)
    expect(res.data.length).toBeGreaterThan(200)
  })

  it.each(READING_ROLES)('%s can not change the list', async (role) => {
    // it follows the taxonomy in arteigenschaften.ch through its migration
    const token = mintToken(role, 'gabriel')
    const attempts = [
      ['PATCH', `/ae_lr_delarze?${NO_SUCH_ROW}`, { label: 'x' }],
      [
        'POST',
        '/ae_lr_delarze',
        { id: '00000000-0000-0000-0000-000000000000', label: 'x' },
      ],
      ['DELETE', `/ae_lr_delarze?${NO_SUCH_ROW}`, undefined],
    ] as const
    for (const [method, path, body] of attempts) {
      const res = await pgrst(path, { method, token, body })
      expect(res.status, `${method} as ${role}`).toBe(403)
      expect(res.data.message).toContain(
        'permission denied for table ae_lr_delarze',
      )
    }
  })
})
