import type { GlobeViewComponent, GlobeViewProps } from './IGlobeView'
import { IslandMapView } from './IslandMapView'
// import { ThreeGlobeView } from './ThreeGlobeView'
// import { FlatMapView } from './FlatMapView'

/**
 * Swap this one constant to change the map style across the entire app.
 * Options:
 *   IslandMapView  — fictional island archipelago map (active)
 *   ThreeGlobeView — 3D WebGL globe with orbit camera
 *   FlatMapView    — 2D equirectangular SVG world map
 */
const ACTIVE_GLOBE: GlobeViewComponent = IslandMapView

export function GlobeRenderer(props: GlobeViewProps) {
  return <ACTIVE_GLOBE {...props} />
}
