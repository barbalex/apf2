import { useAtomValue, useSetAtom } from 'jotai'
import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { useParams } from 'react-router'
import { cloneDeep } from 'es-toolkit'
import { apiFetch } from '../../../../../modules/api.ts'

import { useViewportFilterEnvelope } from '../../useViewportEnvelope.ts'
import { useProgressiveElements } from '../../useProgressiveCount.ts'

import { Polyline } from './Polyline.tsx'
import type { BeobAssignLinesNode } from './Polyline.tsx'

import {
  addNotificationAtom,
  treeBeobGqlFilterAtom,
} from '../../../../../store/index.ts'

interface BeobAssignLinesQueryResult {
  allBeobs: {
    nodes: BeobAssignLinesNode[]
  }
}

const Polylines = () => {
  const addNotification = useSetAtom(addNotificationAtom)
  const beobZugeordnetGqlFilter = useAtomValue(
    treeBeobGqlFilterAtom('zugeordnet'),
  )
  // viewport filtering — note this culls on the beob endpoint only: a line
  // whose beob is off-screen disappears even if its tpop is on-screen
  // (either-endpoint filtering would need a second spatial query)
  const envelope = useViewportFilterEnvelope()
  const beobFilter = cloneDeep(beobZugeordnetGqlFilter.filtered)
  if (envelope) beobFilter.geomPoint = { intersects: envelope }

  const { data, error } = useQuery({
    queryKey: ['BeobAssignLinesQuery', beobFilter],
    // null envelope = the map has not reported bounds yet: better no query
    // than the unfiltered fetch-all it would replace
    enabled: envelope !== null,
    // keep lines mounted while the refetch after a viewport change runs
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const rows =
        (await apiFetch<
          {
            id: string
            tpop_id: string | null
            art_id: string | null
            wgs84_lat: number
            wgs84_long: number
            lv95_x: number
            lv95_y: number
            datum: string | null
            autor: string | null
            quelle: string | null
            absenz: boolean | null
          }[]
        >(
          '/rpc/query_beob?select=id,tpop_id,art_id,wgs84_lat,wgs84_long,lv95_x,lv95_y,datum,autor,quelle,absenz',
          {
            method: 'POST',
            body: JSON.stringify({
              p_filter: beobFilter,
            }),
          },
        )) ?? []

      // zugeordnet: the tpop context joins client-side
      const tpopIds = [
        ...new Set((rows ?? []).map((r) => r.tpop_id).filter(Boolean)),
      ]
      const tpops =
        tpopIds.length ?
          ((await apiFetch<
            {
              id: string
              pop_id: string | null
              nr: number | null
              flurname: string | null
              wgs84_lat: number | null
              wgs84_long: number | null
            }[]
          >(
            `/q_tpop?id=in.(${tpopIds.join(',')})&select=id,pop_id,nr,flurname,wgs84_lat,wgs84_long`,
          )) ?? [])
        : []
      const popIds = [...new Set(tpops.map((t) => t.pop_id).filter(Boolean))]
      const pops =
        popIds.length ?
          ((await apiFetch<
            { id: string; label: string | null; ap_id: string | null }[]
          >(`/q_pop?id=in.(${popIds.join(',')})&select=id,label,ap_id`)) ?? [])
        : []
      const tpopById = new Map(tpops.map((t) => [t.id, t]))
      const popById = new Map(pops.map((p) => [p.id, p]))
      const aeIds = [
        ...new Set((rows ?? []).map((r) => r.art_id).filter(Boolean)),
      ]
      const taxa =
        aeIds.length ?
          ((await apiFetch<{ id: string; artname: string | null }[]>(
            `/ae_taxonomies?id=in.(${aeIds.join(',')})&select=id,artname`,
          )) ?? [])
        : []
      const taxonById = new Map(taxa.map((t) => [t.id, t]))

      const nodes = (rows ?? []).map((r) => ({
        id: r.id,
        wgs84Lat: r.wgs84_lat,
        wgs84Long: r.wgs84_long,
        lv95X: r.lv95_x,
        lv95Y: r.lv95_y,
        datum: r.datum,
        autor: r.autor,
        quelle: r.quelle,
        absenz: r.absenz,
        aeTaxonomyByArtId:
          r.art_id ?
            { id: r.art_id, artname: taxonById.get(r.art_id)?.artname ?? null }
          : null,
        tpopByTpopId: (() => {
          const t = r.tpop_id ? tpopById.get(r.tpop_id) : undefined
          if (!t) return null
          const pop = t.pop_id ? popById.get(t.pop_id) : undefined
          return {
            id: t.id,
            popId: t.pop_id,
            nr: t.nr,
            flurname: t.flurname,
            wgs84Lat: t.wgs84_lat,
            wgs84Long: t.wgs84_long,
            popByPopId:
              pop ? { id: pop.id, label: pop.label, apId: pop.ap_id } : null,
          }
        })(),
      }))
      return { allBeobs: { nodes } } as unknown as BeobAssignLinesQueryResult
    },
  })

  if (error) {
    addNotification({
      message: `Fehler beim Laden der Populationen für die Karte: ${error.message}`,
      options: {
        variant: 'error',
      },
    })
  }

  // thousands of lines with "Layer auch anzeigen...": mount in chunks
  // so the UI stays responsive
  return useProgressiveElements(data?.allBeobs?.nodes ?? [], (beob) => (
    <Polyline
      key={beob.id}
      beob={beob}
    />
  ))
}

export const BeobZugeordnetAssignPolylines = () => {
  const beobZugeordnetGqlFilter = useAtomValue(
    treeBeobGqlFilterAtom('zugeordnet'),
  )

  const { apId } = useParams()

  // Problem: gqlFilter updates AFTER apId
  // if navigating from ap to pop, apId is set before gqlFilter
  // thus query fetches data for all aps
  // Solution: do not return lines while gqlFilter does not contain
  // the route's apId. Comparing (instead of only checking presence) also
  // hides the previous ap's lines while navigating between aps
  const gqlFilterApIds =
    beobZugeordnetGqlFilter.filtered?.aeTaxonomyByArtId?.apartsByArtId?.some
      ?.apId?.in ?? []
  const apIdDoesNotMatchGqlFilter = !!apId && !gqlFilterApIds.includes(apId)

  if (apIdDoesNotMatchGqlFilter) return null

  return <Polylines />
}
