// which ap the links of a Beobachtung point at when the route names none
import { apiFetch } from './api.ts'

/**
 * Maps taxon ids to an ap of the project listing the taxon under 'Taxa'
 * (apart) — the first one by id. A beob may only belong to aps doing so
 * (the ap's own art is inserted into apart by trigger
 * ap_update_add_apart), so the result is always a valid target.
 *
 * Karte layers showing apf data for several aps render Beobachtung
 * markers whose route has no apId. Their popups linked with the route's
 * apId — the url read /Arten/undefined/… and the api rejected the "uuid".
 *
 * A failed lookup must not hide the markers: it resolves to nothing, the
 * popups then simply offer no links.
 */
export const getApIdByTaxonId = async ({
  projId,
  artIds,
}: {
  projId: string
  artIds: (string | null)[]
}): Promise<Map<string, string>> => {
  const apIdByTaxonId = new Map<string, string>()
  const taxonIds = [...new Set(artIds.filter((id): id is string => !!id))]
  if (!taxonIds.length) return apIdByTaxonId
  try {
    const [aps, aparts] = await Promise.all([
      apiFetch<{ id: string }[]>(`/v_ap?proj_id=eq.${projId}&select=id`),
      apiFetch<{ art_id: string | null; ap_id: string | null }[]>(
        `/q_apart?art_id=in.(${taxonIds.join(',')})&select=art_id,ap_id&order=ap_id`,
      ),
    ])
    const projectApIds = new Set((aps ?? []).map((ap) => ap.id))
    // aparts come ordered by ap_id: the first ap of the project wins
    for (const apart of aparts ?? []) {
      if (!apart.art_id || !apart.ap_id) continue
      if (!projectApIds.has(apart.ap_id)) continue
      if (!apIdByTaxonId.has(apart.art_id)) {
        apIdByTaxonId.set(apart.art_id, apart.ap_id)
      }
    }
  } catch (error) {
    console.warn('Cannot resolve the ap of Beobachtungen for the map', error)
  }
  return apIdByTaxonId
}
