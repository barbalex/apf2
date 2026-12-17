import { beforeEach, describe, expect, it, vi } from 'vitest'

import { getApIdByTaxonId } from './getApIdByTaxonId.ts'
import { apiFetch } from './api.ts'

vi.mock('./api.ts', () => ({ apiFetch: vi.fn() }))

const fetchMock = vi.mocked(apiFetch)
const projId = '017d3474-6b07-7c56-86ef-84b0af1de903'
// the first two belong to the project, the third to another one
const apOfProject = '017d3472-d75d-7a4f-8040-dfdd5df00bdb'
const secondApOfProject = '017d3472-d75d-7be0-81e1-85316760f5e8'
const apOfOtherProject = '017d47a5-9948-74b0-8860-da824a451159'
const artId = 'aed47d41-7b0e-11e8-b9a5-bd4f79edbcc4'
const otherArtId = 'c87f19f2-1b77-11ea-8282-bbc40e20aff6'

const answer = (responses: Record<string, unknown>) =>
  fetchMock.mockImplementation((path) =>
    Promise.resolve(
      (responses[path.split('?')[0] ?? 'missing'] ?? null) as never,
    ),
  )

beforeEach(() => {
  fetchMock.mockReset()
  vi.spyOn(console, 'warn').mockImplementation(() => undefined)
})

describe('getApIdByTaxonId', () => {
  it('maps every taxon to the first ap of the project listing it', async () => {
    answer({
      '/v_ap': [{ id: secondApOfProject }, { id: apOfProject }],
      // one request for all taxa; aps of other projects listing a taxon too
      '/q_apart': [
        { art_id: artId, ap_id: apOfOtherProject },
        { art_id: artId, ap_id: apOfProject },
        { art_id: artId, ap_id: secondApOfProject },
        { art_id: otherArtId, ap_id: apOfProject },
      ],
    })

    const apIdByTaxonId = await getApIdByTaxonId({
      projId,
      artIds: [artId, null, otherArtId, artId],
    })

    expect(apIdByTaxonId.get(artId)).toBe(apOfProject)
    expect(apIdByTaxonId.get(otherArtId)).toBe(apOfProject)
    expect(apIdByTaxonId.size).toBe(2)
    const [apartPath] =
      fetchMock.mock.calls.find(([path]) => path.startsWith('/q_apart')) ?? []
    // duplicates and nulls left out, scoped to the taxa
    expect(apartPath).toBe(
      `/q_apart?art_id=in.(${artId},${otherArtId})&select=art_id,ap_id&order=ap_id`,
    )
    expect(fetchMock).toHaveBeenCalledWith(
      `/v_ap?proj_id=eq.${projId}&select=id`,
    )
  })

  it('asks nothing without taxa', async () => {
    const apIdByTaxonId = await getApIdByTaxonId({
      projId,
      artIds: [null],
    })

    expect(apIdByTaxonId.size).toBe(0)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('resolves to nothing when a request fails, without throwing', async () => {
    fetchMock.mockRejectedValue(new Error('network down'))

    await expect(
      getApIdByTaxonId({ projId, artIds: [artId] }),
    ).resolves.toEqual(new Map())
    expect(console.warn).toHaveBeenCalledTimes(1)
  })
})
