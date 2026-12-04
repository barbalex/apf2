// swisstopo wmts: https://wmts10.geo.admin.ch/EPSG/3857/1.0.0/WMTSCapabilities.xml
import { useEffect, useRef, useState } from 'react'
import { useAtomValue } from 'jotai'
import { MapContainer } from 'react-leaflet'
import type { MapContainerProps } from 'react-leaflet'
import { useParams } from 'react-router'
import type { LatLngBoundsExpression } from 'leaflet'
import type { Geometry, GeometryCollection } from 'geojson'
import type { PrimitiveAtom } from 'jotai'

import { MapResizer } from './MapResizer.tsx'
import { SafePane } from './SafePane.tsx'
import { Control } from './Control.tsx'
import { ZoomControl, ScaleControl } from './LeafletControls.tsx'
import { OsmColor } from './layers/OsmColor.tsx'
import { OsmBw } from './layers/OsmBw.tsx'
import { SwisstopoPixelFarbe } from './layers/SwisstopoPixelFarbe.tsx'
import { SwisstopoPixelGrau } from './layers/SwisstopoPixelGrau.tsx'
import { SwisstopoSiegfried } from './layers/SwisstopoSiegfried.tsx'
import { SwisstopoLuftbilderFarbe } from './layers/SwisstopoLuftbilderFarbe.tsx'
import { SwisstopoDufour } from './layers/SwisstopoDufour.tsx'
import { ZhOrtho2014Rgb } from './layers/ZhOrtho2014Rgb.tsx'
import { ZhOrtho2014Ir } from './layers/ZhOrtho2014Ir.tsx'
import { ZhOrtho2015Rgb } from './layers/ZhOrtho2015Rgb.tsx'
import { ZhOrtho2018Rgb } from './layers/ZhOrtho2018Rgb.tsx'
import { ZhOrthoAktuellRgb } from './layers/ZhOrthoAktuellRgb.tsx'
import { ZhOrthoAktuellIr } from './layers/ZhOrthoAktuellIr.tsx'
import { ZhOrtho2018Ir } from './layers/ZhOrtho2018Ir.tsx'
import { ZhOrtho2015Ir } from './layers/ZhOrtho2015Ir.tsx'
import { ZhUep } from './layers/ZhUep.tsx'
import { Detailplaene } from './layers/Detailplaene.tsx'
import { Massnahmen } from './layers/Massnahmen.tsx'
import { Betreuungsgebiete } from './layers/Betreuungsgebiete.tsx'
import { Markierungen } from './layers/Markierungen.tsx'
import { ZhSvo } from './layers/ZhSvo.tsx'
import { ZhPflegeplanAJ } from './layers/ZhPflegeplanAJ.js'
import { ZhPflegeplanVJ } from './layers/ZhPflegeplanVJ.js'
import { ZhPflegeplanVVJ } from './layers/ZhPflegeplanVVJ.js'
import { ZhLrVegKartierungen } from './layers/ZhLrVegKartierungen.tsx'
import { ZhLichteWaelder } from './layers/ZhLichteWaelder.tsx'
import { Gemeinden } from './layers/Gemeinden.tsx'
import { ZhWaelderVegetation } from './layers/ZhWaelderVegetation.tsx'
import { ZhForstreviereWms } from './layers/ZhForstreviereWms.tsx'
import { ZhUepOverlay } from './layers/ZhUepOverlay.tsx'
import { Pop } from './layers/Pop/index.tsx'
import { Tpop } from './layers/Tpop/index.tsx'
import { BeobNichtBeurteilt } from './layers/BeobNichtBeurteilt/index.tsx'
import { BeobNichtZuzuordnen } from './layers/BeobNichtZuzuordnen/index.tsx'
import { BeobZugeordnet } from './layers/BeobZugeordnet/index.tsx'
import { BeobZugeordnetAssignPolylines } from './layers/BeobZugeordnetAssignPolylines/index.tsx'
import { DrawControl } from './DrawControl.tsx'
import { OwnControls } from './OwnControls.tsx'
import { CoordinatesControl } from './CoordinatesControl/index.tsx'
import { ErrorBoundary } from '../../shared/ErrorBoundary.tsx'
import { MapPersister } from './MapPersister.tsx'
import { MapLayersUrlSync } from './MapLayersUrlSync.tsx'
import { ClickListener } from './ClickListener/index.tsx'
import {
  mapViewSearchParamName,
  parseMapView,
} from '../../../modules/mapViewSearchParam.ts'

import 'leaflet/dist/leaflet.css'
// markercluster v2 no longer ships a base stylesheet (only the default skin,
// which this app doesn't use — it has custom cluster icons);
// the base animation rules live in app.css instead

import {
  assigningBeobAtom,
  mapHideControlsAtom,
  mapBoundsAtom,
  mapViewAtom,
  store,
  mapActiveApfloraLayersAtom,
  mapShowApfLayersForMultipleApsAtom,
  mapOverlaysAtom,
  mapActiveOverlaysAtom,
  mapActiveBaseLayerAtom,
  treeMapFilterAtom,
} from '../../../store/index.ts'

import styles from './index.module.css'

/**
 * DO NOT use component state / props to track mouseCoordinates
 * Reason: when state variable is updated, map is re-drawn
 * which results in a hideous flash (and un-usability if not debounced)
 * So: need to use app level store state
 */

const OverlayComponents = {
  ZhUepOverlay: () => <ZhUepOverlay />,
  // rebuild detailplaene on localizing change to close popups and rebuild without popups
  Detailplaene: () => <Detailplaene />,
  Markierungen: () => <Markierungen />,
  MassnahmenFlaechen: () => <Massnahmen layer="flaechen" />,
  MassnahmenLinien: () => <Massnahmen layer="linien" />,
  MassnahmenPunkte: () => <Massnahmen layer="punkte" />,
  Betreuungsgebiete: () => <Betreuungsgebiete />,
  Gemeinden: () => <Gemeinden />,
  ZhSvo: () => <ZhSvo />,
  ZhPflegeplanAJ: () => <ZhPflegeplanAJ />,
  ZhPflegeplanVJ: () => <ZhPflegeplanVJ />,
  ZhPflegeplanVVJ: () => <ZhPflegeplanVVJ />,
  ZhLrVegKartierungen: () => <ZhLrVegKartierungen />,
  ZhLichteWaelder: () => <ZhLichteWaelder />,
  ZhWaelderVegetation: () => <ZhWaelderVegetation />,
  ZhForstreviereWms: () => <ZhForstreviereWms />,
}

const BaseLayerComponents = {
  OsmColor: () => <OsmColor />,
  OsmBw: () => <OsmBw />,
  SwisstopoPixelFarbe: () => <SwisstopoPixelFarbe />,
  SwisstopoPixelGrau: () => <SwisstopoPixelGrau />,
  SwisstopoLuftbilderFarbe: () => <SwisstopoLuftbilderFarbe />,
  SwisstopoSiegfried: () => <SwisstopoSiegfried />,
  SwisstopoDufour: () => <SwisstopoDufour />,
  ZhUep: () => <ZhUep />,
  ZhOrthoAktuellRgb: () => <ZhOrthoAktuellRgb />,
  ZhOrthoAktuellIr: () => <ZhOrthoAktuellIr />,
  ZhOrtho2018Rgb: () => <ZhOrtho2018Rgb />,
  ZhOrtho2018Ir: () => <ZhOrtho2018Ir />,
  ZhOrtho2015Rgb: () => <ZhOrtho2015Rgb />,
  ZhOrtho2015Ir: () => <ZhOrtho2015Ir />,
  ZhOrtho2014Rgb: () => <ZhOrtho2014Rgb />,
  ZhOrtho2014Ir: () => <ZhOrtho2014Ir />,
}

interface KarteProps {
  mapContainerRef: React.RefObject<HTMLDivElement | null>
}

export const Karte = ({ mapContainerRef }: KarteProps) => {
  const { apId } = useParams()

  const mapRef = useRef<HTMLDivElement | null>(null)

  const assigningBeob = useAtomValue(assigningBeobAtom)
  const hideMapControls = useAtomValue(mapHideControlsAtom)
  const bounds = useAtomValue(mapBoundsAtom)
  // captured once per mount because react-leaflet applies these props
  // only when creating the map.
  // Read imperatively (not via useAtomValue) so that persisting the view
  // on every moveend does not re-render the whole map.
  // A ?map=zoom/lat/lng param wins over the stored view: shared links open
  // the shared view. Read from window.location (not useSearchParams) so
  // Karte does not subscribe to search changes; in the tree2 pane this
  // resolves to the main window's param, which buildTree2Path forwarded
  // into the pane's initial entry
  const [viewFromUrl] = useState(() =>
    parseMapView(
      new URLSearchParams(window.location.search).get(mapViewSearchParamName),
    ),
  )
  const [initialView] = useState(() => viewFromUrl ?? store.get(mapViewAtom))
  // seed the stored view from the param (in an effect: initializers stay
  // pure) so later map openings and MapResizer's bounds fallback follow it
  useEffect(() => {
    if (viewFromUrl) store.set(mapViewAtom, viewFromUrl)
  }, [viewFromUrl])
  // react-leaflet applies center/zoom/bounds only when creating the map.
  // Restore the exact persisted view if one exists: unlike fitBounds,
  // setView does not depend on the container size.
  // Fall back to stored bounds when no view has been persisted yet.
  // atomWithStorage provides the bounds as number[][],
  // which is a valid LatLngBoundsLiteral at runtime
  const initialViewProps: MapContainerProps =
    initialView ?
      {
        center: [initialView.center.lat, initialView.center.lng],
        zoom: initialView.zoom,
      }
    : { bounds: bounds as LatLngBoundsExpression }
  const activeApfloraLayers = useAtomValue(mapActiveApfloraLayersAtom)
  const showApfLayersForMultipleAps = useAtomValue(
    mapShowApfLayersForMultipleApsAtom,
  )
  const overlays = useAtomValue(mapOverlaysAtom)
  const activeOverlays = useAtomValue(mapActiveOverlaysAtom)
  const activeBaseLayer = useAtomValue(mapActiveBaseLayerAtom)
  // the atom is typed as undefined (its initial value) but holds
  // a GeoJSON geometry at runtime
  // (drawn filter shapes are never GeometryCollections,
  // which are the only geometries without coordinates)
  const mapFilter = useAtomValue(
    treeMapFilterAtom as unknown as PrimitiveAtom<
      Exclude<Geometry, GeometryCollection> | undefined
    >,
  )

  const showApfLayers = showApfLayersForMultipleAps || !!apId
  const showPop = activeApfloraLayers.includes('pop') && showApfLayers
  const showTpop = activeApfloraLayers.includes('tpop') && showApfLayers
  const showBeobNichtBeurteilt =
    activeApfloraLayers.includes('beobNichtBeurteilt') && showApfLayers
  const showBeobNichtZuzuordnen =
    activeApfloraLayers.includes('beobNichtZuzuordnen') && showApfLayers
  const showBeobZugeordnet =
    activeApfloraLayers.includes('beobZugeordnet') && showApfLayers
  const showBeobZugeordnetAssignPolylines =
    activeApfloraLayers.includes('beobZugeordnetAssignPolylines') &&
    showApfLayers

  const clustered = !(
    assigningBeob ||
    activeApfloraLayers.includes('beobZugeordnetAssignPolylines')
  )

  const BaseLayerComponent =
    BaseLayerComponents[activeBaseLayer as keyof typeof BaseLayerComponents]
  // urls and stale storage can carry base layer names that no longer exist
  // (renames, hand-edited links) — degrade to no base layer instead of
  // crashing on an undefined component
  const showBaseLayer = !!BaseLayerComponent && !!activeBaseLayer
  const activeOverlaysSorted = activeOverlays
    // drop values that no longer exist, e.g. from renamed overlays
    // still stored in a user's cache
    .filter((name) => name in OverlayComponents)
    .sort(
      (a, b) =>
        overlays.findIndex((o) => o.value === a) -
        overlays.findIndex((o) => o.value === b),
    )

  // explicitly sort Layers
  // Use Pane with z-index: https://github.com/PaulLeCam/react-leaflet/issues/271#issuecomment-609752044
  // Idea:
  // 1. create pane for each layer, give it className of layer name
  // 2. give base layer pane z-index: 100
  // 3. give overlays 100 + index in activeOverlaysSorted
  // 4. apflora layers always on top

  // console.log('Map', {
  //   activeBaseLayer,
  //   activeOverlaysSorted,
  //   activeApfloraLayers,
  //   bounds,
  //   mapContainerRef,
  // })
  // console.log('Map, bounds:', bounds)

  // clustered layers receive a key that rebuilds them every time the cluster
  // tool would erroneously add new markers from last time it build
  // see: https://github.com/barbalex/apf2/issues/467

  return (
    <div
      className={`outer-map-container ${styles.container}`}
      data-id="karten-container1"
      ref={mapRef}
    >
      <ErrorBoundary>
        <MapContainer
          {...initialViewProps}
          // need max and min zoom because otherwise
          // something errors
          // probably clustering function
          maxZoom={23}
          minZoom={0}
          doubleClickZoom={false}
          zoomControl={false}
          // geoman is in opt-in mode (see DrawControl): only a map created
          // with this option gets a geoman instance
          geomanIgnore={false}
          className={`map-container ${styles.mapContainer}`}
        >
          {showBaseLayer && (
            <MapResizer mapContainerRef={mapContainerRef}>
              <BaseLayerComponent />
            </MapResizer>
          )}
          {activeOverlaysSorted.map((overlayName, index) => {
            const OverlayComponent =
              OverlayComponents[overlayName as keyof typeof OverlayComponents]
            // prevent bad error if wrong overlayName was passed
            if (!OverlayComponent) return null

            return (
              <SafePane
                // the key MUST be the overlay name alone
                // an index in the key remounts panes when overlays are
                // added/removed, which unpredictably evicts their layers
                // see: https://github.com/barbalex/apf2/issues/816
                key={overlayName}
                className={overlayName}
                name={overlayName}
                // overlays earlier in the list stack above later ones;
                // stay below 400 where vector layers (apflora) live
                style={{
                  zIndex: 200 + activeOverlaysSorted.length - 1 - index,
                }}
              >
                <OverlayComponent />
              </SafePane>
            )
          })}
          {showPop && (
            // add no pane
            // it prevented pop svgs from appearing
            // leaflet sets z-index to 600 anyway
            <Pop
              key={`${apId ?? ''}/pop/${activeApfloraLayers.join()}/${
                mapFilter?.coordinates ?? 99
              }`}
            />
          )}
          {showTpop && (
            <Tpop
              key={`${apId}/tpop/${activeApfloraLayers.join()}/${
                mapFilter?.coordinates ?? 99
              }`}
              clustered={clustered}
            />
          )}
          {showBeobNichtBeurteilt && (
            <BeobNichtBeurteilt
              key={`${apId}/beobNichtBeurteilt/${activeApfloraLayers.join()}/${
                mapFilter?.coordinates ?? 99
              }`}
              clustered={clustered}
            />
          )}
          {showBeobNichtZuzuordnen && (
            <BeobNichtZuzuordnen
              key={`${apId}/beobNichtZuzuordnen/${activeApfloraLayers.join()}/${
                mapFilter?.coordinates ?? 99
              }`}
              clustered={clustered}
            />
          )}
          {showBeobZugeordnet && (
            <BeobZugeordnet
              key={`${apId}/beobZugeordnet/${activeApfloraLayers.join()}/${
                mapFilter?.coordinates ?? 99
              }`}
              clustered={clustered}
            />
          )}
          {showBeobZugeordnetAssignPolylines && (
            <BeobZugeordnetAssignPolylines />
          )}
          <ClickListener />
          <MapPersister />
          <MapLayersUrlSync />
          <ScaleControl imperial={false} />
          <Control
            position="topright"
            visible={!hideMapControls}
          >
            <OwnControls
              // this enforces rerendering when sorting changes
              activeOverlaysString={activeOverlays.join()}
              activeApfloraLayersString={activeApfloraLayers.join()}
              mapRef={mapRef}
            />
          </Control>
          <ZoomControl position="topright" />
          <DrawControl />
          <Control position="bottomright">
            <CoordinatesControl />
          </Control>
        </MapContainer>
      </ErrorBoundary>
    </div>
  )
}
