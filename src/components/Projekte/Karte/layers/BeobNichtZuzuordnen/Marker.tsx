import { Marker as LeafletMarker, Popup } from 'react-leaflet'
import { DivIcon, LatLng } from 'leaflet'
import { format } from 'date-fns/format'
import { isValid } from 'date-fns/isValid'
import Button from '@mui/material/Button'
import { useParams, useLocation } from 'react-router'
import { beobIconString } from './beobIconString.ts'
import { beobIconAbsenzString } from './beobIconAbsenzString.ts'
import { beobIconHighlightedString } from './beobIconHighlightedString.ts'
import { beobIconHighlightedAbsenzString } from './beobIconHighlightedAbsenzString.ts'
import { appBaseUrl } from '../../../../../modules/appBaseUrl.ts'
import { useProjekteTabs } from '../../../../../modules/useProjekteTabs.ts'
import { openTree2WithActiveNodeArray } from '../../../../../modules/openTree2WithActiveNodeArray.ts'
import { Data } from '../BeobData/index.tsx'

import type {
  ApId,
  BeobId,
  AeTaxonomiesId,
} from '../../../../../models/apflora/index.ts'

import styles from '../BeobNichtBeurteilt/Marker.module.css'

export interface BeobNichtZuzuordnenNode {
  id: BeobId
  wgs84Lat: number
  wgs84Long: number
  lv95X: number | null
  lv95Y: number | null
  datum: string | null
  autor: string | null
  quelle: string | null
  absenz: boolean | null
  aeTaxonomyByArtId: {
    id: AeTaxonomiesId
    artname: string | null
  } | null
  /** the route's apId, else an ap listing the taxon (see getApIdByTaxonId) */
  apId: ApId | null
}

interface MarkerProps {
  beob: BeobNichtZuzuordnenNode
}

export const Marker = ({ beob }: MarkerProps) => {
  const { apId, projId, beobId } = useParams()
  const { search } = useLocation()

  const isHighlighted = beobId === beob.id
  const isAbsenz = beob.absenz
  const latLng = new LatLng(beob.wgs84Lat, beob.wgs84Long)
  // use divIcon instead? https://leafletjs.com/reference.html#divicon
  const icon = new DivIcon({
    html:
      isHighlighted ?
        isAbsenz ? beobIconHighlightedAbsenzString
        : beobIconHighlightedString
      : isAbsenz ? beobIconAbsenzString
      : beobIconString,
    className: isHighlighted ? 'beobIconHighlighted' : 'beobIcon',
  })
  // some dates are not valid
  // need to account for that
  let datum = '(kein Datum)'
  // null is turned into the epoch date, which isValid accepts
  if (!isValid(new Date(beob.datum ?? 0))) {
    datum = '(ungültiges Datum)'
  } else if (beob.datum) {
    datum = format(new Date(beob.datum), 'yyyy.MM.dd')
  }
  const autor = beob.autor ?? '(kein Autor)'
  const quelle = beob?.quelle ?? ''
  const label = `${datum}: ${autor} (${quelle})`

  // the ap the links point at: with apf layers shown for several aps the
  // route has no apId (the map spans aps) and the layer resolved one —
  // built from the route the url read /Arten/undefined/… and the api
  // rejected the "uuid"
  const markerApId = beob.apId ?? apId

  const [projekteTabs, setProjekteTabs] = useProjekteTabs()
  const openBeobInTree2 = () =>
    openTree2WithActiveNodeArray({
      activeNodeArray: [
        'Projekte',
        projId ?? '',
        'Arten',
        markerApId ?? '',
        'nicht-zuzuordnende-Beobachtungen',
        beob.id,
      ],
      search,
      projekteTabs,
      setProjekteTabs,
    })

  const openBeobInTab = () => {
    const url = `${appBaseUrl()}Daten/Projekte/${projId}/Arten/${markerApId}/nicht-zuzuordnende-Beobachtungen/${
      beob.id
    }`
    if (window.matchMedia('(display-mode: standalone)').matches) {
      return window.open(url, '_blank', 'toolbar=no')
    }
    window.open(url)
  }

  return (
    <LeafletMarker
      position={latLng}
      icon={icon}
      title={label}
    >
      <Popup>
        <>
          <div>{`Beobachtung von ${
            beob?.aeTaxonomyByArtId?.artname ?? ''
          }`}</div>
          {beob?.absenz ?
            <div className={styles.absenz}>Absenzmeldung</div>
          : null}
          <h3 className={styles.h3}>{label}</h3>
          <div>
            {`Koordinaten: ${beob.lv95X?.toLocaleString(
              'de-ch',
            )} / ${beob.lv95Y?.toLocaleString('de-ch')}`}
          </div>
          {/* without an ap (and no route apId) there is no form to open */}
          <Button
            size="small"
            variant="text"
            onClick={openBeobInTab}
            color="inherit"
            disabled={!markerApId}
            fullWidth
            className={styles.button}
          >
            Formular in neuem Fenster öffnen
          </Button>
          <Button
            size="small"
            variant="text"
            onClick={openBeobInTree2}
            color="inherit"
            fullWidth
            disabled={!markerApId}
            className={styles.button}
          >
            Formular in Navigationsbaum 2 öffnen
          </Button>
          <Data id={beob.id} />
        </>
      </Popup>
    </LeafletMarker>
  )
}
