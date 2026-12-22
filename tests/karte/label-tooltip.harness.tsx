// driven by label-tooltip.spec.ts, which repeats the label below — keep
// the two in sync. Loaded by label-tooltip.harness.html through the vite
// dev server; nothing else imports it.
import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { MapContainer, Marker, useMap } from 'react-leaflet'
import type { Marker as LeafletMarker } from 'leaflet'
import type { MarkerClusterGroup } from 'leaflet.markercluster'

import { ClusterGroup } from '../../src/components/Projekte/Karte/ClusterGroup.tsx'
import { useDisplayedLabels } from '../../src/components/Projekte/Karte/useDisplayedLabels.ts'

declare global {
  interface Window {
    /** set by the label's onerror if the label ever ends up as html */
    __labelExecuted?: number
  }
}

// user text that executes when it is parsed as html
const label = '<img src=x onerror="window.__labelExecuted = 1">'
const position: [number, number] = [47.05, 8.3]

const Harness = () => {
  const map = useMap()
  const groupRef = useRef<MarkerClusterGroup<LeafletMarker> | null>(null)
  const [mountedCount, setMountedCount] = useState(0)

  // the same call the tpop layer makes for a big clustered layer
  useDisplayedLabels({
    map,
    group: groupRef,
    nodes: [{ wgs84Lat: position[0], wgs84Long: position[1] }],
    tooltipClassName: 'tooltip',
    mountedCount,
  })

  // as in the app, labels are applied once the user has moved the map
  useEffect(() => {
    const timer = setTimeout(() => map.setZoom(11), 500)
    return () => clearTimeout(timer)
  }, [map])

  return (
    <ClusterGroup ref={groupRef} maxClusterRadius={66}>
      <Marker
        position={position}
        label={label}
        ref={() => {
          if (mountedCount === 0) setMountedCount(1)
        }}
      />
    </ClusterGroup>
  )
}

const container = document.getElementById('root')
if (!container) throw new Error('label-tooltip harness: no #root')
createRoot(container).render(
  <MapContainer
    center={[47.15, 8.45]}
    zoom={10}
    maxZoom={19}
    style={{ height: 400, width: 600 }}
  >
    <Harness />
  </MapContainer>,
)
