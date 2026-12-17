// assigning beobs by drag needs a single active art: the nearest tpop is
// searched within the route's ap only, so without one nothing could be
// assigned — and with layers shown for several aps the map spans aps.
// The layer control starts an assignment only for a single art, and
// ShowForMultipleAps ends it when that setting is switched on. The mode
// itself is not tied to the route though: it survives navigating out of
// the art and back in. Markers therefore drag on these terms only, never
// on the mode's word alone.
import { useAtomValue } from 'jotai'
import { useParams } from 'react-router'

import {
  assigningBeobAtom,
  mapShowApfLayersForMultipleApsAtom,
} from '../../../store/index.ts'

export const useAssigningBeob = () => {
  const { apId } = useParams()
  const assigningBeob = useAtomValue(assigningBeobAtom)
  const showApfLayersForMultipleAps = useAtomValue(
    mapShowApfLayersForMultipleApsAtom,
  )
  return assigningBeob && !!apId && !showApfLayersForMultipleAps
}
