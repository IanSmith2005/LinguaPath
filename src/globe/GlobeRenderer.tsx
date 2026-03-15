import type { GlobeViewComponent, GlobeViewProps } from './IGlobeView'
import { ThreeGlobeView } from './ThreeGlobeView'
// import { FlatMapView } from './FlatMapView'

/**
 * Swap this one constant to change the globe style across the entire app.
 * Options:
 *   ThreeGlobeView — 3D WebGL globe with orbit camera (active)
 *   FlatMapView    — 2D equirectangular SVG world map
 */
const ACTIVE_GLOBE: GlobeViewComponent = ThreeGlobeView

export function GlobeRenderer(props: GlobeViewProps) {
  return <ACTIVE_GLOBE {...props} />
}
